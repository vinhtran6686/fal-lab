"""Asset Hub agent sessions: Claude Code sessions the Hub runs in this repo, shown live in the Hub.

Each session is one `claude -p` process with stream-json on stdin and stdout, started in the repo root so CLAUDE.md,
.claude/skills and the agents load as in the editor, with the Hub's mod (tools/asset_hub/mod/, --plugin-dir):
  Bash commands      -> gate(): priced by scripts/hub/cost_gate.py (a separate process: the Hub never loads .env),
                        allowed, or shown as an approval card the mod waits on
  paid fal requests  -> charge(): scripts/hub/charge.py, called by gen_image.py / fal_video.py / text2motion.py right
                        before they spend, is the real stop: allowed under the per-command threshold (default 0.05 USD)
                        inside the session and day budgets or an approved amount, else a card
  hub_ask            -> a question card (AskUserQuestion does not exist in -p sessions)
  other tools        -> permit(): Edit / Write inside the repo pass, the rest (web, paths outside the repo) a Yes/No card
  hub_show           -> a result card (stills, clips, frame folders)
  hub_sessions, hub_delegate -> the studio session hands work to a character session; the answer comes back as a message
Kinds: studio (one, plans and delegates), character (one per out/<class>/<id>), job (forked from a character session).
Every event of a session is kept in out/.work/hub_sessions/<id>.events.jsonl; the registry in sessions.json.
Tokens come from the `result` event of each turn (on a Claude plan `total_cost_usd` is an API-equivalent estimate, not
a bill); fal spending is the charge ledger (ledger.jsonl), kept apart.
"""
from __future__ import annotations

import datetime
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "out"
DIR = OUT / ".work" / "hub_sessions"          # git-ignored (out/**/.work/)
REGISTRY = DIR / "sessions.json"
LEDGER = DIR / "ledger.jsonl"
MOD = ROOT / "tools" / "asset_hub" / "mod"
SETTINGS_FILE = OUT / ".work" / "asset_hub.json"
DEFAULTS = {"per_command_usd": 0.05, "session_usd": 1.0, "day_usd": 2.0, "idle_minutes": 20, "model": "", "effort": "",
            "review_prompt": False}   # True: a paid command with --prompt-file always shows the editable prompt card
# the engine runs these without its own prompt (-p has none); the mod still sends every one outside its safe set to
# /api/agent/permit, where Edit / Write inside the repo pass and the rest become a Yes/No card
ALLOWED = ["Bash", "Read", "Edit", "Write", "Glob", "Grep", "Skill", "ToolSearch", "TodoWrite", "Agent", "NotebookEdit",
           "WebFetch", "WebSearch", "mcp__asset-hub__hub_ask", "mcp__asset-hub__hub_show",
           "mcp__asset-hub__hub_sessions", "mcp__asset-hub__hub_delegate"]
DISALLOWED = ["Bash(git push:*)", "Bash(git push)"]
WAIT_S = 25
MAX_EVENTS = 4000


def now() -> float:
    return time.time()


def today() -> str:
    return datetime.date.today().isoformat()


def load_settings() -> dict:
    try:
        data = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    return {**DEFAULTS, **data.get("agent", {})}


def save_settings(values: dict) -> dict:
    try:
        data = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    agent = {**DEFAULTS, **data.get("agent", {})}
    for k, v in values.items():
        if k in ("per_command_usd", "session_usd", "day_usd"):
            agent[k] = max(0.0, float(v))
        elif k == "idle_minutes":
            agent[k] = max(1, int(v))
        elif k in ("model", "effort"):
            agent[k] = str(v or "")
        elif k == "review_prompt":
            agent[k] = bool(v) and v not in ("0", "false")
    data["agent"] = agent
    SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
    SETTINGS_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    return agent


def claude_cmd() -> str | None:
    return shutil.which("claude")   # claude.cmd on Windows: Popen cannot run the bare name


def kill_tree(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if sys.platform == "win32":   # terminate() would kill only the cmd shim and leave node running
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True)
    else:
        proc.kill()


class Pending:
    """A card the user answers (cmd approval, charge, question, permission); the mod or a script long-polls it."""

    def __init__(self, session: str, kind: str, payload: dict):
        self.id = uuid.uuid4().hex[:12]
        self.session, self.kind, self.payload = session, kind, payload
        self.created = now()
        self.answer: dict | None = None
        self.event = threading.Event()


