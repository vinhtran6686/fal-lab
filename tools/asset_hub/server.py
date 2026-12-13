"""Asset Hub: local server (stdlib only) to browse every character and every lib-fx effect of the repo.

Run: python tools/asset_hub/server.py [--port 8766] [--no-browser]   (or `npm start` at the repo root)
Guide: docs/tools/asset_hub/asset-hub-guide.md

Reads the repo live (tools/asset_hub/scan.py); writes only on the user's request: trash / restore / permanent delete of a
character or of one asset (a still, a sheet folder, a clip, with their sidecars), pins (out/.work/asset_hub.json),
lib-fx builds (python lib-fx/build.py <effect>; frames are git-ignored), Claude sessions (agent.py: /api/agent/*).
The Frame Tuner is a tab of the Hub: /tuner/* is proxied to tools/frame_tuner/serve.py, which the Hub starts on first use.
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import pathlib
import shutil
import stat
import subprocess
import sys
import threading
import time
import http.client
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import agent  # noqa: E402
import fx_compose  # noqa: E402
import manifest  # noqa: E402
import sheet_edit  # noqa: E402
import scan  # noqa: E402

ROOT, OUT = scan.ROOT, scan.OUT
LIBFX = ROOT / "lib-fx"
STATIC = HERE / "static"
TRASH = OUT / "_trash"                       # git-ignored
STATE = OUT / ".work" / "asset_hub.json"     # git-ignored (out/**/.work/)
SERVE_ROOTS = (OUT, LIBFX)
TUNER_DIR, TUNER_PORT = ROOT / "tools" / "frame_tuner", 8767
STUDIO_PORT = 8765
CLIP_SIDECARS = (".json", ".prompt.txt", ".run.py", "_dearc.mp4", "_keyed.mp4")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("text/javascript", ".js")
build_lock = threading.Lock()
tuner_lock = threading.Lock()
HOP = {"connection", "keep-alive", "transfer-encoding", "te", "trailer", "upgrade", "proxy-authorization", "proxy-authenticate"}
tuner_proc: subprocess.Popen | None = None
studio_proc: subprocess.Popen | None = None


# ---------------------------------------------------------------- state, paths


def load_state() -> dict:
    try:
        return json.loads(STATE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"pins": []}


def save_state(state: dict) -> None:
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")


def inside(p: pathlib.Path, roots=SERVE_ROOTS) -> bool:
    rp = p.resolve()
    return any(rp == r.resolve() or r.resolve() in rp.parents for r in roots)


def character_dir(path: str) -> pathlib.Path:
    """'heroes/surya' -> out/heroes/surya, only when it is one of the scanned characters."""
    p = (OUT / path).resolve()
    if p not in [d.resolve() for d in scan.character_dirs()]:
        raise ValueError(f"không phải nhân vật: {path}")
    return p


def rmtree(p: pathlib.Path) -> None:
    def retry(func, path, _exc):   # Windows: read-only or briefly locked files
        os.chmod(path, stat.S_IWRITE)
        func(path)
    shutil.rmtree(p, onexc=retry) if sys.version_info >= (3, 12) else shutil.rmtree(p, onerror=retry)


def remove(p: pathlib.Path) -> None:
    rmtree(p) if p.is_dir() else p.unlink()


def mtime(p: pathlib.Path) -> float:
    try:
        return p.stat().st_mtime
    except OSError:
        return 0.0


def version_stamp() -> dict:
    """Newest mtimes, split so a change under out/ does not reload the fx catalog (and the other way round)."""
    chars = max([mtime(OUT / f) for f in scan.CLASS_DIRS] + [mtime(TRASH)] + [0.0])
    for c in scan.character_dirs():
        for p in (c, c / "brief.md", c / "meta.json", c / "frames", c / "frames" / "fx", c / "source" / "design",
                  c / "source" / "video"):
            chars = max(chars, mtime(p))
        if (c / "frames").is_dir():
            for d in (c / "frames").iterdir():
                chars = max(chars, mtime(d))
    return {"chars": chars, "fx": mtime(LIBFX / "catalog.json")}


# ---------------------------------------------------------------- characters


def api_characters() -> dict:
    pins = set(load_state().get("pins", []))
    chars = []
    for c in scan.scan_all():
        s = scan.summary(c)
        s["pinned"] = c["path"].removeprefix("out/") in pins
        chars.append(s)
    return {"characters": chars, "columns": matrix_columns()}


def api_waiting() -> dict:
    """Every ⏳ slot of every character, for the review queue."""
    items = []
    for c in scan.scan_all():
        for sl in c["slots"]:
            if sl["state"] == "wait" and sl["manifest"]:
                m = next(iter([*sl["media"], *sl["alts"]]), None)
                items.append({"path": f"{c['folder']}/{c['id']}", "id": c["id"], "cls": c["cls"], "key": sl["key"],
                              "label": sl["label"], "status": sl["manifest"]["status"], "note": sl["manifest"]["note"],
                              "line": sl["manifest"]["line"], "raw": sl["manifest"]["raw"],
                              "thumb": m.get("thumb") if m else None, "mtime": m["mtime"] if m else 0})
    return {"items": items}


def matrix_columns() -> list[dict]:
    """The columns of the overview matrix: one per standard slot; skills are summed into one column."""
    return [{"key": k, "label": lab} for k, lab in (
        ("master", "master"), ("icon", "icon"), ("idle_side", "idle"), ("move", "di chuyển"), ("attack", "đánh"),
        ("death_side", "chết"), ("respawn_side", "hồi sinh"), ("levelup_side", "lên cấp"), ("fx_respawn", "fx hồi sinh"),
        ("fx_levelup", "fx lên cấp"), ("skills", "skill"))]


def tuner_map(asset: pathlib.Path) -> dict:
    """sheet -> {ws, hero, action} for every Frame Tuner workspace that holds clips of this character
    (its own source/video, or a lineup with a sprite_prep.json). The tuner's own naming, never re-derived here."""
    from sprite_prep.workspace import Workspace   # light (stdlib only); scripts/ is on sys.path via scan
    found = {}
    for ws in Workspace.discover():
        own = ws.dir.resolve() == asset.resolve()
        if not own and asset.name not in ws.cfg.get("heroes", {}):
            continue
        hero = asset.name if asset.name in ws.cfg.get("heroes", {}) else next(iter(ws.cfg.get("heroes", {})), None)
        for action, a in ws.cfg.get("actions", {}).get(hero, {}).items():
            sheet = a.get("sheet") or action
            if own or sheet not in found:   # the character's own clips win over a lineup
                found[sheet] = {"ws": ws.id, "hero": hero, "action": action, "lineup": not own}
    return found


