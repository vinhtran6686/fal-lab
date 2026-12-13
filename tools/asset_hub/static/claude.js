// Asset Hub: the Claude tab. Sessions (studio, characters, jobs) run by tools/asset_hub/agent.py; every event of a
// session (text as it streams, tools and their results, subagents, cards, turns with tokens, fal charges) is drawn here.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const file = (rel, v) => "/file/" + rel.split("/").map(encodeURIComponent).join("/") + (v ? `?v=${v}` : "");
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n || 0));
const usd = (x) => (x == null ? "?" : "$" + Number(x).toFixed(x < 0.1 ? 3 : 2));
const KIND = { studio: "🎬 Studio", character: "🧍 Nhân vật", job: "🔧 Việc" };
const STATUS = { running: "đang chạy", starting: "đang khởi động", waiting: "chờ bạn", idle: "rảnh", stopped: "đã tắt", error: "lỗi" };
const MODELS = [["", "mặc định"], ["opus", "Opus"], ["sonnet", "Sonnet"], ["haiku", "Haiku"]];

const C = { ctx: null, check: null, list: null, sid: null, seen: 0, timer: null, nodes: {}, raw: false, events: [] };

export function initClaude(ctx) {
  C.ctx = ctx;
  $("#cxCheck").onclick = () => runCheck(true);
  $("#cxSettings").onclick = openSettings;
  $("#cxNewStudio").onclick = async () => { const r = await ctx.api("/api/agent/create", { kind: "studio" }); ctx.go("#claude/" + r.id); };
  $("#cxNewChar").onclick = openWizard;
  $("#cxEditChar").onclick = openEditWizard;
  $("#cxRaw").onchange = (e) => { C.raw = e.target.checked; redraw(); };
  $("#cxSend").onclick = send;
  $("#cxInput").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
  $("#cxAttach").onclick = () => $("#cxFile").click();
  $("#cxFile").onchange = (e) => { attach([...e.target.files]); e.target.value = ""; };
  const input = $("#cxInput");
  input.addEventListener("dragover", (e) => { e.preventDefault(); input.classList.add("drop"); });
  input.addEventListener("dragleave", () => input.classList.remove("drop"));
  input.addEventListener("drop", (e) => {
    e.preventDefault(); input.classList.remove("drop");
    if (e.dataTransfer.files.length) return attach([...e.dataTransfer.files]);
    const url = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
    const m = url && decodeURIComponent(url).match(/\/file\/([^?#]+)/);   // an image dragged from another tab of the Hub
    if (m) insertPath(m[1]);
  });
  setInterval(refreshList, 3000);
  runCheck(false).then(refreshList);
}

// ------------------------------------------------------------------ check, list

async function runCheck(force) {
  $("#cxCheckState").textContent = "đang kiểm tra…";
  try { C.check = await C.ctx.api("/api/agent/check" + (force ? "?force=1" : "")); }
  catch (e) { C.check = { ok: false, reason: e.message }; }
  const ck = C.check, a = ck.auth || {};
  $("#cxCheckState").innerHTML = ck.ok
    ? `<span class="ok">● Claude sẵn sàng</span><small>${esc(a.authMethod || "")} · ${esc(a.planTier || a.subscriptionType || "")} · ${esc(ck.version || "")}<br>hết hạn đăng nhập ${esc((a.loginExpiresAt || "").slice(0, 10))}</small>`
    : `<span class="bad">● Chưa dùng được</span><small>${esc(ck.reason || "")}</small>`;
  document.body.classList.toggle("claude-off", !ck.ok);
  $("#cxInput").disabled = $("#cxSend").disabled = !ck.ok;
  $("#cxInput").placeholder = ck.ok ? "Nhắn cho Claude… (Enter gửi, Shift+Enter xuống dòng)" : "Claude chưa sẵn sàng: bấm Check";
}

async function refreshList() {
  try { C.list = await C.ctx.api("/api/agent/list"); } catch { return; }
  const L = C.list;
  const badge = $("#claudeBadge");
  badge.textContent = L.pending ? String(L.pending) : ""; badge.hidden = !L.pending;
  if (!$("#tab-claude").classList.contains("on")) return;
  const st = L.settings;
  $("#cxBudget").innerHTML = `fal hôm nay <b>${usd(L.spent_today)}</b> / ${usd(st.day_usd)} · ngưỡng mỗi lệnh ${usd(st.per_command_usd)}`;
  const jobs = L.sessions.flatMap((s) => (s.inflight || []).map((j) => ({ ...j, s })));
  const nowS = Date.now() / 1000;
  $("#cxJobs").hidden = !jobs.length;
  $("#cxJobs").innerHTML = `<div class="cx-group">Đang chạy</div>` + jobs.map((j) => `<div class="job" data-sid="${j.s.id}" title="${esc(j.label)}">
    <b>${esc(j.s.name)}</b> · ${esc((j.name || "").replace("mcp__asset-hub__", "hub:"))} <span class="muted">${Math.round(nowS - j.since)} s</span><br><code>${esc(j.label.slice(0, 70))}</code></div>`).join("");
  $$("#cxJobs .job").forEach((el) => (el.onclick = () => C.ctx.go("#claude/" + el.dataset.sid)));
  const groups = ["studio", "character", "job"].map((k) => {
    const ss = L.sessions.filter((s) => s.kind === k);
    if (!ss.length) return "";
    return `<div class="cx-group">${KIND[k]}</div>` + ss.map((s) => `<div class="cx-sess ${s.id === C.sid ? "on" : ""}" data-sid="${s.id}">
      <span class="dot st-${s.status}"></span><span class="nm">${esc(s.name)}</span>
      ${s.waiting ? `<span class="pill red">${s.waiting}</span>` : ""}${s.queue ? `<span class="pill">+${s.queue}</span>` : ""}
      <small>${STATUS[s.status] || s.status} · ${s.turns} lượt · ${fmt((s.tokens.input || 0) + (s.tokens.output || 0) + (s.tokens.cache_read || 0) + (s.tokens.cache_creation || 0))} tok${s.spent ? " · fal " + usd(s.spent) : ""}</small></div>`).join("");
  }).join("");
  $("#cxList").innerHTML = groups || `<p class="muted">Chưa có phiên. Bấm Studio, hoặc "💬 Phiên Claude" ở trang một nhân vật.</p>`;
  $$("#cxList .cx-sess").forEach((el) => (el.onclick = () => C.ctx.go("#claude/" + el.dataset.sid)));
  if (C.sid) header(L.sessions.find((s) => s.id === C.sid));
}

// ------------------------------------------------------------------ one session

export async function showClaude(sid) {
  await refreshList();
  if (C.sid !== sid) {
    C.sid = sid; C.seen = 0; C.nodes = {}; C.events = [];
    $("#cxTimeline").innerHTML = "";
    $("#cxLive").textContent = "";
  }
  $("#cxEmpty").hidden = !!sid;
  $("#cxMain").hidden = !sid;
  clearInterval(C.timer);
  if (!sid) return;
  await poll();
  C.timer = setInterval(poll, 800);
}

export function leaveClaude() { clearInterval(C.timer); C.timer = null; }

function header(s) {
  if (!s) return;
  const t = s.tokens || {};
  $("#cxHead").innerHTML = `<div><div class="cx-title">${KIND[s.kind]} · ${esc(s.name)} <span class="dot st-${s.status}"></span> <small>${STATUS[s.status] || s.status}${s.error ? " · " + esc(s.error) : ""}</small></div>
    <div class="muted small">${s.character ? `<a href="#char/${esc(s.character)}">out/${esc(s.character)}</a> · ` : ""}${s.turns} lượt · token vào ${fmt(t.input)} / ra ${fmt(t.output)} / cache đọc ${fmt(t.cache_read)} / cache ghi ${fmt(t.cache_creation)}
    · fal phiên ${usd(s.spent)}${s.api_usd ? ` · <span title="Ước tính nếu tính theo API; gói Claude không tính tiền theo số này">≈API ${usd(s.api_usd)}</span>` : ""}${rateText(s.rate)}</div></div>
    <div class="cx-actions"><label class="muted small">model <select id="cxModel">${MODELS.map(([v, l]) => `<option value="${v}" ${v === (s.model || "") ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    ${s.kind === "character" ? `<button id="cxFork" title="Tách một phiên việc từ ngữ cảnh của phiên này">Tách việc</button>` : ""}
    <button id="cxRename">Đổi tên</button><button id="cxStop" ${s.status === "stopped" ? "disabled" : ""}>Dừng</button><button class="danger" id="cxDel">Xoá</button></div>`;
  const api = C.ctx.api;
  $("#cxModel").onchange = (e) => api("/api/agent/rename", { id: s.id, name: "", model: e.target.value }).then(() => C.ctx.toast("Model mới dùng từ lần khởi động sau (Dừng rồi nhắn tiếp)"));
  $("#cxRename").onclick = async () => { const n = prompt("Tên phiên", s.name); if (n) { await api("/api/agent/rename", { id: s.id, name: n }); refreshList(); } };
  $("#cxStop").onclick = () => api("/api/agent/stop", { id: s.id }).then(refreshList);
  $("#cxDel").onclick = async () => { if (!confirm(`Xoá phiên "${s.name}" khỏi Hub? (lịch sử Claude vẫn còn trong ~/.claude)`)) return; await api("/api/agent/delete", { id: s.id }); C.ctx.go("#claude"); };
  if ($("#cxFork")) $("#cxFork").onclick = async () => {
    const task = prompt("Việc cho phiên mới (vd. Làm icon theo style chunky)"); if (!task) return;
    const r = await api("/api/agent/create", { kind: "job", parent: s.id, fork: true, name: task.slice(0, 40), text: task });
    C.ctx.go("#claude/" + r.id);
  };
}

function rateText(r) {   // the plan's usage limits as the last rate_limit_event reported them
  if (!r || !Object.keys(r).length) return "";
  const parts = [];
  if (r.status) parts.push(r.status === "allowed" ? "trong hạn mức" : esc(r.status));
  if (r.rateLimitType) parts.push(esc(r.rateLimitType));
  if (r.utilization != null) parts.push(`đã dùng ${Math.round(r.utilization * 100)} %`);
  if (r.resetsAt) parts.push("đặt lại " + new Date(r.resetsAt * (r.resetsAt < 1e12 ? 1000 : 1)).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }));
  return parts.length ? ` · <span title="${esc(JSON.stringify(r))}">hạn mức: ${parts.join(", ")}</span>` : "";
}

async function poll() {
  if (!C.sid || C.polling) return;   // one request at a time: overlapping polls would draw the same events twice
  C.polling = true;
  const sid = C.sid;
  let d;
  try { d = await C.ctx.api(`/api/agent/events?id=${sid}&since=${C.seen}`); } catch (e) { return; } finally { C.polling = false; }
  if (sid !== C.sid) return;
  const box = $("#cxTimeline");
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  for (const e of d.events) {
    if (e.seq <= C.seen) continue;
    C.seen = e.seq; C.events.push(e); draw(e, d.open_cards);
  }
  $("#cxLive").textContent = d.live || "";
  $("#cxLive").hidden = !d.live;
  $("#cxTyping").hidden = !["running", "starting"].includes(d.session.status) || !!d.live;
  if (d.events.length || d.live) { header(d.session); if (atBottom) box.scrollTop = box.scrollHeight; }
}

function redraw() {
  $("#cxTimeline").innerHTML = ""; C.nodes = {};
  C.events.forEach((e) => draw(e, []));
}

// ------------------------------------------------------------------ drawing events

function add(html, cls = "") {
  const el = document.createElement("div");
  el.className = "ev " + cls; el.innerHTML = html;
  $("#cxTimeline").appendChild(el);
  return el;
}

function toolLabel(e) {
  const i = e.input || {};
  if (e.name === "Bash") return `<code>${esc(i.command)}</code>`;
  if (["Read", "Edit", "Write", "NotebookEdit"].includes(e.name)) return `<code>${esc(i.file_path || i.notebook_path)}</code>`;
  if (e.name === "Skill") return `skill <b>${esc(i.skill || i.name)}</b> ${esc(i.args || "")}`;
  if (e.name === "Agent") return `${esc(i.description || "")} <small>(${esc(i.subagent_type || "agent")})</small>`;
  if (e.name === "Glob" || e.name === "Grep") return `<code>${esc(i.pattern)}</code>${i.path ? " trong " + esc(i.path) : ""}`;
  if (e.name?.startsWith("mcp__asset-hub__")) return esc(e.name.replace("mcp__asset-hub__", ""));
  return esc(JSON.stringify(i).slice(0, 160));
}

function draw(e, openCards) {
  if (C.raw) { add(`<pre>${esc(JSON.stringify(e, null, 1))}</pre>`, "raw"); return; }
  const sub = e.agent ? " sub" : "";
  switch (e.kind) {
    case "user":
      add(`<div class="who">${e.source === "delegate" ? "↪ chuyển từ phiên khác" : "Bạn"}${e.queued ? ` · <i>xếp hàng: ${esc(e.queued)}</i>` : ""}</div>${esc(e.text).replace(/\n/g, "<br>")}`, "user");
      break;
    case "text":
      add(`<div class="who">${e.agent ? "↳ agent con" : "Claude"}</div>${md(e.text)}`, "claude" + sub);
      break;
    case "thinking":
      add(`<details><summary>💭 suy nghĩ (${e.text.length} ký tự)</summary><pre>${esc(e.text)}</pre></details>`, "thinking" + sub);
      break;
    case "tool": {
      const el = add(`<details><summary><span class="tname">${esc(e.name.replace("mcp__asset-hub__", "hub:"))}</span> ${toolLabel(e)} <span class="tstate">…</span></summary>
        <pre class="tin">${esc(JSON.stringify(e.input, null, 1)).slice(0, 4000)}</pre><pre class="tout"></pre></details>`, "tool" + sub);
      C.nodes["t" + e.id] = el;
      break;
    }
    case "tool_result": {
      const el = C.nodes["t" + e.id];
      if (el) {
        $(".tout", el).textContent = e.text;
        $(".tstate", el).textContent = e.error ? "✗" : "✓";
        el.classList.toggle("err", !!e.error);
      } else add(`<pre>${esc(e.text.slice(0, 600))}</pre>`, "tool" + sub);
      break;
    }
    case "card": drawCard(e, openCards); break;
    case "card_answer": {
      const el = C.nodes["c" + e.card];
      if (el) settleCard(el, e.answer);
      break;
    }
    case "show": drawShow(e); break;
    case "charge": add(`💰 fal ${usd(e.usd)} · ${esc(e.what)} <small>(${esc(e.reason)})</small>`, "meta charge"); break;
    case "turn":
      add(`${e.ok ? "✔" : "✗ " + esc(e.subtype)} lượt xong · ${((e.ms || 0) / 1000).toFixed(1)} s · ${e.steps || 0} bước · token vào ${fmt(e.tokens.input)} ra ${fmt(e.tokens.output)} cache ${fmt(e.tokens.cache_read + e.tokens.cache_creation)}`, "meta turn");
      break;
    case "init":
      add(`⚙ Claude khởi động · ${esc(e.model)} · ${e.skills.length} skill (${esc(e.skills.slice(0, 6).join(", "))}…) · ${e.tools} tool · plugin ${esc(e.plugins.join(", "))}`, "meta");
      break;
    case "delegate": add(`↗ giao cho phiên <a href="#claude/${esc(e.to)}">${esc(e.name)}</a>: ${esc(e.task)}`, "meta"); break;
    case "stderr": add(`<code>${esc(e.text)}</code>`, "meta stderr"); break;
    default: add(esc(e.text || JSON.stringify(e)), "meta");
  }
}

function md(t) {   // just enough markdown for Claude's replies: code, bold, line breaks
  return esc(t).replace(/```([\s\S]*?)```/g, "<pre>$1</pre>").replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
}

// ------------------------------------------------------------------ cards

function drawCard(e, openCards) {
  const p = e.payload, k = e.card_kind;
  let body = "";
  if (k === "command") {
    body = `<div class="ct">💰 Lệnh trả phí cần duyệt</div><code>${esc(p.command)}</code>
      <div>Ước tính: <b>${p.usd == null ? "không ước được" : usd(p.usd)}</b>${p.quality && p.quality !== "low" ? ` · quality <b>${esc(p.quality)}</b>` : ""}${p.note ? " · " + esc(p.note) : ""}</div>
      ${p.prompt_file ? `<div class="small muted">Prompt <code>${esc(p.prompt_file)}</code> (sửa được; bản sửa được ghi lại trước khi vẽ)</div>
        <textarea class="pedit" rows="8">${esc(p.prompt)}</textarea>
        ${p.lint ? `<pre class="lint ${p.lint_error ? "bad" : ""}">${p.lint_error ? "prompt_lint: có ERROR\n" : "prompt_lint:\n"}${esc(p.lint)}</pre>` : ""}` : ""}
      <div class="row"><label class="small">duyệt tới $ <input type="number" step="0.01" min="0" value="${p.usd ?? ""}" class="amt" style="width:80px"></label>
      <button class="primary" data-a="allow">Duyệt</button><button data-a="deny">Từ chối</button></div>`;
  } else if (k === "charge") {
    body = `<div class="ct">💰 Khoản chi fal.ai cần duyệt</div><div>${esc(p.what)}</div>
      <div><b>${p.usd == null ? "giá chưa rõ" : usd(p.usd)}</b> · phiên đã tiêu ${usd(p.session_spent)} · hôm nay ${usd(p.day_spent)}</div>
      <div class="row"><button class="primary" data-a="allow">Duyệt</button><button data-a="deny">Từ chối</button></div>`;
  } else if (k === "permit") {
    body = `<div class="ct">🔐 Claude xin dùng ${esc(p.tool)}</div><pre>${esc(JSON.stringify(p.input, null, 1)).slice(0, 1500)}</pre>
      <div class="row"><button class="primary" data-a="allow">Cho phép</button><button data-a="deny">Không</button></div>`;
  } else if (k === "ask") {
    body = `<div class="ct">❓ Claude hỏi</div>` + (p.questions || []).map((q, qi) => `<div class="q" data-q="${qi}"><div><b>${esc(q.header || "")}</b> ${esc(q.question)}</div>
      <div class="opts">${(q.options || []).map((o) => `<label class="opt-chip"><input type="${q.multiSelect ? "checkbox" : "radio"}" name="q${e.card}_${qi}" value="${esc(o.label)}"><span><b>${esc(o.label)}</b>${o.description ? `<small>${esc(o.description)}</small>` : ""}</span></label>`).join("")}</div>
      <input class="other" placeholder="hoặc tự gõ câu trả lời"></div>`).join("") + `<div class="row"><button class="primary" data-a="answer">Trả lời</button></div>`;
  }
  const el = add(body, "card c-" + k);
  C.nodes["c" + e.card] = el;
  if (!openCards.includes(e.card)) { el.classList.add("done"); $$("button,input", el).forEach((b) => (b.disabled = true)); return; }
  $$("button[data-a]", el).forEach((b) => (b.onclick = async () => {
    let answer;
    if (b.dataset.a === "answer") {
      const answers = {};
      (p.questions || []).forEach((q, qi) => {
        const box = $(`.q[data-q="${qi}"]`, el);
        const picked = $$("input:checked", box).map((i) => i.value);
        const other = $(".other", box).value.trim();
        answers[q.question] = other || picked.join(", ");
      });
      answer = { answers };
    } else if (b.dataset.a === "allow") {
      const amt = $(".amt", el), ped = $(".pedit", el);
      answer = { allow: true, ...(amt && amt.value ? { usd: Number(amt.value) } : {}), ...(ped ? { prompt: ped.value } : {}) };
    } else answer = { allow: false, reason: "Người dùng từ chối trên Asset Hub" };
    try { await C.ctx.api("/api/agent/answer", { card: e.card, answer }); } catch (err) { C.ctx.toast(err.message, true); }
  }));
}

function settleCard(el, answer) {
  el.classList.add("done");
  $$("button,input", el).forEach((b) => (b.disabled = true));
  const txt = answer.answers ? "Đã trả lời: " + Object.values(answer.answers).join(" · ") : answer.allow ? "✔ Đã duyệt" : "✗ Từ chối" + (answer.reason ? ": " + answer.reason : "");
  el.insertAdjacentHTML("beforeend", `<div class="settled">${esc(txt)}</div>`);
}

// ------------------------------------------------------------------ result cards: original, game size (60 px), silhouette

function drawShow(e) {
  const paths = (e.media || []).map((m) => m.path);
  const isCandidate = e.score != null || e.slot;
  const el = add(`<div class="ct">🖼 ${esc(e.title)}${e.score != null ? ` <span class="score">${esc(e.score)}/10</span>` : ""}${e.slot ? ` <span class="pill">${esc(e.slot)}</span>` : ""}</div>
    ${e.note ? `<div class="muted">${esc(e.note)}</div>` : ""}<div class="shows"></div>
    <div class="row small"><label><input type="checkbox" class="t60"> cỡ game 60 px</label><label><input type="checkbox" class="tsil"> hình bóng (tô đen)</label></div>
    ${isCandidate && e.checklist?.length ? `<details class="chk" open><summary>Kiểm tra theo style ${esc(e.style)} §8 (tick mục đạt)</summary>${e.checklist.map((c, i) => `<label><input type="checkbox" data-i="${i}"> ${esc(c)}</label>`).join("")}</details>` : ""}
    ${isCandidate ? `<textarea class="rnote" rows="2" placeholder="ghi chú khi Làm lại (vd. vũ khí nhỏ lại, mặt bớt chi tiết)"></textarea>
    <div class="row"><button class="primary" data-r="keep">✅ Chốt</button><button data-r="redo">↻ Làm lại</button><button data-r="drop">✗ Bỏ</button></div>` : ""}`, "card c-show");
  $$("button[data-r]", el).forEach((b) => (b.onclick = async () => {
    const ok = $$(".chk input:checked", el).map((i) => e.checklist[+i.dataset.i]);
    const miss = (e.checklist || []).filter((c) => !ok.includes(c));
    const note = $(".rnote", el).value.trim();
    const target = paths.join(", ");
    const text = b.dataset.r === "keep"
      ? `[Hub] Chốt ${target}${e.slot ? ` (slot ${e.slot})` : ""}.${ok.length ? ` Đạt: ${ok.length}/${e.checklist.length} mục checklist.` : ""}${note ? " Ghi chú: " + note : ""}`
      : b.dataset.r === "redo"
        ? `[Hub] Làm lại ${target}: ${note || "(không ghi chú)"}${miss.length ? `\nChưa đạt (style ${e.style} §8):\n- ${miss.join("\n- ")}` : ""}`
        : `[Hub] Bỏ ${target}${note ? ": " + note : ""}`;
    $$("button[data-r]", el).forEach((x) => (x.disabled = true));
    try { await C.ctx.api("/api/agent/send", { id: C.sid, text }); el.classList.add("done"); poll(); }
    catch (err) { C.ctx.toast(err.message, true); $$("button[data-r]", el).forEach((x) => (x.disabled = false)); }
  }));
  const box = $(".shows", el);
  (e.media || []).forEach((m) => {
    const fig = document.createElement("figure");
    if (m.type === "video") fig.innerHTML = `<video src="${file(m.path)}" controls loop muted></video>`;
    else if (m.type === "dir") fig.innerHTML = m.gif ? `<img src="${file(m.gif)}">` : m.frames[0] ? `<img src="${file(m.frames[Math.floor(m.frames.length / 2)])}">` : "";
    else fig.innerHTML = `<img src="${file(m.path)}">`;
    fig.insertAdjacentHTML("beforeend", `<figcaption>${esc(m.path)}</figcaption>`);
    box.appendChild(fig);
  });
  const apply = () => $$("img", box).forEach((img) => transform(img, $(".t60", el).checked, $(".tsil", el).checked));
  $(".t60", el).onchange = apply; $(".tsil", el).onchange = apply;
}

function transform(img, small, sil) {
  const src = img.dataset.src || img.src;
  img.dataset.src = src;
  if (!small && !sil) { img.src = src; img.style.height = ""; return; }
  const im = new Image();
  im.onload = () => {
    // key out the magenta background, crop to the body, then shrink and / or fill black
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let i = 0; i < a.length; i += 4) {
      const mag = a[i] > 200 && a[i + 2] > 200 && a[i + 1] < 90;
      if (mag) a[i + 3] = 0;
      if (a[i + 3] > 40) { const p = i / 4, x = p % c.width, y = (p / c.width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (sil && a[i + 3] > 40) { a[i] = a[i + 1] = a[i + 2] = 15; a[i + 3] = 255; }
    }
    g.putImageData(d, 0, 0);
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const out = document.createElement("canvas");
    const H = small ? 60 : h, W = Math.round(w * H / h);
    out.width = W; out.height = H;
    const o = out.getContext("2d"); o.imageSmoothingQuality = "high"; o.drawImage(c, x0, y0, w, h, 0, 0, W, H);
    img.src = out.toDataURL(); img.style.height = small ? "60px" : "";
  };
  im.src = src;
}

// ------------------------------------------------------------------ composer

function insertPath(path) {
  const t = $("#cxInput");
  t.value = (t.value ? t.value.replace(/\s*$/, "\n") : "") + `[đính kèm: ${path}] `;
  t.focus();
}

async function attach(files) {
  for (const f of files) {
    const data = await new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(f); });
    try { const r = await C.ctx.api("/api/agent/upload", { name: f.name, data }); insertPath(r.path); }
    catch (e) { C.ctx.toast(e.message, true); }
  }
}

async function send() {
  const t = $("#cxInput"); const text = t.value.trim();
  if (!text || !C.sid) return;
  t.value = "";
  try { await C.ctx.api("/api/agent/send", { id: C.sid, text }); poll(); }
  catch (e) { C.ctx.toast(e.message, true); t.value = text; }
}

export async function sendToCharacter(character, text, { job = false, name = "" } = {}) {
  const api = C.ctx.api;
  let r = await api("/api/agent/create", { kind: "character", character });
  if (job) r = await api("/api/agent/create", { kind: "job", parent: r.id, fork: true, name: name || text.slice(0, 40), character });
  await api("/api/agent/send", { id: r.id, text });
  C.ctx.go("#claude/" + r.id);
}

export async function openCharacterSession(character) {
  const r = await C.ctx.api("/api/agent/create", { kind: "character", character });
  C.ctx.go("#claude/" + r.id);
}

// ------------------------------------------------------------------ settings, new character

function openSettings() {
  const st = C.list?.settings || {};
  const dlg = $("#cxDlg");
  $("#cxDlgBody").innerHTML = `<h3>Cài đặt Claude trong Hub</h3>
    <label class="opt">Ngưỡng mỗi lệnh (USD, dưới mức này tự chạy) <input type="number" step="0.01" min="0" id="sPer" value="${st.per_command_usd}"></label>
    <label class="opt">Ngân sách mỗi phiên (USD) <input type="number" step="0.1" min="0" id="sSes" value="${st.session_usd}"></label>
    <label class="opt">Ngân sách mỗi ngày (USD, mọi phiên) <input type="number" step="0.1" min="0" id="sDay" value="${st.day_usd}"></label>
    <label class="opt">Tự tắt phiên rảnh sau (phút) <input type="number" min="1" id="sIdle" value="${st.idle_minutes}"></label>
    <label class="opt-inline"><input type="checkbox" id="sReview" ${st.review_prompt ? "checked" : ""}> Luôn xem và sửa prompt trước khi vẽ (kể cả khi giá dưới ngưỡng)</label>
    <label class="opt">Model mặc định <select id="sModel">${MODELS.map(([v, l]) => `<option value="${v}" ${v === st.model ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="opt">Effort <select id="sEffort">${["", "low", "medium", "high", "xhigh", "max"].map((v) => `<option value="${v}" ${v === st.effort ? "selected" : ""}>${v || "mặc định"}</option>`).join("")}</select></label>
    <p class="muted small">Quality medium / high luôn hỏi. Chi phí fal.ai được giữ lại ngay trong gen_image.py, fal_video.py và text2motion.py (scripts/hub/charge.py), kể cả khi Claude chạy chúng trong vòng lặp.</p>
    <div class="row-end"><button class="ghost" data-close>Huỷ</button><button class="primary" id="sSave">Lưu</button></div>`;
  $$("[data-close]", dlg).forEach((b) => (b.onclick = () => dlg.close()));
  $("#sSave").onclick = async () => {
    await C.ctx.api("/api/agent/settings", { values: { per_command_usd: $("#sPer").value, session_usd: $("#sSes").value, day_usd: $("#sDay").value,
      idle_minutes: $("#sIdle").value, model: $("#sModel").value, effort: $("#sEffort").value, review_prompt: $("#sReview").checked } });
    dlg.close(); refreshList(); C.ctx.toast("Đã lưu cài đặt");
  };
  dlg.showModal();
}

// Guided "new character" screen for people who do not know the pipeline: plain words, big choices, live summary.
// It ends in the same job as before: a session running `/fal-image <idea> <flags>`.
const W_ROLE = [["", "Chưa biết", "Để Claude hỏi lại bạn"], ["--hero", "Anh hùng", "Nhân vật của bạn, đặt lên bản đồ"], ["--ally", "Đồng minh", "Giúp bạn, không do bạn điều khiển"],
  ["--enemy", "Kẻ địch", "Đi bộ trên đường tới căn cứ"], ["--enemy-flying", "Kẻ địch bay", "Bay trên không"], ["--boss", "Trùm", "Kẻ địch lớn, mạnh, hiếm"]];
const W_FIGHT = [["", "Để Claude chọn"], ["melee", "Cận chiến"], ["ranged", "Tầm xa"], ["flying", "Bay"], ["summoned", "Triệu hồi"]];
const W_SIZE = [["", "Để Claude chọn"], ["XS", "Rất nhỏ"], ["S", "Nhỏ"], ["M", "Vừa"], ["L", "Lớn"], ["XL", "Rất lớn"], ["XXL", "Khổng lồ"]];
const W_MODE = [["--creative", "Claude đề xuất 3 ý tưởng cho bạn chọn", "Không tốn tiền ở bước này. Bạn bấm chọn một, rồi Claude mới vẽ ảnh gốc (khoảng 0,017 USD).", "Nên chọn"],
  ["", "Vẽ ngay theo mô tả của tôi", "Claude vẽ ảnh gốc luôn (khoảng 0,017 USD). Nhanh hơn, ít lựa chọn hơn.", ""],
  ["--manual", "Tôi tự vẽ bằng ChatGPT", "Claude chỉ viết sẵn lời nhắc để bạn dán vào ChatGPT. 0 USD, nhưng bạn phải tự mang ảnh về.", ""]];

function openWizard() {
  const dlg = $("#cxDlg"); dlg.classList.add("wiz"); dlg.addEventListener("close", () => dlg.classList.remove("wiz"), { once: true });
  const st = { role: "", fight: "", size: "", mode: "--creative", style: "" };
  const group = (id, items, key, withDesc) => `<div class="wz-cards" id="${id}">${items.map(([v, t, d, tag]) => `<button type="button" class="wz-card${st[key] === v ? " on" : ""}" data-v="${esc(v)}"><b>${esc(t)}</b>${tag ? `<span class="wz-tag">${esc(tag)}</span>` : ""}${d ? `<small>${esc(d)}</small>` : ""}</button>`).join("")}</div>`;
  $("#cxDlgBody").innerHTML = `<div class="wz-head"><h3>Tạo nhân vật mới</h3><button class="ghost" data-close aria-label="Đóng">✕</button></div>
    <ol class="wz-steps"><li class="on">1 Ý tưởng</li><li>2 Loại nhân vật</li><li>3 Cách làm</li></ol>
    <section class="wz-sec"><h4>1. Bạn hình dung nhân vật thế nào?</h4>
      <textarea id="wIdea" rows="3" placeholder="Ví dụ: nữ cung thủ điều khiển gió, áo xanh ngọc"></textarea>
      <div class="wz-sugrow"><button class="ghost" id="wSug">✨ Gợi ý ý tưởng</button><span class="muted small" id="wSugNote">Chưa biết viết gì? Gõ vài chữ rồi bấm gợi ý. Mô hình rẻ nghĩ giúp (~0,0005 USD).</span></div>
      <div id="wIdeas" class="wz-ideas"></div></section>
    <section class="wz-sec"><h4>2. Nhân vật này làm gì trong game?</h4>${group("wRole", W_ROLE, "role")}
      <details class="wz-more"><summary>Tùy chọn thêm (không bắt buộc)</summary>
        <div class="wz-sub">Cách chiến đấu</div>${group("wFight", W_FIGHT.map(([v, t]) => [v, t]), "fight")}
        <div class="wz-sub">Kích cỡ</div>${group("wSize", W_SIZE.map(([v, t]) => [v, t]), "size")}
        <div class="wz-sub">Cảm giác hình vẽ</div>${group("wStyle", [["", "Chắc nịch, dễ đọc (mặc định)"], ["style heroic", "Hùng tráng, nét sạch"]], "style")}
        <label class="opt">Ảnh tham khảo (đường dẫn trong dự án, có thể bỏ trống)<input id="wRef" placeholder="ref/..."></label></details></section>
    <section class="wz-sec"><h4>3. Bạn muốn làm thế nào?</h4>${group("wMode", W_MODE, "mode")}</section>
    <section class="wz-sum"><div id="wSum"></div>
      <ol class="wz-path small"><li><b>Ý tưởng</b> <span class="muted">Claude hỏi vài câu trên thẻ, bạn bấm chọn</span></li><li><b>Ảnh gốc</b> <span class="muted">Claude vẽ, bạn xem và duyệt, hoặc bảo sửa</span></li><li><b>Các bước sau</b> <span class="muted">ảnh khi đứng, ảnh khi dùng skill, biểu tượng... theo bảng việc của nhân vật</span></li></ol>
      <p class="muted small">Mọi lần vẽ tốn tiền đều hiện thẻ xin phép hoặc nằm dưới ngưỡng bạn đặt ở ⚙. Bạn xem được từng bước Claude làm ngay sau khi bấm bắt đầu.</p></section>
    <div class="row-end"><button class="ghost" data-close>Huỷ</button><button class="primary" id="wGo" disabled>Bắt đầu</button></div>`;
  $$("[data-close]", dlg).forEach((b) => (b.onclick = () => dlg.close()));
  const names = (items, v) => (items.find((x) => x[0] === v) || [])[1];
  const sum = () => {
    const idea = $("#wIdea").value.trim(), ok = idea.length >= 4;
    $("#wGo").disabled = !ok;
    const mode = W_MODE.find((m) => m[0] === st.mode);
    $("#wSum").innerHTML = ok ? `<b>Bạn sẽ tạo:</b> ${esc(idea.slice(0, 120))}<br><span class="muted small">${[names(W_ROLE, st.role) && st.role ? names(W_ROLE, st.role) : "loại nhân vật: Claude sẽ hỏi", st.fight && names(W_FIGHT, st.fight), st.size && "cỡ " + names(W_SIZE, st.size).toLowerCase(), mode[1]].filter(Boolean).map(esc).join(" · ")}</span>` : `<span class="muted">Hãy mô tả nhân vật ở mục 1 (ít nhất vài chữ) để bắt đầu.</span>`;
  };
  const wire = (id, key) => $$(`#${id} .wz-card`, dlg).forEach((b) => (b.onclick = () => { st[key] = b.dataset.v; $$(`#${id} .wz-card`, dlg).forEach((x) => x.classList.toggle("on", x === b)); sum(); }));
  [["wRole", "role"], ["wFight", "fight"], ["wSize", "size"], ["wMode", "mode"], ["wStyle", "style"]].forEach(([i, k]) => wire(i, k));
  $("#wIdea").oninput = sum;
  $("#wSug").onclick = async () => {
    const b = $("#wSug"), note = $("#wSugNote"); b.disabled = true; b.textContent = "Đang nghĩ…";
    try {
      const r = await C.ctx.api("/api/llm/ideas", { seed: $("#wIdea").value.trim(), kind: st.role ? names(W_ROLE, st.role) : "" });
      $("#wIdeas").innerHTML = r.ideas.map((x, i) => `<button type="button" class="wz-idea" data-i="${i}"><b>${esc(x.title)}</b><small>${esc(x.text)}</small></button>`).join("");
      $$("#wIdeas .wz-idea", dlg).forEach((el) => (el.onclick = () => { const x = r.ideas[+el.dataset.i]; $("#wIdea").value = `${x.title}: ${x.text}`; $$("#wIdeas .wz-idea", dlg).forEach((y) => y.classList.toggle("on", y === el)); sum(); }));
      note.textContent = `Bấm một ý để dùng, rồi sửa tùy ý. Chi phí ~${(r.cost_usd || 0.0005).toFixed(4)} USD. Bấm lại để có ý khác.`;
    } catch (e) { note.textContent = String(e.message || e); }
    b.disabled = false; b.textContent = "✨ Gợi ý ý tưởng";
  };
  $("#wGo").onclick = async () => {
    const idea = $("#wIdea").value.trim(); if (idea.length < 4) return C.ctx.toast("Hãy mô tả nhân vật", true);
    const ref = $("#wRef").value.trim();
    const flags = [st.role, st.size && "--tier " + st.size, st.fight && "--role " + st.fight, st.mode].filter(Boolean).join(" ");
    const text = `/fal-image ${idea} ${flags}${st.style ? " " + st.style : ""}${ref ? ` (ảnh tham khảo: ${ref}, chỉ lấy ý, không chép thiết kế)` : ""}`.trim();
    $("#wGo").disabled = true; $("#wGo").textContent = "Đang mở phiên…";
    try { const r = await C.ctx.api("/api/agent/create", { kind: "job", name: "Mới: " + idea.slice(0, 30), text }); dlg.close(); C.ctx.go("#claude/" + r.id); }
    catch (e) { C.ctx.toast(String(e.message || e), true); $("#wGo").disabled = false; $("#wGo").textContent = "Bắt đầu"; }
  };
  sum(); dlg.showModal();
}

// Guided "edit an existing character" screen: pick the character, pick the picture, say what to change (with suggestions
// from looking at that picture), start. Ends in a job session that redraws ONE still with the old one as reference.
const E_PARTS = [["Mặt / đầu", "Mặt, mắt, tóc, mũ gọn và rõ hơn"], ["Vũ khí", "Vũ khí to, rõ, đúng tay cầm"], ["Trang phục", "Áo, giáp, họa tiết đơn giản"], ["Màu sắc", "Màu hợp bảng màu, rõ khối"], ["Dáng / tư thế", "Tay chân cân đối, động tác rõ"], ["Khác", ""]];

async function openEditWizard() {
  const dlg = $("#cxDlg"); dlg.classList.add("wiz"); dlg.addEventListener("close", () => dlg.classList.remove("wiz"), { once: true });
  const st = { ch: null, slot: null, parts: new Set(), data: null };
  $("#cxDlgBody").innerHTML = `<div class="wz-head"><h3>Chỉnh nhân vật hiện có</h3><button class="ghost" data-close aria-label="Đóng">✕</button></div>
    <ol class="wz-steps"><li class="on">1 Nhân vật</li><li>2 Ảnh nào</li><li>3 Đổi gì</li></ol>
    <section class="wz-sec"><h4>1. Chọn nhân vật</h4><div id="eChars" class="wz-chars muted small">Đang tải…</div></section>
    <section class="wz-sec" id="eSlotSec" hidden><h4>2. Chọn ảnh cần sửa</h4><div id="eSlots" class="wz-chars"></div></section>
    <section class="wz-sec" id="eNoteSec" hidden><h4>3. Bạn muốn đổi gì?</h4>
      <div class="wz-stage"><img id="eImg" alt=""><div class="wz-stagecol">
        <div class="wz-cards" id="eParts">${E_PARTS.map(([t]) => `<button type="button" class="wz-card" data-v="${esc(t)}"><b>${esc(t)}</b></button>`).join("")}</div>
        <textarea id="eNote" rows="3" placeholder="Ví dụ: cung dày hơn, găng tay rõ hơn, mặt dữ hơn"></textarea>
        <div class="wz-sugrow"><button class="ghost" id="eSug">✨ Gợi ý theo ảnh này</button><span class="muted small" id="eSugNote">Mô hình rẻ nhìn ảnh rồi gợi ý chỗ nên sửa (~0,0004 USD).</span></div>
        <div id="eIdeas" class="wz-ideas"></div></div></div></section>
    <section class="wz-sum" id="eSum" hidden><div id="eSumT"></div><p class="muted small">Claude vẽ lại đúng MỘT ảnh này (khoảng 0,017 USD), lấy ảnh hiện tại làm tham chiếu, giữ nguyên phần bạn không nhắc tới. Bạn xem và duyệt, hoặc bảo sửa tiếp. Bản cũ chỉ bị xóa khi bạn chốt bản mới.</p></section>
    <div class="row-end"><button class="ghost" data-close>Huỷ</button><button class="primary" id="eGo" disabled>Bắt đầu</button></div>`;
  $$("[data-close]", dlg).forEach((b) => (b.onclick = () => dlg.close()));
  dlg.showModal();
  const sum = () => {
    const note = [...st.parts].map((p) => E_PARTS.find((x) => x[0] === p)?.[0]).join(", ");
    const txt = $("#eNote").value.trim();
    $("#eGo").disabled = !(st.slot && (txt.length >= 4));
    $("#eSum").hidden = !st.slot; $("#eSumT").innerHTML = st.slot ? `<b>${esc(st.ch.id)}</b> · ${esc(st.slot.label)}${note ? " · " + esc(note) : ""}<br><span class="muted small">${txt ? esc(txt) : "Hãy ghi rõ cần đổi gì ở mục 3."}</span>` : "";
  };
  let list;
  try { list = (await C.ctx.api("/api/characters")).characters; } catch (e) { $("#eChars").textContent = String(e.message || e); return; }
  $("#eChars").classList.remove("muted", "small");
  $("#eChars").innerHTML = list.map((c, i) => `<button type="button" class="wz-char" data-i="${i}"><img src="${file(c.thumb || "")}" alt=""><b>${esc(c.id)}</b><small>${esc(c.cls)}${c.tier ? " · " + esc(c.tier) : ""}</small></button>`).join("") || "Chưa có nhân vật nào. Hãy tạo nhân vật mới trước.";
  $$("#eChars .wz-char", dlg).forEach((b) => (b.onclick = async () => {
    $$("#eChars .wz-char", dlg).forEach((x) => x.classList.toggle("on", x === b));
    st.ch = list[+b.dataset.i]; st.slot = null; $("#eNoteSec").hidden = true; $("#eIdeas").innerHTML = ""; sum();
    st.data = await C.ctx.api("/api/character?path=" + encodeURIComponent(st.ch.path.replace(/^out\//, "")));
    const withImg = st.data.slots.filter((s) => s.media.some((m) => m.type === "image"));
    $("#eSlotSec").hidden = false;
    $("#eSlots").innerHTML = withImg.map((s, i) => { const m = s.media.find((x) => x.type === "image"); return `<button type="button" class="wz-char" data-i="${i}"><img src="${file(m.thumb, m.mtime)}" alt=""><b>${esc(s.label)}</b><small>${esc(m.label)}</small></button>`; }).join("") || `<span class="muted">Nhân vật này chưa có ảnh nào để sửa.</span>`;
    $$("#eSlots .wz-char", dlg).forEach((sb) => (sb.onclick = () => {
      $$("#eSlots .wz-char", dlg).forEach((x) => x.classList.toggle("on", x === sb));
      st.slot = withImg[+sb.dataset.i]; st.img = st.slot.media.find((x) => x.type === "image");
      $("#eImg").src = file(st.img.src, st.img.mtime); $("#eNoteSec").hidden = false; $("#eIdeas").innerHTML = ""; sum();
    }));
  }));
  $$("#eParts .wz-card", dlg).forEach((b) => (b.onclick = () => {
    const v = b.dataset.v, hint = E_PARTS.find((x) => x[0] === v)[1];
    if (st.parts.has(v)) st.parts.delete(v); else { st.parts.add(v); if (hint) { const n = $("#eNote"); n.value = (n.value.trim() ? n.value.trim().replace(/[.;]\s*$/, "") + "; " : "") + hint; } }
    b.classList.toggle("on", st.parts.has(v)); sum();
  }));
  $("#eNote").oninput = sum;
  $("#eSug").onclick = async () => {
    if (!st.img) return; const b = $("#eSug"), note = $("#eSugNote"); b.disabled = true; b.textContent = "Đang nhìn ảnh…";
    try {
      const r = await C.ctx.api("/api/llm/suggest", { image: st.img.src, hero: st.ch.id, pose: st.slot.label, note: $("#eNote").value.trim() });
      $("#eIdeas").innerHTML = r.ideas.map((t, i) => `<button type="button" class="wz-idea" data-i="${i}"><small style="color:var(--text)">${esc(t)}</small></button>`).join("");
      $$("#eIdeas .wz-idea", dlg).forEach((el) => (el.onclick = () => { const n = $("#eNote"), t = r.ideas[+el.dataset.i].replace(/[.。]\s*$/, ""); n.value = (n.value.trim() ? n.value.trim().replace(/[.;]\s*$/, "") + "; " : "") + t; el.classList.add("on"); sum(); }));
      note.textContent = `Bấm ý nào thì ý đó được thêm vào ô. Chi phí ~${(r.cost_usd || 0.0004).toFixed(4)} USD.`;
    } catch (e) { note.textContent = String(e.message || e); }
    b.disabled = false; b.textContent = "✨ Gợi ý theo ảnh này";
  };
  $("#eGo").onclick = async () => {
    const note = $("#eNote").value.trim(); if (!st.slot || note.length < 4) return;
    const text = `Chỉnh ${st.ch.id} (${st.ch.path}), ảnh "${st.slot.label}" (${st.img.src}). Yêu cầu của người dùng: ${note}. `
      + `Chỉ vẽ lại ĐÚNG MỘT ảnh này (low, khoảng 0,017 USD), dùng ảnh hiện tại và master làm --ref, giữ nguyên mọi thứ không được nhắc tới. `
      + `Theo fal-image: viết ghi chú thiết kế ngắn, chạy prompt_lint, vẽ ra bản _vNN mới, xem lại và báo người dùng so sánh bản cũ với bản mới. Đừng xóa bản cũ cho tới khi người dùng chốt.`;
    $("#eGo").disabled = true; $("#eGo").textContent = "Đang mở phiên…";
    try { const r = await C.ctx.api("/api/agent/create", { kind: "job", name: `Sửa: ${st.ch.id} · ${st.slot.label}`.slice(0, 48), text }); dlg.close(); C.ctx.go("#claude/" + r.id); }
    catch (e) { C.ctx.toast(String(e.message || e), true); $("#eGo").disabled = false; $("#eGo").textContent = "Bắt đầu"; }
  };
}