class Session:
    def __init__(self, data: dict):
        self.id: str = data["id"]
        self.name: str = data.get("name", "")
        self.kind: str = data.get("kind", "character")
        self.character: str | None = data.get("character")
        self.parent: str | None = data.get("parent")
        self.claude_id: str = data.get("claude_id") or str(uuid.uuid4())
        self.started: bool = data.get("started", False)
        self.fork_from: str | None = data.get("fork_from")
        self.created: float = data.get("created", now())
        self.updated: float = data.get("updated", now())
        self.spent: float = data.get("spent", 0.0)
        self.tokens: dict = data.get("tokens", {"input": 0, "output": 0, "cache_read": 0, "cache_creation": 0})
        self.api_usd: float = data.get("api_usd", 0.0)
        self.turns: int = data.get("turns", 0)
        self.model: str = data.get("model", "")
        self.status = "stopped"
        self.error = ""
        self.proc: subprocess.Popen | None = None
        self.queue: list[str] = []
        self.events: list[dict] = []
        self.seq = 0
        self.live = ""            # text streaming in (partial messages), cleared when the message lands
        self.rate: dict = {}
        self.allowance = {"usd": 0.0, "until": 0.0, "what": ""}
        self.lock = threading.RLock()
        self.last_activity = now()
        self.load_events()

    def to_json(self) -> dict:
        return {k: getattr(self, k) for k in ("id", "name", "kind", "character", "parent", "claude_id", "started",
                                              "fork_from", "created", "updated", "spent", "tokens", "api_usd",
                                              "turns", "model")}

    @property
    def events_file(self) -> pathlib.Path:
        return DIR / f"{self.id}.events.jsonl"

    def load_events(self) -> None:
        if self.events_file.exists():
            for line in self.events_file.read_text(encoding="utf-8").splitlines()[-MAX_EVENTS:]:
                try:
                    ev = json.loads(line)
                except ValueError:
                    continue
                self.events.append(ev)
                self.seq = max(self.seq, ev.get("seq", 0))

    def add(self, kind: str, **data) -> dict:
        with self.lock:
            self.seq += 1
            ev = {"seq": self.seq, "t": round(now(), 2), "kind": kind, **data}
            self.events.append(ev)
            if len(self.events) > MAX_EVENTS:
                self.events = self.events[-MAX_EVENTS:]
            DIR.mkdir(parents=True, exist_ok=True)
            with self.events_file.open("a", encoding="utf-8") as f:
                f.write(json.dumps(ev, ensure_ascii=False) + "\n")
            self.updated = now()
            return ev

    @property
    def busy(self) -> bool:
        return self.status in ("starting", "running", "waiting")