def api_character(path: str) -> dict:
    asset = character_dir(path)
    c = scan.scan_character(asset)
    c["pinned"] = path in load_state().get("pins", [])
    try:
        c["tuner"] = tuner_map(asset)
    except Exception as e:  # noqa: BLE001 - the Hub still works without the tuner links
        c["tuner"], c["tuner_error"] = {}, str(e)
    return c


# ---------------------------------------------------------------- fx


def read_catalog() -> dict:
    return json.loads((LIBFX / "catalog.json").read_text(encoding="utf-8"))


def api_fx() -> dict:
    """Light list from catalog.json only (one is_dir per effect); frames and qa details come from /api/fx/one."""
    items = []
    for eid, e in read_catalog().items():
        d = LIBFX / e.get("dir", eid)
        parts = eid.split("/")
        qa = e.get("qa")
        items.append({
            "id": eid, "name": e.get("name", parts[-1]), "desc": e.get("desc", ""), "status": e.get("status", "draft"),
            "tags": e.get("tags", []), "kit": bool(e.get("kit")), "qa": qa if isinstance(qa, str) else "ok",
            "group": parts[0], "family": "/".join(parts[:-1]),
            "preview": scan.rel(d / "preview.gif") if (d / "preview.gif").exists() else None,
            "built": (d / "frames").is_dir(),
        })
    return {"effects": items}


def api_fx_one(eid: str) -> dict:
    catalog = read_catalog()
    if eid not in catalog:
        raise ValueError(f"không có effect {eid}")
    e = catalog[eid]
    d = LIBFX / e.get("dir", eid)
    meta = {}
    if (d / "meta.json").exists():
        try:
            meta = json.loads((d / "meta.json").read_text(encoding="utf-8"))
        except ValueError:
            pass
    qa = meta.get("qa") if isinstance(meta.get("qa"), dict) else {}
    frames = sorted((d / "frames").glob("*.png")) if (d / "frames").is_dir() else []
    return {
        "id": eid, "fps": e.get("fps", 30), "frames_n": e.get("frames"), "size_2x": e.get("frame_size_2x"),
        "anchor_2x": e.get("anchor_2x"), "hit_frame": e.get("hit_frame"), "source": meta.get("source", ""),
        "qa_fail": qa.get("fail", []), "qa_warn": qa.get("warn", []), "frames": [scan.rel(f) for f in frames],
        "preview_game": scan.rel(d / "preview_game.gif") if (d / "preview_game.gif").exists() else None,
        "mtime": mtime(d / "frames"),
    }


def do_fx_build(body: dict) -> dict:
    eid = body.get("id", "")
    if eid not in read_catalog():
        raise ValueError(f"không có effect {eid}")
    if not build_lock.acquire(blocking=False):
        raise ValueError("đang build một effect khác, đợi xong rồi thử lại")
    try:
        env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
        r = subprocess.run([sys.executable, str(LIBFX / "build.py"), eid], cwd=ROOT, env=env, capture_output=True,
                           text=True, encoding="utf-8", errors="replace", timeout=600)
    finally:
        build_lock.release()
    log = (r.stdout + r.stderr).strip().splitlines()[-20:]
    return {"ok": r.returncode == 0, "log": log}


# ---------------------------------------------------------------- trash
# out/_trash/<time>__<label>/_trash.json  {kind: character|asset, owner, id, folder, label, time, items: [repo paths],
#                                          meta_states: {sheet: state}}
# out/_trash/<time>__<label>/files/<repo path>   the moved files and folders


def to_trash(kind: str, owner: str, label: str, paths: list[pathlib.Path], meta_states: dict | None = None) -> str:
    TRASH.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d_%H%M%S")
    entry = TRASH / f"{stamp}__{label.replace('/', '__')}"
    n = 2
    while entry.exists():
        entry = TRASH / f"{stamp}__{label.replace('/', '__')}_{n}"
        n += 1
    items = []
    for p in paths:
        rel = scan.rel(p)
        dest = entry / "files" / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(p), str(dest))
        items.append(rel)
    owner_dir = OUT / owner
    (entry / "_trash.json").write_text(json.dumps(
        {"kind": kind, "owner": owner, "id": owner_dir.name, "folder": owner_dir.parent.name, "label": label,
         "time": time.strftime("%Y-%m-%d %H:%M:%S"), "items": items, "meta_states": meta_states or {}},
        ensure_ascii=False, indent=1), encoding="utf-8")
    return entry.name


def trash_entry(name: str) -> pathlib.Path:
    entry = (TRASH / name).resolve()
    if entry.parent != TRASH.resolve() or not (entry / "_trash.json").exists():
        raise ValueError("không có mục này trong thùng rác")
    return entry


def api_trash() -> dict:
    items = []
    if TRASH.is_dir():
        for d in sorted(TRASH.iterdir(), reverse=True):
            if d.is_dir() and (d / "_trash.json").exists():
                meta = json.loads((d / "_trash.json").read_text(encoding="utf-8"))
                meta["entry"] = d.name
                items.append(meta)
    return {"items": items}


def do_restore(body: dict) -> dict:
    entry = trash_entry(body.get("entry", ""))
    meta = json.loads((entry / "_trash.json").read_text(encoding="utf-8"))
    if meta["kind"] == "asset" and not (OUT / meta["owner"]).is_dir():
        raise ValueError(f"nhân vật {meta['owner']} không còn: khôi phục nhân vật trước")
    clash = [rel for rel in meta["items"] if (ROOT / rel).exists()]
    if clash:
        raise ValueError("đã có file ở chỗ cũ: " + ", ".join(clash))
    for rel in meta["items"]:
        dest = ROOT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(entry / "files" / rel), str(dest))
    if meta.get("meta_states"):
        mpath = OUT / meta["owner"] / "meta.json"
        if mpath.exists():
            m = json.loads(mpath.read_text(encoding="utf-8"))
            m.setdefault("states", {}).update(meta["meta_states"])
            mpath.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    rmtree(entry)
    return {"ok": True, "owner": meta["owner"], "label": meta["label"]}


def do_trash_purge(body: dict) -> dict:
    rmtree(trash_entry(body.get("entry", "")))
    return {"ok": True}