class Manager:
    def __init__(self, hub_url: str):
        self.hub_url = hub_url
        self.sessions: dict[str, Session] = {}
        self.pending: dict[str, Pending] = {}
        self.delegations: list[dict] = []     # {from, to, task, created, done}
        self.lock = threading.RLock()
        self._check: dict = {}
        self._check_at = 0.0
        self.load()
        threading.Thread(target=self._reaper, daemon=True).start()

    # ------------------------------------------------------------ registry

    def load(self) -> None:
        try:
            for d in json.loads(REGISTRY.read_text(encoding="utf-8")).get("sessions", []):
                self.sessions[d["id"]] = Session(d)
        except (OSError, ValueError):
            pass

    def save(self) -> None:
        DIR.mkdir(parents=True, exist_ok=True)
        with self.lock:
            data = {"sessions": [s.to_json() for s in self.sessions.values()]}
        REGISTRY.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    def get(self, sid: str) -> Session:
        s = self.sessions.get(sid)
        if not s:
            raise ValueError(f"không có phiên {sid}")
        return s

    def summary(self, s: Session) -> dict:
        waiting = [p.kind for p in self.pending.values() if p.session == s.id and p.answer is None]
        return {**s.to_json(), "status": "waiting" if waiting and s.busy else s.status, "error": s.error,
                "queue": len(s.queue), "waiting": len(waiting), "rate": s.rate, "inflight": self.inflight(s)}

    def inflight(self, s: Session) -> list[dict]:
        """Tool calls of a running session that have no result yet (the running-jobs bar)."""
        if not s.busy:
            return []
        with s.lock:
            recent = s.events[-200:]
        done = {e.get("id") for e in recent if e["kind"] == "tool_result"}
        out = []
        for e in recent:
            if e["kind"] == "tool" and e.get("id") not in done:
                i = e.get("input") or {}
                label = i.get("command") or i.get("file_path") or i.get("skill") or i.get("description") or ""
                out.append({"name": e.get("name"), "label": str(label)[:120], "since": e["t"]})
        return out[-5:]

    def upload(self, name: str, data_url: str) -> dict:
        """An image or clip the user attaches to a message: saved under out/.work/hub_uploads/, its repo path returned."""
        import base64
        safe = re.sub(r"[^\w.\-]+", "_", name)[-80:] or "file"
        if not re.search(r"\.(png|jpe?g|webp|gif|mp4|webm|txt|json)$", safe, re.I):
            raise ValueError("chỉ nhận ảnh, clip, txt, json")
        raw = base64.b64decode(data_url.split(",", 1)[-1])
        if len(raw) > 40 * 1024 * 1024:
            raise ValueError("file quá 40 MB")
        d = OUT / ".work" / "hub_uploads"
        d.mkdir(parents=True, exist_ok=True)
        path = d / f"{time.strftime('%Y%m%d_%H%M%S')}_{safe}"
        path.write_bytes(raw)
        return {"path": path.relative_to(ROOT).as_posix()}

    def list(self) -> dict:
        with self.lock:
            items = sorted((self.summary(s) for s in self.sessions.values()), key=lambda x: -x["updated"])
        return {"sessions": items, "settings": load_settings(), "spent_today": self.spent_today(),
                "pending": sum(1 for p in self.pending.values() if p.answer is None)}

    # ------------------------------------------------------------ check

    def check(self, force: bool = False) -> dict:
        if not force and self._check and now() - self._check_at < 600:
            return self._check
        out = {"ok": False, "cli": None, "version": "", "auth": {}, "mod": "", "reason": ""}
        cmd = claude_cmd()
        if not cmd:
            out["reason"] = "không tìm thấy lệnh claude (cài Claude Code CLI)"
        else:
            out["cli"] = cmd
            try:
                v = subprocess.run([cmd, "--version"], capture_output=True, text=True, timeout=30, encoding="utf-8")
                out["version"] = v.stdout.strip()
                a = subprocess.run([cmd, "auth", "status", "--json"], capture_output=True, text=True, timeout=30,
                                   encoding="utf-8")
                auth = json.loads(a.stdout or "{}")
                out["auth"] = {k: auth.get(k) for k in ("loggedIn", "authMethod", "subscriptionType", "planTier",
                                                         "loginExpiresAt", "email")}
                m = subprocess.run([cmd, "plugin", "validate", str(MOD)], capture_output=True, text=True, timeout=120,
                                   encoding="utf-8", errors="replace")
                out["mod"] = "ok" if "Validation passed" in (m.stdout + m.stderr) else (m.stdout + m.stderr)[-400:]
                if not auth.get("loggedIn"):
                    out["reason"] = "chưa đăng nhập Claude: chạy `claude auth login` trong terminal"
                elif out["mod"] != "ok":
                    out["reason"] = "mod tools/asset_hub/mod không qua `claude plugin validate`"
                else:
                    out["ok"] = True
            except (OSError, ValueError, subprocess.TimeoutExpired) as e:
                out["reason"] = f"kiểm tra lỗi: {e}"
        self._check, self._check_at = out, now()
        return out

    # ------------------------------------------------------------ sessions

    def create(self, kind: str, character: str | None = None, name: str = "", parent: str | None = None,
               fork: bool = False) -> Session:
        if kind not in ("studio", "character", "job"):
            raise ValueError("loại phiên phải là studio, character hoặc job")
        with self.lock:
            if kind == "studio":
                old = next((s for s in self.sessions.values() if s.kind == "studio"), None)
                if old:
                    return old
            if kind == "character" and character:
                old = next((s for s in self.sessions.values() if s.kind == "character" and s.character == character), None)
                if old:
                    return old
            sid = uuid.uuid4().hex[:10]
            data = {"id": sid, "kind": kind, "character": character, "parent": parent,
                    "name": name or {"studio": "Studio"}.get(kind, character.split("/")[-1] if character else "Phiên mới")}
            if fork and parent:
                p = self.get(parent)
                if p.started:
                    data["fork_from"] = p.claude_id   # a job starts from the character session's context
                data["character"] = data["character"] or p.character
            s = Session(data)
            self.sessions[sid] = s
        s.add("system", text=f"Phiên {s.kind} được tạo" + (f" cho {s.character}" if s.character else ""))
        self.save()
        return s

    def system_prompt(self, s: Session) -> str:
        lines = [
            "Bạn đang chạy trong Asset Hub, studio cục bộ của repo này. Người dùng theo dõi mọi thao tác của bạn trên giao diện Hub, không phải terminal. Trả lời bằng tiếng Việt.",
            "AskUserQuestion KHÔNG có trong phiên này: mọi chỗ một skill hoặc bạn cần AskUserQuestion, gọi mcp__asset-hub__hub_ask với đúng các tham số đó.",
            "Khi có ảnh, clip hoặc thư mục khung cần người dùng xem hay duyệt, gọi mcp__asset-hub__hub_show (đường dẫn từ gốc repo).",
            "Chi phí fal.ai do Hub duyệt (ngưỡng mỗi lệnh, ngân sách phiên và ngày). Một lệnh hoặc một khoản chi bị từ chối: dừng, nói lý do, hỏi người dùng; không tìm cách khác để vượt chặn. Không đọc .env, không in FAL_KEY.",
            "Thẻ kết quả: khi gọi hub_show cho một ứng viên, ghi `score` (1-10, format.md §6) và `slot` (tên dòng manifest). Người dùng trả lời bằng tin nhắn bắt đầu bằng [Hub]: 'Chốt <đường dẫn>' = duyệt bản đó (dòng manifest ✅ kèm phiên bản, history.md, và `python scripts/source_prune.py <asset> --keep <file>` khi kết thúc phiên); 'Làm lại <đường dẫn>: <ghi chú>' = thử lại MỘT chỗ sửa theo ghi chú và các mục checklist chưa đạt (preflight: nêu câu prompt gây lỗi trước khi vẽ lại); 'Bỏ <đường dẫn>' = không dùng bản đó.",
            "Mọi script hoặc đoạn Python gửi request trả phí tới fal.ai (kể cả route reference-to-video tự gọi fal_client, các file *.run.py) phải gọi `from hub.charge import charge; charge(usd, 'việc gì', quality)` (sys.path có 'scripts') ngay trước request; gen_image.py, fal_video.py, text2motion.py đã gọi sẵn.",
        ]
        if s.kind == "studio":
            lines.append("Đây là phiên Studio: lên kế hoạch cho cả dự án và giao việc của từng nhân vật cho phiên của nhân vật đó bằng mcp__asset-hub__hub_delegate (xem phiên bằng mcp__asset-hub__hub_sessions). Không tự sửa file trong out/<class>/<id>/ của nhân vật.")
        elif s.character:
            lines.append(f"Phiên này làm cho nhân vật out/{s.character}/: đọc brief.md của nhân vật trước khi làm. Không sửa file của nhân vật khác.")
        if s.kind == "job":
            lines.append(f"Đây là phiên việc: {s.name}. Làm xong đúng việc đó, cập nhật manifest và history, rồi dừng.")
        return "\n".join(lines)

    def start(self, s: Session) -> None:
        cmd = claude_cmd()
        if not cmd:
            raise ValueError("không tìm thấy lệnh claude")
        if not self.check().get("ok"):
            raise ValueError("Claude chưa sẵn sàng: " + self.check().get("reason", ""))
        settings = load_settings()
        DIR.mkdir(parents=True, exist_ok=True)
        prompt_file = DIR / f"{s.id}.system.txt"
        prompt_file.write_text(self.system_prompt(s), encoding="utf-8")
        args = [cmd, "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
                "--include-partial-messages", "--forward-subagent-text", "--plugin-dir", str(MOD),
                "--allowedTools", " ".join(ALLOWED), "--disallowedTools", " ".join(DISALLOWED),
                # a file, not the text: claude is claude.CMD on Windows and cmd.exe cuts the command line at a newline
                "--append-system-prompt-file", str(prompt_file)]
        if s.started:
            args += ["--resume", s.claude_id]
        elif s.fork_from:
            args += ["--resume", s.fork_from, "--fork-session"]
        else:
            args += ["--session-id", s.claude_id]
        model = s.model or settings.get("model")
        if model:
            args += ["--model", model]
        if settings.get("effort"):
            args += ["--effort", settings["effort"]]
        env = {k: v for k, v in os.environ.items() if k != "FAL_KEY"}
        env.update(HUB_URL=self.hub_url, HUB_SESSION_ID=s.id, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
        s.status, s.error = "starting", ""
        s.proc = subprocess.Popen(args, cwd=ROOT, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=subprocess.PIPE)
        s.add("system", text="Khởi động Claude" + (" (tiếp tục phiên cũ)" if s.started else " (tách từ phiên nhân vật)" if s.fork_from else ""))
        threading.Thread(target=self._read, args=(s, s.proc), daemon=True).start()
        threading.Thread(target=self._read_err, args=(s, s.proc), daemon=True).start()

    def send(self, sid: str, text: str, source: str = "user") -> dict:
        s = self.get(sid)
        text = text.strip()
        if not text:
            raise ValueError("tin nhắn trống")
        with s.lock:
            if s.character and s.kind != "studio":
                other = next((o for o in self.sessions.values() if o is not s and o.character == s.character and o.busy
                              and o.kind != "studio"), None)
                if other:
                    s.queue.append(text)
                    s.add("user", text=text, source=source, queued=f"chờ phiên {other.name} của cùng nhân vật xong")
                    return {"ok": True, "queued": True}
            s.add("user", text=text, source=source)
            if s.busy:
                s.queue.append(text)
                return {"ok": True, "queued": True}
            if not s.proc or s.proc.poll() is not None:
                self.start(s)
            self._write(s, text)
        return {"ok": True}

    def _write(self, s: Session, text: str) -> None:
        msg = {"type": "user", "message": {"role": "user", "content": text}}
        s.status = "running"
        s.last_activity = now()
        s.proc.stdin.write((json.dumps(msg, ensure_ascii=False) + "\n").encode("utf-8"))
        s.proc.stdin.flush()

    def stop(self, sid: str, note: str = "Đã dừng") -> dict:
        s = self.get(sid)
        proc, s.proc, s.status = s.proc, None, "stopped"   # first, so the reader does not report the kill as an error
        if proc:
            kill_tree(proc)
        for p in self.pending.values():
            if p.session == sid and p.answer is None:
                self._resolve(p, {"allow": False, "reason": "phiên đã dừng", "answers": {}})
        s.status, s.proc, s.live = "stopped", None, ""
        s.queue.clear()
        s.add("system", text=note)
        self.save()
        return {"ok": True}

    def delete(self, sid: str) -> dict:
        self.stop(sid, "Đã xoá khỏi Hub")
        with self.lock:
            self.sessions.pop(sid, None)
        self.save()
        return {"ok": True}

    def rename(self, sid: str, name: str, model: str | None = None) -> dict:
        s = self.get(sid)
        if name:
            s.name = name[:60]
        if model is not None:
            s.model = model
        self.save()
        return {"ok": True}

    def stop_all(self) -> None:
        for s in list(self.sessions.values()):
            if s.proc and s.proc.poll() is None:
                kill_tree(s.proc)

    # ------------------------------------------------------------ stream-json

    def _read_err(self, s: Session, proc: subprocess.Popen) -> None:
        for raw in proc.stderr:
            line = raw.decode("utf-8", "replace").rstrip()
            if line:
                s.add("stderr", text=line[:2000])

    def _read(self, s: Session, proc: subprocess.Popen) -> None:
        for raw in proc.stdout:
            try:
                ev = json.loads(raw.decode("utf-8", "replace"))
            except ValueError:
                continue
            try:
                self._handle(s, ev)
            except Exception as e:  # noqa: BLE001 - one odd event never stops the reader
                s.add("stderr", text=f"Hub không đọc được một sự kiện: {e}")
        code = proc.wait()
        if s.proc is proc:
            s.proc = None
            s.live = ""
            if s.status != "stopped":
                s.status = "error" if code else "stopped"
                s.error = f"Claude thoát với mã {code}" if code else ""
                s.add("system", text=s.error or "Claude đã tắt (phiên giữ nguyên, gửi tin nhắn để tiếp tục)")
        self.save()

    def _handle(self, s: Session, ev: dict) -> None:
        t, st = ev.get("type"), ev.get("subtype")
        s.last_activity = now()
        agent = ev.get("parent_tool_use_id")
        if t == "system" and st == "init":
            s.claude_id, s.started = ev.get("session_id", s.claude_id), True
            s.fork_from = None
            s.status = "running"
            if getattr(s, "init_proc", None) is s.proc:   # -p sends init at every turn: show it once per process
                return
            s.init_proc = s.proc
            s.add("init", model=ev.get("model"), skills=ev.get("skills", []), tools=len(ev.get("tools", [])),
                  plugins=[p.get("name") for p in ev.get("plugins", [])], session=ev.get("session_id"),
                  permission=ev.get("permissionMode"), cwd=ev.get("cwd"))
            s.status = "running"
            self.save()
        elif t == "stream_event":
            e = ev.get("event", {})
            if e.get("type") == "content_block_delta" and e.get("delta", {}).get("type") == "text_delta" and not agent:
                s.live += e["delta"].get("text", "")
            elif e.get("type") == "message_start" and not agent:
                s.live = ""
        elif t == "assistant":
            s.live = ""
            for c in ev.get("message", {}).get("content", []):
                if c.get("type") == "text" and c.get("text", "").strip():
                    s.add("text", text=c["text"], agent=agent)
                elif c.get("type") == "thinking" and c.get("thinking", "").strip():
                    s.add("thinking", text=c["thinking"][:6000], agent=agent)
                elif c.get("type") == "tool_use":
                    s.add("tool", id=c.get("id"), name=c.get("name"), input=c.get("input"), agent=agent)
        elif t == "user":
            content = ev.get("message", {}).get("content")
            for c in content if isinstance(content, list) else []:
                if c.get("type") == "tool_result":
                    body = c.get("content")
                    if isinstance(body, list):
                        body = "\n".join(x.get("text", "") for x in body if isinstance(x, dict) and x.get("type") == "text")
                    s.add("tool_result", id=c.get("tool_use_id"), text=str(body or "")[:8000],
                          error=bool(c.get("is_error")), agent=agent)
        elif t == "result":
            u = ev.get("usage") or {}
            turn_tokens = {"input": u.get("input_tokens", 0), "output": u.get("output_tokens", 0),
                           "cache_read": u.get("cache_read_input_tokens", 0),
                           "cache_creation": u.get("cache_creation_input_tokens", 0)}
            for k, v in turn_tokens.items():
                s.tokens[k] = s.tokens.get(k, 0) + (v or 0)
            s.api_usd += ev.get("total_cost_usd") or 0
            s.turns += 1
            s.add("turn", ok=st == "success", subtype=st, tokens=turn_tokens, api_usd=ev.get("total_cost_usd"),
                  ms=ev.get("duration_ms"), steps=ev.get("num_turns"), text=(ev.get("result") or "")[:4000])
            s.status = "idle"
            self.save()
            self._turn_done(s, ev.get("result") or "")
        elif t == "rate_limit_event":
            s.rate = ev.get("rate_limit_info") or {k: v for k, v in ev.items() if k not in ("type", "uuid", "session_id")}
        elif t == "system" and st == "compact_boundary":
            s.add("system", text=f"{st}: {json.dumps({k: v for k, v in ev.items() if k not in ('type', 'subtype', 'uuid', 'session_id')}, ensure_ascii=False)[:300]}")

    def _turn_done(self, s: Session, final: str) -> None:
        # a delegated task finished: its answer goes back to the session that asked
        for d in self.delegations:
            if d["to"] == s.id and not d["done"]:
                d["done"] = True
                src = self.sessions.get(d["from"])
                if src:
                    try:
                        self.send(src.id, f"[Kết quả từ phiên {s.name}] (việc: {d['task'][:200]})\n\n{final}", source="delegate")
                    except ValueError:
                        pass
                break
        if s.queue and s.proc and s.proc.poll() is None:
            self._write(s, s.queue.pop(0))
        else:
            # a session of the same character that waited for this one
            for o in self.sessions.values():
                if o is not s and o.queue and not o.busy and o.character == s.character:
                    text = o.queue.pop(0)
                    if not o.proc or o.proc.poll() is not None:
                        self.start(o)
                    self._write(o, text)
                    break

    def _reaper(self) -> None:
        while True:
            time.sleep(60)
            limit = load_settings()["idle_minutes"] * 60
            for s in list(self.sessions.values()):
                if s.proc and s.proc.poll() is None and s.status == "idle" and now() - s.last_activity > limit:
                    self.stop(s.id, f"Tự tắt sau {limit // 60} phút rảnh (gửi tin nhắn để tiếp tục)")

    # ------------------------------------------------------------ cards

    def _card(self, s: Session, kind: str, payload: dict) -> Pending:
        p = Pending(s.id, kind, payload)
        with self.lock:
            self.pending[p.id] = p
        s.add("card", card=p.id, card_kind=kind, payload=payload)
        return p

    def _resolve(self, p: Pending, answer: dict) -> None:
        p.answer = answer
        p.event.set()
        s = self.sessions.get(p.session)
        if s:
            s.add("card_answer", card=p.id, answer=answer)
            if p.kind == "charge" and answer.get("allow"):
                self._book(s, p.payload.get("usd") or 0.0, p.payload.get("what", ""), "người dùng duyệt")
            if kind_needs_allowance(p) and answer.get("allow"):
                amount = answer.get("usd", p.payload.get("usd"))
                if amount is None:
                    amount = load_settings()["session_usd"]
                s.allowance = {"usd": float(amount) * 1.1 + 0.005, "until": now() + 1800, "what": p.payload.get("command", "")}

    def answer(self, card: str, answer: dict) -> dict:
        p = self.pending.get(card)
        if not p or p.answer is not None:
            raise ValueError("thẻ này đã được trả lời hoặc không còn")
        new_prompt = answer.get("prompt")
        if p.kind == "command" and answer.get("allow") and new_prompt and p.payload.get("prompt_file") \
                and new_prompt != p.payload.get("prompt"):
            (ROOT / p.payload["prompt_file"]).write_text(new_prompt, encoding="utf-8")   # the edited prompt is what gets drawn
            answer = {**answer, "prompt_edited": True}
            answer.pop("prompt", None)
        self._resolve(p, answer)
        return {"ok": True}

    def wait(self, card: str) -> dict:
        p = self.pending.get(card)
        if not p:
            return {"done": True, "allow": False, "reason": "thẻ không còn (Hub đã khởi động lại?)"}
        if p.event.wait(WAIT_S):
            return {"done": True, **(p.answer or {})}
        return {"done": False}

    # ------------------------------------------------------------ the mod and the paid scripts

    def gate(self, sid: str, command: str, description: str) -> dict:
        s = self.get(sid)
        try:
            r = subprocess.run([sys.executable, str(ROOT / "scripts" / "hub" / "cost_gate.py"), command], capture_output=True,
                               text=True, encoding="utf-8", timeout=60, cwd=ROOT,
                               env={k: v for k, v in os.environ.items() if k != "FAL_KEY"})
            est = json.loads(r.stdout or "{}")
        except (OSError, ValueError, subprocess.TimeoutExpired):
            est = {"paid": True, "usd": None, "note": "không ước được giá"}
        if not est.get("paid"):
            return {"action": "allow"}
        settings = load_settings()
        usd = est.get("usd")
        prompt = self._prompt_of(command)
        forced = bool(prompt) and settings.get("review_prompt")
        if usd is not None and est.get("quality") in (None, "low") and usd <= settings["per_command_usd"] \
                and self._fits(s, usd) and not forced:
            s.add("system", text=f"Lệnh trả phí ≈ {usd:.3f} USD dưới ngưỡng {settings['per_command_usd']:.2f}: tự chạy")
            return {"action": "allow"}
        p = self._card(s, "command", {"command": command, "description": description, "usd": usd,
                                      "quality": est.get("quality"), "note": est.get("note", ""),
                                      "items": est.get("items", []), **(prompt or {})})
        return {"action": "ask", "id": p.id}

    def _prompt_of(self, command: str) -> dict | None:
        """The --prompt-file of a paid command, its text and the prompt_lint report, for the editable prompt card."""
        m = re.search(r"--prompt-file[= ]+(\"[^\"]+\"|'[^']+'|\S+)", command)
        if not m:
            return None
        path = (ROOT / m.group(1).strip("\"'")).resolve()
        if not path.is_file() or ROOT not in path.parents:
            return None
        lint = ""
        lint_error = False
        if "gen_image" in command:
            kind = ["--kind", "pose"] if re.search(r"--name[= ]+\S*pose", command) else []
            try:
                r = subprocess.run([sys.executable, str(ROOT / "scripts" / "prompt_lint.py"), str(path), *kind],
                                   capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60, cwd=ROOT)
                lint, lint_error = (r.stdout + r.stderr).strip()[-3000:], r.returncode != 0
            except (OSError, subprocess.TimeoutExpired):
                pass
        return {"prompt_file": path.relative_to(ROOT).as_posix(), "prompt": path.read_text(encoding="utf-8")[:20000],
                "lint": lint, "lint_error": lint_error}

    def _fits(self, s: Session, usd: float) -> bool:
        st = load_settings()
        return s.spent + usd <= st["session_usd"] + 1e-9 and self.spent_today() + usd <= st["day_usd"] + 1e-9

    def charge(self, sid: str, amount, what: str, quality: str = "low") -> dict:
        s = self.sessions.get(sid)
        if not s:
            return {"action": "deny", "reason": "không có phiên Hub này"}
        st = load_settings()
        usd = None if amount is None else float(amount)
        reason = ""
        if quality not in ("low", "", None):   # medium / high never pass without the user (CLAUDE.md cost guard)
            p = self._card(s, "charge", {"usd": usd, "what": what, "quality": quality, "session_spent": round(s.spent, 4),
                                         "day_spent": round(self.spent_today(), 4)})
            return {"action": "ask", "id": p.id}
        if usd is not None and s.allowance["usd"] >= usd and now() < s.allowance["until"] and self._fits(s, usd):
            s.allowance["usd"] -= usd
            reason = "trong khoản đã duyệt"
        elif usd is not None and usd <= st["per_command_usd"] and self._fits(s, usd):
            reason = f"dưới ngưỡng {st['per_command_usd']:.2f}"
        else:
            p = self._card(s, "charge", {"usd": usd, "what": what, "session_spent": round(s.spent, 4),
                                         "day_spent": round(self.spent_today(), 4)})
            return {"action": "ask", "id": p.id}
        self._book(s, usd, what, reason)
        return {"action": "allow"}

    def _book(self, s: Session, usd: float, what: str, reason: str) -> None:
        s.spent += usd or 0
        LEDGER.parent.mkdir(parents=True, exist_ok=True)
        with LEDGER.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"t": round(now(), 2), "day": today(), "session": s.id, "usd": usd, "what": what},
                               ensure_ascii=False) + "\n")
        s.add("charge", usd=usd, what=what, reason=reason)
        self.save()

    def spent_today(self) -> float:
        total = 0.0
        try:
            for line in LEDGER.read_text(encoding="utf-8").splitlines():
                d = json.loads(line)
                if d.get("day") == today():
                    total += d.get("usd") or 0
        except (OSError, ValueError):
            pass
        return round(total, 4)

    def ask(self, sid: str, questions: list) -> dict:
        p = self._card(self.get(sid), "ask", {"questions": questions})
        return {"id": p.id}

    def permit(self, sid: str, tool: str, args: dict) -> dict:
        """A tool outside the mod's safe set: Edit / Write / NotebookEdit inside the repo pass, anything else asks."""
        path = args.get("file_path") or args.get("notebook_path")
        if tool in ("Edit", "Write", "NotebookEdit") and path:
            p = pathlib.Path(path)
            p = (ROOT / p).resolve() if not p.is_absolute() else p.resolve()
            if (p == ROOT or ROOT in p.parents) and ".git" not in p.relative_to(ROOT).parts:
                return {"action": "allow"}
        shown = {k: v for k, v in args.items() if k not in ("tool", "tool_use_id", "agentId", "requestMeta")}
        c = self._card(self.get(sid), "permit", {"tool": tool, "input": shown})
        return {"action": "ask", "id": c.id}

    def show(self, sid: str, args: dict) -> dict:
        s = self.get(sid)
        media = []
        for raw in args.get("paths") or []:
            p = (ROOT / str(raw).replace("\\", "/").lstrip("/")).resolve()
            if not any(p == r or r in p.parents for r in ((ROOT / "out").resolve(), (ROOT / "lib-fx").resolve())):
                continue
            if not p.exists():
                continue
            rel = p.relative_to(ROOT).as_posix()
            if p.is_dir():
                frames = sorted(p.rglob("*.png"))[:200]
                gifs = sorted(p.glob("*.gif"))
                media.append({"type": "dir", "path": rel, "gif": gifs[0].relative_to(ROOT).as_posix() if gifs else None,
                              "frames": [f.relative_to(ROOT).as_posix() for f in frames if "@2x" in f.as_posix() or "@" not in f.as_posix()][:120]})
            else:
                media.append({"type": "video" if p.suffix == ".mp4" else "image", "path": rel})
        style = self.style_of(s.character)
        s.add("show", title=args.get("title", ""), note=args.get("note", ""), media=media, score=args.get("score"),
              slot=args.get("slot", ""), style=style, checklist=checklist(style))
        return {"text": f"Đã hiện {len(media)} mục trên Asset Hub" + ("" if media else " (không có đường dẫn hợp lệ dưới out/ hoặc lib-fx/)")}

    def style_of(self, character: str | None) -> str:
        brief = OUT / (character or "") / "brief.md"
        try:
            m = re.search(r"style:\s*\**\s*(heroic|chunky)", brief.read_text(encoding="utf-8"), re.I)
        except OSError:
            m = None
        return m.group(1).lower() if m else "chunky"

    def delegate(self, sid: str, args: dict) -> dict:
        src = self.get(sid)
        character = str(args.get("character", "")).strip().strip("/").removeprefix("out/")
        if not (OUT / character / "brief.md").exists() and not (OUT / character).is_dir():
            return {"text": f"Không có nhân vật out/{character}/"}
        target = self.create("character", character=character)
        self.delegations.append({"from": src.id, "to": target.id, "task": args.get("task", ""), "created": now(), "done": False})
        src.add("delegate", to=target.id, name=target.name, task=args.get("task", ""))
        self.send(target.id, f"[Việc giao từ phiên {src.name}]\n{args.get('task', '')}", source="delegate")
        return {"text": f"Đã giao cho phiên {target.name} ({target.id}). Kết quả sẽ gửi lại thành một tin nhắn khi phiên đó xong; đừng chờ trong lượt này."}

    def sessions_brief(self) -> list:
        return [{k: x[k] for k in ("id", "name", "kind", "character", "status", "spent", "turns")} for x in self.list()["sessions"]]

    def events(self, sid: str, since: int) -> dict:
        s = self.get(sid)
        with s.lock:
            evs = [e for e in s.events if e["seq"] > since]
        open_cards = {p.id for p in self.pending.values() if p.session == sid and p.answer is None}
        return {"events": evs[-800:], "live": s.live, "session": self.summary(s), "open_cards": sorted(open_cards)}


STYLE_FILES = {"chunky": ROOT / ".claude" / "skills" / "fal-image" / "style-chunky.md",
               "heroic": ROOT / "docs" / "styles" / "heroic-vector-style" / "style-spec.md"}


def checklist(style: str) -> list[str]:
    """The review list of the character's style (section 8 of its file): the lines `- [ ] ...`."""
    try:
        text = STYLE_FILES[style].read_text(encoding="utf-8")
    except (KeyError, OSError):
        return []
    part = re.split(r"^## 8\b", text, flags=re.M)
    part = re.split(r"^## ", part[1], flags=re.M)[0] if len(part) > 1 else ""
    return [re.sub(r"\*\*|`", "", l[6:]).strip() for l in part.splitlines() if l.startswith("- [ ]")]


def kind_needs_allowance(p: Pending) -> bool:
    return p.kind == "command"