def do_trash_clear(_body: dict) -> dict:
    n = 0
    if TRASH.is_dir():
        for d in list(TRASH.iterdir()):
            if d.resolve().parent == TRASH.resolve():
                remove(d)
                n += 1
    return {"ok": True, "removed": n}


# ---------------------------------------------------------------- delete


def do_delete(body: dict) -> dict:
    """A whole character: mode trash (no confirmation, undo from the toast or the Trash tab) or permanent."""
    path, mode = body.get("path", ""), body.get("mode")
    target = character_dir(path)
    if mode == "trash":
        entry = to_trash("character", path, path, [target])
        unpin(path)
        return {"ok": True, "entry": entry}
    if mode == "permanent":
        rmtree(target)
        unpin(path)
        return {"ok": True}
    raise ValueError("mode phải là trash hoặc permanent")


def asset_targets(asset: pathlib.Path, src: str) -> list[pathlib.Path]:
    """The files one media item stands for: a sheet folder, or a still / clip with its sidecars.
    Only media the scanner shows for this character, only inside its own folder, never the rig."""
    c = scan.scan_character(asset)
    shown = {m.get("dir") or m.get("src") for s in c["slots"] for m in [*s["media"], *s["alts"]]}
    if src not in shown:
        raise ValueError("không thấy asset này trong nhân vật")
    p = (ROOT / src).resolve()
    if asset.resolve() not in p.parents:
        raise ValueError("asset nằm ngoài thư mục nhân vật (ví dụ clip của lưới dùng chung): xoá ở chỗ gốc")
    if (asset / "source" / "rig").resolve() in [p, *p.parents]:
        raise ValueError("không xoá rig từ Hub: dùng Rig Studio")
    if p.is_dir():
        return [p]
    targets = [p]
    stem = p.name[: -len(p.suffix)] if p.suffix else p.name
    for side in (".json",) if p.suffix == ".png" else CLIP_SIDECARS if p.suffix == ".mp4" else ():
        q = p.with_name(stem + side)
        if q.exists():
            targets.append(q)
    return targets


def do_asset_delete(body: dict) -> dict:
    path, src, mode = body.get("path", ""), body.get("src", ""), body.get("mode")
    asset = character_dir(path)
    targets = asset_targets(asset, src)
    meta_states = {}
    mpath = asset / "meta.json"
    sheet = targets[0].name if targets[0].is_dir() and targets[0].parent == asset / "frames" else None
    if sheet and mpath.exists():
        m = json.loads(mpath.read_text(encoding="utf-8"))
        if sheet in m.get("states", {}):
            meta_states[sheet] = m["states"].pop(sheet)
            mpath.write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    label = f"{path}/{targets[0].name}"
    if mode == "trash":
        entry = to_trash("asset", path, label, targets, meta_states)
        return {"ok": True, "entry": entry, "removed": [scan.rel(t) for t in targets]}
    if mode == "permanent":
        removed = [scan.rel(t) for t in targets]
        for t in targets:
            remove(t)
        return {"ok": True, "removed": removed}
    raise ValueError("mode phải là trash hoặc permanent")


# ---------------------------------------------------------------- small actions


def unpin(path: str) -> None:
    state = load_state()
    if path in state.get("pins", []):
        state["pins"].remove(path)
        save_state(state)


_LLM = {"day": "", "n": 0}
LLM_DAILY_MAX = 60   # cheap-model calls per day from the Hub (each about 0.0005 USD); a hard stop, not a prompt


def do_llm_ideas(body: dict) -> dict:
    """6 character ideas from a few words, by the cheap helper model (scripts/llm_assist.py, ~0.0005 USD). Claude stays the main model."""
    day = time.strftime("%Y-%m-%d")
    if _LLM["day"] != day:
        _LLM.update(day=day, n=0)
    if _LLM["n"] >= LLM_DAILY_MAX:
        raise ValueError(f"Hôm nay đã gợi ý {LLM_DAILY_MAX} lần, đủ rồi. Bạn vẫn có thể gõ ý tưởng của mình.")
    _LLM["n"] += 1
    sys.path.insert(0, str(ROOT / "scripts"))
    import llm_assist  # noqa: E402
    try:
        return llm_assist.ideas(str(body.get("seed", ""))[:300], str(body.get("kind", ""))[:60])
    except SystemExit as e:   # FAL_KEY missing
        raise ValueError(str(e) or "Chưa có khóa fal.ai") from None
    except Exception as e:  # noqa: BLE001
        raise ValueError(f"Chưa lấy được gợi ý ({type(e).__name__}). Bạn vẫn có thể gõ ý tưởng của mình.") from None


def do_llm_suggest(body: dict) -> dict:
    """Edit suggestions from looking at one still of a character, by the cheap helper model (~0.0005 USD)."""
    rel = str(body.get("image", ""))
    img = (ROOT / rel).resolve()
    if OUT.resolve() not in img.parents or not img.is_file() or img.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
        raise ValueError("không có ảnh để xem")
    day = time.strftime("%Y-%m-%d")
    if _LLM["day"] != day:
        _LLM.update(day=day, n=0)
    if _LLM["n"] >= LLM_DAILY_MAX:
        raise ValueError(f"Hôm nay đã gợi ý {LLM_DAILY_MAX} lần, đủ rồi. Bạn vẫn có thể gõ yêu cầu của mình.")
    _LLM["n"] += 1
    sys.path.insert(0, str(ROOT / "scripts"))
    import llm_assist  # noqa: E402
    try:
        return llm_assist.suggest(str(img), str(body.get("hero", ""))[:60], str(body.get("pose", ""))[:80], str(body.get("note", ""))[:300])
    except SystemExit as e:
        raise ValueError(str(e) or "Chưa có khóa fal.ai") from None
    except Exception as e:  # noqa: BLE001
        raise ValueError(f"Chưa lấy được gợi ý ({type(e).__name__}). Bạn vẫn có thể gõ yêu cầu của mình.") from None


def do_pin(body: dict) -> dict:
    path = body.get("path", "")
    character_dir(path)
    state = load_state()
    pins = [p for p in state.get("pins", []) if p != path]
    if body.get("pinned"):
        pins.append(path)
    state["pins"] = pins
    save_state(state)
    return {"ok": True, "pins": pins}


def tuner_up() -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{TUNER_PORT}/api/ping", timeout=0.8):
            return True
    except OSError:
        return False


def ensure_tuner() -> None:
    """Start the Frame Tuner's server (a child of the Hub: Ctrl+C stops both) unless it already answers."""
    global tuner_proc
    with tuner_lock:
        if tuner_up():
            return
        if tuner_proc is None or tuner_proc.poll() is not None:
            env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
            tuner_proc = subprocess.Popen([sys.executable, "serve.py", str(TUNER_PORT)], cwd=TUNER_DIR, env=env)
        for _ in range(60):
            if tuner_up():
                return
            if tuner_proc.poll() is not None:
                raise ValueError("Frame Tuner dừng ngay khi chạy (thiếu numpy / scipy / Pillow?): xem terminal của Hub")
            time.sleep(0.5)
    raise ValueError("Frame Tuner chưa trả lời sau 30 s")


def do_manifest_status(body: dict) -> dict:
    asset = character_dir(body.get("path", ""))
    return manifest.set_status(asset, int(body["line"]), body.get("expect", ""), body.get("to", ""), body.get("note", ""))


def do_manifest_revert(body: dict) -> dict:
    asset = character_dir(body.get("path", ""))
    return manifest.revert(asset, int(body["line"]), body.get("expect", ""), body.get("restore", ""))


def do_manifest_add(body: dict) -> dict:
    asset = character_dir(body.get("path", ""))
    key = body.get("key", "")
    if not key or "|" in key or "*" in key:
        raise ValueError("tên slot không hợp lệ")
    return manifest.add_row(asset, key, body.get("from", ""), body.get("kind", ""), body.get("to", "done"), body.get("note", ""))


def do_manifest_approve_waiting(body: dict) -> dict:
    """Every ⏳ row of one character -> ✅ (bottom-up, so the line numbers of the rows above stay valid)."""
    asset = character_dir(body.get("path", ""))
    rows = [r for r in manifest.read_manifest(asset / "brief.md") or [] if r["state"] == "wait"]
    done = [manifest.set_status(asset, r["line"], r["raw"], "done", body.get("note", ""))
            for r in sorted(rows, key=lambda r: -r["line"])]
    return {"ok": True, "changed": done}


def api_sheet(path: str, sheet: str) -> dict:
    asset = character_dir(path)
    if not (asset / "frames" / sheet).is_dir() or "/" in sheet or "\\" in sheet or sheet.startswith("."):
        raise ValueError("không có sheet này")
    st = sheet_edit.info(asset, sheet)
    st["frames_2x"] = [scan.rel(pathlib.Path(p)) for p in st["frames_2x"]]
    st["mtime"] = mtime(asset / "frames" / sheet)
    return st


def do_sheet_save(body: dict) -> dict:
    asset = character_dir(body.get("path", ""))
    with build_lock:
        return sheet_edit.save(asset, body.get("sheet", ""), body.get("edits", {}), body.get("delete", []))


def do_sheet_restore(body: dict) -> dict:
    return sheet_edit.restore(character_dir(body.get("path", "")), body.get("sheet", ""))


def do_fx_compose(body: dict) -> dict:
    asset = character_dir(body.get("path", ""))
    if not build_lock.acquire(blocking=False):
        raise ValueError("đang dựng một fx khác, đợi xong rồi thử lại")
    try:
        name, save = body.get("name", ""), bool(body.get("save"))
        target = asset / "frames" / "fx" / name
        entry = None
        if save and name and target.exists():
            if not body.get("overwrite"):
                raise ValueError(f"EXISTS: đã có frames/fx/{name}")
            recipe = asset / "source" / "fx" / f"hub_{name}.json"
            entry = to_trash("asset", body.get("path", ""), f"{body.get('path', '')}/fx_{name}",
                             [target] + ([recipe] if recipe.exists() else []))
        result = fx_compose.compose(asset, body, save)
        result["trashed"] = entry
        return result
    finally:
        build_lock.release()


def do_fx_compose_undo(body: dict) -> dict:
    """Undo "replace": drop the new frames/fx/<name> and its recipe, then bring the old layer back from the trash."""
    asset = character_dir(body.get("path", ""))
    name = body.get("name", "")
    if not fx_compose.NAME.match(name):
        raise ValueError("tên fx không hợp lệ")
    trash_entry(body.get("entry", ""))   # check before removing anything
    for p in (asset / "frames" / "fx" / name, asset / "source" / "fx" / f"hub_{name}.json"):
        if p.exists():
            remove(p)
    return do_restore({"entry": body["entry"]})


def studio_up() -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{STUDIO_PORT}/api/state", timeout=0.8):
            return True
    except OSError:
        return False


def do_studio(body: dict) -> dict:
    """Start the Rig & Pose Studio on this character (a child of the Hub) unless a Studio already runs."""
    global studio_proc
    url = f"http://127.0.0.1:{STUDIO_PORT}/"
    if studio_up():
        return {"ok": True, "url": url, "note": "Studio đang chạy (có thể đang mở nhân vật khác)"}
    asset = character_dir(body.get("path", ""))
    if not (asset / "source" / "rig").is_dir():
        raise ValueError("nhân vật chưa có rig (source/rig/): dựng rig bằng Puppet Kit trước")
    env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
    studio_proc = subprocess.Popen([sys.executable, str(ROOT / "tools" / "studio" / "server.py"), "--asset", str(asset),
                                    "--port", str(STUDIO_PORT), "--no-browser"], cwd=ROOT, env=env)
    for _ in range(60):
        if studio_up():
            return {"ok": True, "url": url, "started": True}
        if studio_proc.poll() is not None:
            raise ValueError("Rig Studio dừng ngay khi chạy: xem terminal của Hub")
        time.sleep(0.5)
    raise ValueError("Rig Studio chưa trả lời sau 30 s")


AGENT: agent.Manager | None = None   # created in main() with the Hub's own URL


def agent_post(path: str, body: dict) -> dict:
    """Claude sessions: the UI's calls and the calls of the mod / paid scripts running inside a session."""
    m = AGENT
    sid = body.get("session") or body.get("id", "")
    if path == "create":
        s = m.create(body.get("kind", "character"), body.get("character"), body.get("name", ""), body.get("parent"),
                     bool(body.get("fork")))
        if body.get("text"):
            m.send(s.id, body["text"])
        return {"ok": True, "id": s.id}
    if path == "send":
        return m.send(body["id"], body.get("text", ""))
    if path == "stop":
        return m.stop(body["id"])
    if path == "delete":
        return m.delete(body["id"])
    if path == "rename":
        return m.rename(body["id"], body.get("name", ""), body.get("model"))
    if path == "settings":
        return {"ok": True, "settings": agent.save_settings(body.get("values", {}))}
    if path == "answer":
        return m.answer(body["card"], body.get("answer", {}))
    if path == "upload":
        return m.upload(body.get("name", ""), body.get("data", ""))
    if path == "gate":
        return m.gate(sid, body.get("command", ""), body.get("description", ""))
    if path == "charge":
        return m.charge(sid, body.get("amount"), body.get("what", ""), body.get("quality") or "low")
    if path == "wait":
        return m.wait(body.get("id", ""))
    if path == "ask":
        return m.ask(sid, body.get("questions") or [])
    if path == "permit":
        return m.permit(sid, body.get("tool", ""), body.get("input") or {})
    if path == "show":
        return m.show(sid, body.get("args") or {})
    if path == "sessions":
        return {"sessions": m.sessions_brief()}
    if path == "delegate":
        return m.delegate(sid, body.get("args") or {})
    raise ValueError("không tìm thấy")


POSTS = {"/api/llm/ideas": do_llm_ideas, "/api/llm/suggest": do_llm_suggest, "/api/sheet/save": do_sheet_save, "/api/sheet/restore": do_sheet_restore, "/api/fx/compose": do_fx_compose, "/api/fx/compose/undo": do_fx_compose_undo,
         "/api/tool/studio": do_studio, "/api/manifest/status": do_manifest_status, "/api/manifest/revert": do_manifest_revert,
         "/api/manifest/add": do_manifest_add, "/api/manifest/approve-waiting": do_manifest_approve_waiting,
         "/api/delete": do_delete, "/api/asset/delete": do_asset_delete, "/api/restore": do_restore,
         "/api/trash/purge": do_trash_purge, "/api/trash/clear": do_trash_clear, "/api/pin": do_pin,
         "/api/fx/build": do_fx_build}


# ---------------------------------------------------------------- http


class Handler(BaseHTTPRequestHandler):
    server_version = "AssetHub/1"

    def log_message(self, fmt, *args):
        if "/api/version" not in (args[0] if args else ""):
            sys.stderr.write("[hub] " + (fmt % args) + "\n")

    def send_json(self, data, code=200):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def send_file(self, p: pathlib.Path, cache=True):
        size = p.stat().st_size
        ctype = mimetypes.guess_type(p.name)[0] or "application/octet-stream"
        start, end = 0, size - 1
        rng = self.headers.get("Range")
        if rng and rng.startswith("bytes="):
            a, _, b = rng[6:].split(",")[0].partition("-")
            if a:
                start, end = int(a), (int(b) if b else size - 1)
            else:
                start = max(0, size - int(b))
            end = min(end, size - 1)
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        else:
            self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Cache-Control", "no-cache" if cache else "no-store")
        self.send_header("Last-Modified", self.date_time_string(int(p.stat().st_mtime)))
        self.end_headers()
        with open(p, "rb") as f:
            f.seek(start)
            left = end - start + 1
            while left > 0:
                chunk = f.read(min(1 << 16, left))
                if not chunk:
                    break
                try:
                    self.wfile.write(chunk)
                except (ConnectionResetError, BrokenPipeError):
                    return
                left -= len(chunk)

    def proxy_tuner(self, method: str):
        """/tuner/<rest> -> the Frame Tuner's server at /<rest> (same query, body and content headers)."""
        if self.path in ("/tuner", "/tuner?") or self.path.startswith("/tuner?"):
            self.send_response(302)
            self.send_header("Location", "/tuner/" + self.path[len("/tuner"):])
            self.end_headers()
            return
        try:
            ensure_tuner()
        except ValueError as e:
            return self.send_json({"error": str(e)}, 503)
        n = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(n) if n else None
        headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP and k.lower() != "host"}
        conn = http.client.HTTPConnection("127.0.0.1", TUNER_PORT, timeout=600)
        try:
            conn.request(method, self.path[len("/tuner"):] or "/", body=body, headers=headers)
            r = conn.getresponse()
            data = r.read()
        except OSError as e:
            return self.send_json({"error": f"Frame Tuner không trả lời: {e}"}, 502)
        finally:
            conn.close()
        self.send_response(r.status)
        for k, v in r.getheaders():
            if k.lower() not in HOP and k.lower() != "content-length":
                self.send_header(k, v)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (ConnectionResetError, BrokenPipeError):
            pass

    def do_GET(self):
        if self.path == "/tuner" or self.path.startswith(("/tuner/", "/tuner?")):
            return self.proxy_tuner("GET")
        url = urlparse(self.path)
        path, q = unquote(url.path), parse_qs(url.query)
        try:
            if path in ("/", "/index.html"):
                return self.send_file(STATIC / "index.html", cache=False)
            if path.startswith("/static/"):
                p = (STATIC / path[len("/static/"):]).resolve()
                if STATIC.resolve() in p.parents and p.is_file():
                    return self.send_file(p, cache=False)
            if path.startswith("/file/"):
                p = (ROOT / path[len("/file/"):]).resolve()
                if inside(p) and p.is_file():
                    return self.send_file(p)
            if path == "/api/ping":
                return self.send_json({"ok": True, "tool": "asset_hub"})
            if path == "/api/version":
                return self.send_json(version_stamp())
            if path == "/api/characters":
                return self.send_json(api_characters())
            if path == "/api/character":
                return self.send_json(api_character(q.get("path", [""])[0]))
            if path == "/api/agent/check":
                return self.send_json(AGENT.check(force=q.get("force", [""])[0] == "1"))
            if path == "/api/agent/list":
                return self.send_json(AGENT.list())
            if path == "/api/agent/events":
                return self.send_json(AGENT.events(q.get("id", [""])[0], int(q.get("since", ["0"])[0] or 0)))
            if path == "/api/waiting":
                return self.send_json(api_waiting())
            if path == "/api/fx":
                return self.send_json(api_fx())
            if path == "/api/fx/one":
                return self.send_json(api_fx_one(q.get("id", [""])[0]))
            if path == "/api/sheet":
                return self.send_json(api_sheet(q.get("path", [""])[0], q.get("sheet", [""])[0]))
            if path == "/api/fx/palettes":
                return self.send_json({"palettes": fx_compose.palettes()})
            if path == "/api/trash":
                return self.send_json(api_trash())
            self.send_json({"error": "không tìm thấy"}, 404)
        except ValueError as e:
            self.send_json({"error": str(e)}, 400)
        except Exception as e:  # noqa: BLE001 - show the error in the page instead of dropping the connection
            self.send_json({"error": f"{type(e).__name__}: {e}"}, 500)

    def do_POST(self):
        if self.path.startswith("/tuner/"):
            return self.proxy_tuner("POST")
        path = urlparse(self.path).path
        if self.headers.get("X-Asset-Hub") != "1":
            return self.send_json({"error": "thiếu header X-Asset-Hub"}, 403)
        if path.startswith("/api/agent/"):
            try:
                n = int(self.headers.get("Content-Length") or 0)
                return self.send_json(agent_post(path[len("/api/agent/"):], json.loads(self.rfile.read(n) or b"{}")))
            except (ValueError, KeyError) as e:
                return self.send_json({"error": str(e)}, 400)
            except Exception as e:  # noqa: BLE001
                return self.send_json({"error": f"{type(e).__name__}: {e}"}, 500)
        fn = POSTS.get(path)
        if not fn:
            return self.send_json({"error": "không tìm thấy"}, 404)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(n) or b"{}")
            self.send_json(fn(body))
        except ValueError as e:
            self.send_json({"error": str(e)}, 400)
        except Exception as e:  # noqa: BLE001
            self.send_json({"error": f"{type(e).__name__}: {e}"}, 500)


def main():
    ap = argparse.ArgumentParser(description="Asset Hub: browse characters and lib-fx effects")
    ap.add_argument("--port", type=int, default=8766)
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args()
    httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    httpd.daemon_threads = True
    url = f"http://127.0.0.1:{args.port}/"
    global AGENT
    AGENT = agent.Manager(url.rstrip("/"))
    print(f"[Asset Hub] {url}   (Ctrl+C để dừng)", flush=True)
    if not args.no_browser:
        threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        if AGENT:
            AGENT.stop_all()
        for proc in (tuner_proc, studio_proc):
            if proc and proc.poll() is None:
                proc.terminate()


if __name__ == "__main__":
    main()
