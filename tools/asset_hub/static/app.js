// Asset Hub front end: characters (cards, matrix, review queue, slots), lib-fx effects, trash. Data from server.py,
// files via /file/<repo path>. The frame editor, the VFX composer and the "make this slot" request live in editors.js.
import { FrameEditor, FxComposer, makeRequest } from "./editors.js";
import { initClaude, showClaude, leaveClaude, sendToCharacter, openCharacterSession } from "./claude.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const file = (rel, v) => "/file/" + rel.split("/").map(encodeURIComponent).join("/") + (v ? `?v=${Math.round(v)}` : "");

const STATE_LABEL = { done: "Xong", wait: "Chờ duyệt", todo: "Chưa làm", later: "Để sau", found: "Có file, chưa ghi manifest" };
const STATE_RANK = { done: 5, found: 4, wait: 3, todo: 2, later: 1 };
const GROUP_LABEL = { still: "Ảnh tĩnh", anim: "Animation", fx: "VFX của nhân vật", other: "Khác" };
const CLASS_LABEL = { heroes: "Heroes", enemies: "Enemies", bosses: "Bosses", allies: "Allies" };
const FX_PAGE = 24;
const HOW = [
  [/fal-image|fal/i, "Làm bằng /fal-image (ảnh tĩnh)"],
  [/video-sprite|video/i, "Làm bằng /video-sprite (clip → khung)"],
  [/puppet/i, "Làm bằng Puppet Kit (rig, 0 USD)"],
  [/lib-fx|fx-layers|vector/i, "Lấy từ lib-fx hoặc fx_layers.py (0 USD)"],
  [/export/i, "Xuất gói: frames/ + export_manifest.json"],
];

const app = {
  tab: "chars", chars: [], columns: [], cls: "all", view: localGet("hub.view", "cards"), search: "",
  char: null, hideLater: localGet("hub.hideLater", "0") === "1",
  fx: [], fxFamily: localGet("hub.fxFamily", ""), fxStatus: "all", fxQa: "all", fxSearch: "", fxLimit: FX_PAGE,
  version: null,
};

function localGet(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }
function localSet(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }

async function api(path, body) {
  const opt = body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json", "X-Asset-Hub": "1" }, body: JSON.stringify(body) };
  const r = await fetch(path, opt);
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(data.error || r.statusText);
  return data;
}

function toast(msg, err = false, action = null) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? ` <button class="ghost" id="toastAct">${esc(action.label)}</button>` : ""}`;
  t.className = "toast" + (err ? " err" : ""); t.hidden = false;
  if (action) $("#toastAct").onclick = () => { t.hidden = true; action.run(); };
  clearTimeout(toast.timer); toast.timer = setTimeout(() => (t.hidden = true), err ? 6000 : action ? 8000 : 2800);
}

// ------------------------------------------------------------------ routing

function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }

async function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || "chars";
  const [head, query] = h.split("?");
  const [tab, ...rest] = head.split("/");
  $$(".tab").forEach((t) => t.classList.remove("on"));
  $$("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === (tab === "char" ? "chars" : tab)));
  try {
    if (tab !== "claude") leaveClaude();
    if (tab === "tuner") { $("#tab-tuner").classList.add("on"); showTuner(query); }
    else if (tab === "claude") { $("#tab-claude").classList.add("on"); app.tab = "claude"; await showClaude(rest.join("/") || null); }
    else if (tab === "char") { $("#tab-char").classList.add("on"); await loadChar(rest.join("/")); }
    else if (tab === "fx") { $("#tab-fx").classList.add("on"); if (!app.fx.length) await loadFx(); else renderFx(); }
    else if (tab === "trash") { $("#tab-trash").classList.add("on"); await loadTrash(); }
    else { $("#tab-chars").classList.add("on"); await loadChars(); }
  } catch (e) { toast(e.message, true); }
  app.tab = tab;
}

// ------------------------------------------------------------------ characters

async function loadChars() {
  const d = await api("/api/characters");
  app.chars = d.characters; app.columns = d.columns;
  renderClassChips(); renderChars();
}

function renderClassChips() {
  const counts = {};
  app.chars.forEach((c) => (counts[c.folder] = (counts[c.folder] || 0) + 1));
  const items = [["all", `Tất cả (${app.chars.length})`], ...Object.keys(CLASS_LABEL).filter((k) => counts[k]).map((k) => [k, `${CLASS_LABEL[k]} (${counts[k]})`])];
  $("#classChips").innerHTML = items.map(([k, l]) => `<button class="chip ${app.cls === k ? "on" : ""}" data-cls="${k}">${l}</button>`).join("");
}

function filteredChars() {
  const q = app.search.toLowerCase();
  return app.chars
    .filter((c) => (app.cls === "all" || c.folder === app.cls) && (!q || c.id.includes(q) || (c.skills || []).join(" ").includes(q)))
    .sort((a, b) => (b.pinned - a.pinned) || (b.mtime - a.mtime));
}

function progressBar(counts) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  return `<div class="progress" title="${Object.entries(counts).map(([k, v]) => `${STATE_LABEL[k]}: ${v}`).join(" · ")}">` +
    ["done", "found", "wait", "todo", "later"].map((k) => counts[k] ? `<span class="p-${k}" style="width:${(100 * counts[k] / total).toFixed(1)}%"></span>` : "").join("") + "</div>";
}

function legend(counts) {
  return `<div class="legend">${["done", "found", "wait", "todo", "later"].filter((k) => counts[k]).map((k) => `<span><i class="p-${k}"></i>${STATE_LABEL[k]} ${counts[k]}</span>`).join("")}</div>`;
}

function thumbHtml(rel, v, cls = "") {
  if (!rel) return `<div class="thumb bg-checker empty ${cls}">chưa có ảnh</div>`;
  return `<div class="thumb bg-checker ${cls}"><img loading="lazy" decoding="async" src="${file(rel, v)}" alt=""></div>`;
}

function renderChars() {
  const list = filteredChars();
  $$("#viewSeg button").forEach((b) => b.classList.toggle("on", b.dataset.view === app.view));
  $("#charCards").hidden = app.view !== "cards";
  $("#charMatrix").hidden = app.view !== "matrix";
  $("#charQueue").hidden = app.view !== "queue";
  const waiting = app.chars.reduce((n, c) => n + c.counts.wait, 0);
  $("#queueCount").textContent = waiting ? `(${waiting})` : "";
  if (app.view === "queue") return renderQueue();
  if (app.view === "cards") {
    $("#charCards").innerHTML = list.map((c) => {
      const k = c.counts, done = k.done + k.found;
      const sub = [c.cls, c.roles.join("/"), c.tier && `tier ${c.tier}`].filter(Boolean).join(" · ");
      const next = !c.has_brief ? "chưa có brief.md" : c.next.length ? "Tiếp: " + c.next.join(", ") : "đủ hết";
      return `<div class="card" data-path="${esc(c.folder + "/" + c.id)}">
        <button class="pin ${c.pinned ? "on" : ""}" data-pin="${esc(c.folder + "/" + c.id)}" title="Ghim">${c.pinned ? "★" : "☆"}</button>
        ${thumbHtml(c.thumb, c.mtime)}
        <div class="body"><div class="name">${esc(c.id)}</div><div class="meta">${esc(sub)} · ${done}/${c.total} xong${k.wait ? ` · ${k.wait} chờ duyệt` : ""}</div>
        ${progressBar(k)}<div class="next" title="${esc(next)}">${esc(next)}</div></div></div>`;
    }).join("") || `<p class="muted">Không có nhân vật nào.</p>`;
  } else {
    renderMatrix(list);
  }
}

function bestState(m, keys) {
  const s = keys.map((k) => m[k]).filter(Boolean);
  return s.length ? s.sort((a, b) => STATE_RANK[b] - STATE_RANK[a])[0] : null;
}

function renderMatrix(list) {
  const cell = (st, txt) => st ? `<td class="c-${st}" title="${STATE_LABEL[st]}">${txt ?? (st === "done" ? "✓" : st === "wait" ? "⏳" : st === "found" ? "●" : st === "later" ? "⏭" : "")}</td>` : `<td class="c-na" title="không cần với class / role này">–</td>`;
  const rows = list.map((c) => {
    const m = c.matrix;
    const tds = app.columns.map((col) => {
      if (col.key === "move") return cell(bestState(m, ["run_side", "walk_side", "fly_side"]));
      if (col.key === "attack") return cell(bestState(m, ["attack_side", "shoot_side"]));
      if (col.key === "skills") {
        const st = Object.values(c.skill_states || {});
        if (!st.length) return cell(m["skill_*_side"] ? "todo" : null, "chưa chọn");
        const done = st.filter((x) => x === "done" || x === "found").length;
        return cell(done === st.length ? "done" : done || st.includes("wait") ? "wait" : "todo", `${done}/${st.length}`);
      }
      if (col.key === "idle_side" && !m.idle_side && m.master) {
        return cell(m.master, m.master === "done" ? "= master" : undefined).replace("<td ", `<td data-idle title="idle = master (1 hình), theo classes/*.md §6" `);
      }
      return cell(m[col.key]);
    }).join("");
    return `<tr><th class="rowh" data-path="${esc(c.folder + "/" + c.id)}">${c.pinned ? "★ " : ""}${esc(c.id)} <span class="muted">${esc(c.cls)}</span></th>${tds}</tr>`;
  }).join("");
  $("#charMatrix").innerHTML = `<table class="matrix"><thead><tr><th></th>${app.columns.map((c) => `<th>${esc(c.label)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
    <div class="legend" style="margin-top:10px"><span><i class="p-done"></i>xong</span><span><i class="p-found"></i>có file, chưa ghi manifest</span><span><i class="p-wait"></i>chờ duyệt / đang làm</span><span><i class="p-todo"></i>chưa làm</span><span><i class="p-later"></i>để sau</span><span>– không cần</span></div>`;
}

// ------------------------------------------------------------------ review queue, manifest status

async function renderQueue() {
  const d = await api("/api/waiting");
  const q = app.search.toLowerCase();
  const items = d.items.filter((it) => (app.cls === "all" || it.path.startsWith(app.cls + "/")) && (!q || it.id.includes(q) || it.key.includes(q)));
  const by = {};
  items.forEach((it) => (by[it.path] ??= []).push(it));
  $("#charQueue").innerHTML = items.length ? `<div class="bar"><span class="muted">${items.length} mục chờ duyệt</span><button id="qAll" class="primary">Duyệt tất cả ${items.length} mục</button></div>` +
    Object.entries(by).map(([path, list]) => `<div class="q-group"><h3><a href="#char/${esc(path)}">${esc(list[0].id)}</a> <span class="muted">${esc(list[0].cls)} · ${list.length}</span></h3>
      ${list.map((it, k) => `<div class="q-row">${it.thumb ? `<img loading="lazy" src="${file(it.thumb, it.mtime)}">` : `<div class="q-empty"></div>`}
        <div class="grow"><b>${esc(it.label)}</b><div class="muted">${esc(it.status)}${it.note ? " · " + esc(it.note) : ""}</div></div>
        <button data-q="${esc(path)}|${k}|done">✅ Duyệt</button><button data-q="${esc(path)}|${k}|todo">❌ Trả lại</button><button class="ghost" data-q="${esc(path)}|${k}|open">Xem</button></div>`).join("")}</div>`).join("")
    : `<p class="muted">Không có gì chờ duyệt.</p>`;
  $$("[data-q]").forEach((b) => (b.onclick = async () => {
    const [path, k, to] = b.dataset.q.split("|"); const it = by[path][+k];
    if (to === "open") return go("#char/" + path);
    await setStatus(path, it.line, it.raw, to, it.label);
    loadChars();
  }));
  if ($("#qAll")) $("#qAll").onclick = async () => {
    let n = 0;
    for (const path of Object.keys(by)) { try { n += (await api("/api/manifest/approve-waiting", { path })).changed.length; } catch (e) { toast(e.message, true); } }
    toast(`Đã duyệt ${n} mục (ghi vào brief.md và history.md)`); loadChars();
  };
}

async function setStatus(path, line, raw, to, label, reload) {
  try {
    const r = await api("/api/manifest/status", { path, line, expect: raw, to });
    const word = { done: "Đã duyệt", todo: "Đã trả lại", later: "Đã để sau", wait: "Đã đặt chờ duyệt" }[to];
    toast(`${word} ${label}`, false, { label: "Hoàn tác", run: async () => {
      try { await api("/api/manifest/revert", { path, line: r.line, expect: r.new, restore: r.old }); toast("Đã hoàn tác"); await (reload ? reload() : route()); }
      catch (e) { toast(e.message, true); }
    } });
    return r;
  } catch (e) { toast(e.message, true); return null; }
}

function statusBox(c, s) {
  if (!c.has_manifest) return "";
  if (!s.manifest) {
    if (s.key.includes("*")) return "";
    return `<div class="st-box"><div class="muted">Slot chưa có dòng trong manifest</div><div class="row">
      <button data-add="done">✅ Ghi là xong</button><button data-add="later">⏭ Ghi là để sau</button></div></div>`;
  }
  return `<div class="st-box"><div class="muted">Trạng thái trong brief.md (phím A duyệt, R trả lại)</div><div class="row">
    <button data-st="done" ${s.state === "done" ? "disabled" : ""}>✅ Duyệt</button>
    <button data-st="todo" ${s.state === "todo" ? "disabled" : ""}>❌ Trả lại</button>
    <button data-st="later" ${s.state === "later" ? "disabled" : ""}>⏭ Để sau</button>
    <button data-st="wait" ${s.state === "wait" ? "disabled" : ""}>⏳ Chờ duyệt</button></div></div>`;
}

function wireStatus(c, s) {
  const reload = () => loadChar(charPath(c));
  $$("#vSide [data-st]").forEach((b) => (b.onclick = async () => {
    if (await setStatus(charPath(c), s.manifest.line, s.manifest.raw, b.dataset.st, s.label, reload)) { $("#viewer").close(); reload(); }
  }));
  $$("#vSide [data-add]").forEach((b) => (b.onclick = async () => {
    try { await api("/api/manifest/add", { path: charPath(c), key: s.key, from: s.from, kind: s.kind, to: b.dataset.add }); toast(`Đã ghi ${s.key} vào manifest`); $("#viewer").close(); reload(); }
    catch (e) { toast(e.message, true); }
  }));
}

// ------------------------------------------------------------------ one character

async function loadChar(path) {
  const c = await api("/api/character?path=" + encodeURIComponent(path));
  app.char = c; renderChar();
}

const charPath = (c) => c.folder + "/" + c.id;
const mediaPath = (m) => m.dir || m.src;
const ownMedia = (c, m) => mediaPath(m)?.startsWith(c.path + "/") && !mediaPath(m).startsWith(c.path + "/source/rig");

function slotThumb(s, tuner) {
  const m = [...s.media, ...s.alts][0];
  if (!m) return `<div class="empty-box">${esc(howTo(s))}${tuner ? `<br><b>${tuner.lineup ? "Có clip trong lưới" : "Có clip"}: bấm để cắt trong Frame Tuner</b>` : ""}</div>`;
  if (m.type === "video") return `<div class="thumb bg-checker"><video src="${file(m.src, m.mtime)}#t=0.5" muted preload="metadata"></video></div>`;
  return thumbHtml(m.thumb, m.mtime);
}

function howTo(s) {
  const hit = HOW.find(([re]) => re.test(s.from || ""));
  return (hit ? hit[1] : "Chưa có file") + (s.ref && s.ref !== "-" ? ` · mẫu: ${s.ref}` : "");
}

function renderChar() {
  const c = app.char;
  const sub = [c.cls, c.roles.join("/") || "role ?", c.tier && `tier ${c.tier}`].filter(Boolean).join(" · ");
  const slots = c.slots.filter((s) => !(app.hideLater && s.state === "later"));
  const groups = ["still", "anim", "fx", "other"].map((g) => {
    const ss = slots.filter((s) => s.group === g);
    if (!ss.length) return "";
    const done = ss.filter((s) => s.state === "done" || s.state === "found").length;
    return `<div class="group"><h3>${GROUP_LABEL[g]}</h3><span class="muted">${done}/${ss.length}</span></div>
      <div class="slots">${ss.map((s) => {
        const idx = c.slots.indexOf(s);
        const media = [...s.media, ...s.alts];
        const tuner = c.tuner?.[s.base];
        const note = s.manifest?.note || s.note_hint || "";
        const one = media.length === 1 && ownMedia(c, media[0]);
        return `<div class="slot s-${s.state} ${!media.length ? "can-make" : ""}" data-slot="${idx}" title="${esc(s.manifest?.status || STATE_LABEL[s.state])}">
          ${one ? `<button class="slot-del" data-slot-del="${idx}" title="Vào thùng rác (hoàn tác được)">🗑</button>` : ""}
          ${slotThumb(s, tuner)}
          <div class="body"><div class="key">${esc(s.label)}</div>
          <div><span class="badge b-${s.state}">${STATE_LABEL[s.state]}</span>${s.skill ? `<span class="badge b-skill">${esc(s.skill)}</span>` : ""}${media.length > 1 ? `<span class="badge b-alt">${media.length} bản</span>` : ""}${tuner ? `<span class="badge b-alt" title="Có clip, chỉnh được trong Frame Tuner">FT</span>` : ""}${s.warn ? `<span class="badge b-warn" title="${esc(s.warn)}">!</span>` : ""}</div>
          ${s.from ? `<div class="src">${esc(s.from)}</div>` : ""}${note ? `<div class="note">${esc(note)}</div>` : ""}</div></div>`;
      }).join("")}</div>`;
  }).join("");
  $("#charDetail").innerHTML = `<div class="d-head">${thumbHtml(c.thumb, c.mtime)}
    <div class="d-info"><h2>${c.pinned ? "★ " : ""}${esc(c.id)}</h2><div class="muted">${esc(CLASS_LABEL[c.folder] || c.folder)} · ${esc(sub)}${c.skills.length ? ` · skill: ${esc(c.skills.join(", "))}` : ""}</div>
      ${!c.has_brief ? `<div class="err">Chưa có brief.md: thư mục này chưa phải nhân vật hoàn chỉnh.</div>` : !c.has_manifest ? `<div class="err">brief.md chưa có mục "## Asset manifest".</div>` : ""}
      ${progressBar(c.counts)}${legend(c.counts)}
      <div class="d-actions">
        <button id="cPin">${c.pinned ? "★ Bỏ ghim" : "☆ Ghim"}</button>
        <label class="muted"><input type="checkbox" id="cHideLater" ${app.hideLater ? "checked" : ""}> ẩn mục để sau</label>
        <span style="margin-left:auto"></span>
        <button id="cClaude" class="claude-only">💬 Phiên Claude</button>
        ${c.counts.wait ? `<button id="cApprove" class="primary">✅ Duyệt tất cả ⏳ (${c.counts.wait})</button>` : ""}
        <button id="cTrash">🗑 Vào thùng rác</button>
        <button class="danger" id="cDel">Xoá vĩnh viễn</button>
      </div></div></div>${groups}`;
  $("#cPin").onclick = () => togglePin(charPath(c), !c.pinned).then(() => loadChar(charPath(c)));
  $("#cHideLater").onchange = (e) => { app.hideLater = e.target.checked; localSet("hub.hideLater", app.hideLater ? "1" : "0"); renderChar(); };
  $("#cTrash").onclick = () => deleteCharacter(c, "trash");
  $("#cClaude").onclick = () => openCharacterSession(charPath(c)).catch((e) => toast(e.message, true));
  if ($("#cApprove")) $("#cApprove").onclick = async () => {
    try { const r = await api("/api/manifest/approve-waiting", { path: charPath(c) }); toast(`Đã duyệt ${r.changed.length} mục`); loadChar(charPath(c)); }
    catch (e) { toast(e.message, true); }
  };
  $("#cDel").onclick = () => deleteCharacter(c, "permanent");
  $$("#charDetail .slot").forEach((el) => el.addEventListener("click", (e) => {
    const s = c.slots[+el.dataset.slot];
    if (e.target.closest("[data-slot-del]")) {
      e.stopPropagation();
      return deleteAsset(c, [...s.media, ...s.alts][0], "trash");
    }
    if (s.media.length || s.alts.length) openSlot(c, s);
    else openMake(c, s);
  }));
  $$("#charDetail video").forEach((v) => { const card = v.closest(".slot"); card.addEventListener("mouseenter", () => v.play().catch(() => {})); card.addEventListener("mouseleave", () => v.pause()); });
}

async function togglePin(path, pinned) {
  try { await api("/api/pin", { path, pinned }); } catch (e) { toast(e.message, true); }
}

// ------------------------------------------------------------------ delete, undo

async function undo(entry) {
  try { const r = await api("/api/restore", { entry }); toast(`Đã khôi phục ${r.label}`); refreshTrashCount(); await route(); }
  catch (e) { toast(e.message, true); }
}

async function deleteCharacter(c, mode) {
  if (mode === "permanent" && !confirm(`Xoá vĩnh viễn ${c.id}?\nFile đã commit vẫn lấy lại được bằng git; .work/ và file chưa commit thì mất hẳn.`)) return;
  try {
    const r = await api("/api/delete", { path: charPath(c), mode });
    refreshTrashCount();
    go("#chars");
    if (mode === "trash") toast(`Đã chuyển ${c.id} vào thùng rác`, false, { label: "Hoàn tác", run: () => undo(r.entry) });
    else toast(`Đã xoá vĩnh viễn ${c.id}`);
  } catch (e) { toast(e.message, true); }
}

async function deleteAsset(c, m, mode) {
  const name = mediaPath(m).split("/").pop();
  if (mode === "permanent" && !confirm(`Xoá vĩnh viễn ${name} (kèm file đi kèm như .json, .prompt.txt)?`)) return;
  try {
    const r = await api("/api/asset/delete", { path: charPath(c), src: mediaPath(m), mode });
    if ($("#viewer").open) $("#viewer").close();
    refreshTrashCount();
    await loadChar(charPath(c));
    if (mode === "trash") toast(`Đã chuyển ${name} vào thùng rác (${r.removed.length} file/thư mục)`, false, { label: "Hoàn tác", run: () => undo(r.entry) });
    else toast(`Đã xoá vĩnh viễn ${name}`);
  } catch (e) { toast(e.message, true); }
}

// ------------------------------------------------------------------ frame tuner

function openTuner(c, s, tab) {
  const t = c.tuner[s.base];
  if ($("#viewer").open) $("#viewer").close();
  const q = new URLSearchParams({ ws: t.ws, hero: t.hero, sheet: s.base, tab: tab || (s.media.length ? "clean" : "takes") });
  go("#tuner?" + q);
}

function showTuner(query) {
  const f = $("#tunerFrame");
  const src = "/tuner/" + (query ? "?" + query : "");
  if (query || !f.getAttribute("src")) f.setAttribute("src", src);   // keep the tuner's state when coming back to the tab
  $("#tunerReload").onclick = () => { f.setAttribute("src", "/tuner/"); };
}

// ------------------------------------------------------------------ editors (editors.js), make a slot

function editorCtx(c, s) {
  return {
    api, toast, tuner: c.tuner?.[s.base],
    openTuner: (tab) => openTuner(c, s, tab),
    fxList: async () => { if (!app.fx.length) app.fx = (await api("/api/fx")).effects; return app.fx; },
    done: () => { $("#viewer").close(); loadChar(charPath(c)); },
  };
}

function charSheets(c) {
  return [...new Set(c.slots.flatMap((s) => [...s.media, ...s.alts])
    .filter((m) => m.type === "sheet" && m.frames?.length && m.dir?.startsWith(c.path + "/frames/") && !m.dir.startsWith(c.path + "/frames/fx/"))
    .map((m) => m.dir.split("/").pop()))];
}

function openMake(c, s) {
  const req = makeRequest(c, s);
  const tuner = c.tuner?.[s.base];
  const sheets = charSheets(c);
  const fxSlot = s.key.startsWith("fx_") && !s.key.includes("*");
  const puppet = /puppet/i.test(s.from) || s.key === "idle_side";
  const panel = {
    mount(stage, ctrl, side) {
      stage.className = "stage"; ctrl.innerHTML = "";
      stage.innerHTML = `<div class="make">
        <h3>${esc(s.label)}</h3><p class="muted">${esc(howTo(s))}</p>
        <div class="make-opts">
          ${tuner ? `<div class="make-opt"><b>0 USD · Cắt từ clip có sẵn</b><p>${tuner.lineup ? "Clip nằm trong lưới " + esc(tuner.ws.split("/").pop()) : "Clip nằm trong source/video/"}: mở Frame Tuner ở đúng động tác (tab Take), chọn khung rồi Xuất.</p><button id="mkTune">✎ Mở Frame Tuner</button></div>` : ""}
          ${fxSlot && sheets.length ? `<div class="make-opt"><b>0 USD · Ghép VFX từ lib-fx</b><p>Chọn một effect, đặt lên một animation của nhân vật, lưu thành frames/fx/${esc(s.key.slice(3))}/.</p><button id="mkFx">✨ Mở trình ghép VFX</button></div>` : ""}
          ${puppet ? `<div class="make-opt"><b>0 USD · Puppet Kit</b><p>Rig ở source/rig/. Mở Rig & Pose Studio cho nhân vật này, hoặc nhờ Claude dựng animation bằng scripts/puppet.py.</p><button id="mkStudio">Mở Rig Studio</button></div>` : ""}
          <div class="make-opt"><b>🤖 Nhờ Claude làm ngay trong Hub</b><p>Chi phí dự kiến: ${esc(req.cost)}. Sửa yêu cầu nếu cần rồi gửi: Claude chạy skill trong repo, mọi khoản chi fal đi qua ngưỡng và thẻ duyệt.</p>
            <textarea id="mkReq" rows="7">${esc(req.text)}</textarea>
            <div class="row"><button class="primary claude-only" id="mkSendJob">Gửi thành phiên việc mới</button><button class="claude-only" id="mkSend">Gửi vào phiên nhân vật</button><button class="ghost" id="mkCopy">📋 Chép</button></div></div>
        </div></div>`;
      side.innerHTML = statusBox(c, s);
      wireStatus(c, s);
      if ($("#mkTune")) $("#mkTune").onclick = () => openTuner(c, s, "takes");
      if ($("#mkFx")) $("#mkFx").onclick = () => openViewer(`${c.id} · ${s.label}`, "Ghép VFX", [{ label: "✨ Ghép VFX", mount: () => new FxComposer(editorCtx(c, s), charPath(c), sheets, { name: s.key.slice(3) }) }], []);
      if ($("#mkStudio")) $("#mkStudio").onclick = async () => {
        const w = window.open("about:blank", "_blank");
        try { const r = await api("/api/tool/studio", { path: charPath(c) }); if (r.note) toast(r.note); if (w) w.location = r.url; }
        catch (e) { if (w) w.close(); toast(e.message, true); }
      };
      $("#mkSendJob").onclick = () => sendToCharacter(charPath(c), $("#mkReq").value, { job: true, name: s.label }).catch((e) => toast(e.message, true));
      $("#mkSend").onclick = () => sendToCharacter(charPath(c), $("#mkReq").value).catch((e) => toast(e.message, true));
      $("#mkCopy").onclick = async () => {
        const t = $("#mkReq"); t.select();
        try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand("copy"); }
        toast("Đã chép yêu cầu: dán vào Claude Code");
      };
    },
    destroy() {},
  };
  viewer.slot = { c, s };
  openViewer(`${c.id} · ${s.label}`, `${CLASS_LABEL[c.folder] || c.folder} / ${c.id} · chưa có file`, [{ label: "Làm slot này", mount: () => panel }], []);
}

// ------------------------------------------------------------------ viewer

const viewer = { player: null };

function openSlot(c, s) {
  const media = [...s.media, ...s.alts];
  const images = media.filter((m) => m.type === "image");
  const tabs = media.map((m) => ({ label: m.label, media: m }));
  if (images.length > 1) tabs.unshift({ label: "Tất cả ảnh", images });
  const info = [
    ["Trạng thái", s.manifest?.status || STATE_LABEL[s.state]], ["Làm bằng", s.from], ["Loại", s.kind], ["Mẫu tham khảo", s.ref],
    ["Ghi chú manifest", s.manifest?.note], ["Cảnh báo", s.warn],
  ];
  const tuner = c.tuner?.[s.base];
  const sheets = media.filter((m) => m.type === "sheet" && m.frames?.length && m.dir?.startsWith(c.path + "/frames/") && !m.dir.startsWith(c.path + "/frames/fx/"))
    .map((m) => m.dir.split("/").pop());
  const ctx = editorCtx(c, s);
  sheets.forEach((sh) => tabs.push({ label: `✎ Sửa khung${sheets.length > 1 ? " · " + sh : ""}`, mount: () => new FrameEditor(ctx, charPath(c), sh) }));
  if (sheets.length) tabs.push({ label: "✨ Ghép VFX", mount: () => new FxComposer(ctx, charPath(c), sheets) });
  viewer.slot = { c, s };
  openViewer(`${c.id} · ${s.label}`, `${CLASS_LABEL[c.folder] || c.folder} / ${c.id}`, tabs, info, (t) => {
    let html = statusBox(c, s);
    if (tuner) html += `<button id="vTune">✎ Chỉnh trong Frame Tuner</button><small class="muted">${tuner.lineup ? "clip từ lưới " + esc(tuner.ws.split("/").pop()) + ". " : ""}Tách, tẩy từng khung, chọn khung, xuất lại sheet.</small>`;
    const m = t.media;
    if (m && ownMedia(c, m)) {
      html += `<div class="del-box"><div class="muted">Xoá bản đang xem${m.versions > 1 ? ` (còn ${m.versions - 1} bản cũ sẽ hiện thay)` : ""}</div>
        <div class="row"><button id="vTrash">🗑 Vào thùng rác</button><button class="danger" id="vDel">Xoá vĩnh viễn</button></div></div>`;
    } else if (m) {
      html += `<small class="muted">File này nằm ngoài thư mục nhân vật (lưới dùng chung) hoặc là rig: không xoá từ đây.</small>`;
    }
    return html;
  }, (t) => {
    wireStatus(c, s);
    if ($("#vTune")) $("#vTune").onclick = () => openTuner(c, s);
    if ($("#vTrash")) $("#vTrash").onclick = () => deleteAsset(c, t.media, "trash");
    if ($("#vDel")) $("#vDel").onclick = () => deleteAsset(c, t.media, "permanent");
  });
}

function openViewer(title, sub, tabs, info, sideFor = () => "", wire = () => {}) {
  const dlg = $("#viewer");
  $("#vTitle").textContent = title; $("#vSub").textContent = sub;
  $("#vTabs").innerHTML = tabs.length > 1 ? tabs.map((t, i) => `<button data-i="${i}">${esc(t.label)}</button>`).join("") : "";
  const sideInfo = `<dl>${info.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  const show = async (i) => {
    $$("#vTabs button").forEach((b) => b.classList.toggle("on", +b.dataset.i === i));
    viewer.player?.stop(); viewer.player = null;
    viewer.active?.destroy(); viewer.active = null;
    const t = tabs[i];
    if (t.mount) {
      const stage = $("#stage"); stage.className = "stage bg-" + localGet("hub.bg", "checker"); stage.innerHTML = "";
      $("#vSide").innerHTML = ""; $("#vCtrl").innerHTML = "";
      viewer.active = t.mount();
      try { await viewer.active.mount(stage, $("#vCtrl"), $("#vSide")); } catch (e) { toast(e.message, true); }
      return;
    }
    const path = t.media ? mediaPath(t.media) : "";
    $("#vSide").innerHTML = sideInfo + (path ? `<dl><dt>Đường dẫn</dt><dd><code>${esc(path)}</code></dd></dl>` : "") + sideFor(t);
    wire(t);
    showMedia(t);
  };
  $$("#vTabs button").forEach((b) => (b.onclick = () => show(+b.dataset.i)));
  if (!dlg.open) dlg.showModal();
  show(0);
}

function bgSwatches(stage) {
  const bgs = [["checker", "ô cờ"], ["dark", "tối"], ["light", "sáng"], ["grass", "cỏ"], ["magenta", "magenta"]];
  const cur = localGet("hub.bg", "checker");
  stage.className = "stage bg-" + cur;
  return `<div class="swatches" title="Nền">${bgs.map(([k, l]) => `<button class="bg-${k} ${k === cur ? "on" : ""}" data-bg="${k}" title="${l}"></button>`).join("")}</div>`;
}

function wireSwatches(stage) {
  $$("#vCtrl [data-bg]").forEach((b) => (b.onclick = () => {
    localSet("hub.bg", b.dataset.bg); stage.className = "stage bg-" + b.dataset.bg + (stage.dataset.smooth ? " smooth" : "");
    $$("#vCtrl [data-bg]").forEach((x) => x.classList.toggle("on", x === b));
  }));
}

function showMedia(t) {
  const stage = $("#stage"), ctrl = $("#vCtrl");
  const sw = bgSwatches(stage);
  if (t.images) {
    stage.innerHTML = `<div class="phases">${t.images.map((m) => `<figure><img src="${file(m.src, m.mtime)}" style="max-height:${t.images.length > 2 ? 30 : 58}vh;max-width:${Math.floor(70 / Math.min(t.images.length, 3))}vw"><figcaption>${esc(m.label)}${m.versions > 1 ? ` · ${m.versions} bản` : ""}</figcaption></figure>`).join("")}</div>`;
    stage.classList.add("smooth"); stage.dataset.smooth = "1";
    ctrl.innerHTML = sw; wireSwatches(stage); return;
  }
  const m = t.media;
  stage.dataset.smooth = "";
  if (m.type === "video") {
    stage.innerHTML = `<video src="${file(m.src, m.mtime)}" controls loop autoplay muted style="max-width:100%;max-height:100%"></video>`;
    ctrl.innerHTML = sw; wireSwatches(stage); return;
  }
  if (m.type === "image") {
    stage.innerHTML = `<img src="${file(m.src, m.mtime)}" style="max-width:100%;max-height:100%;object-fit:contain">`;
    stage.classList.add("smooth"); stage.dataset.smooth = "1";
    ctrl.innerHTML = sw + `<span class="muted">${esc(m.label)}${m.versions > 1 ? ` · ${m.versions} phiên bản trong source/design` : ""}</span>`;
    wireSwatches(stage); return;
  }
  // a sheet: frame player when there are frames, else its gifs
  if (m.frames?.length) {
    viewer.player = new Player(stage, ctrl, m.frames.map((f) => file(f, m.mtime)), m.fps || 15, sw, m.hit);
    wireSwatches(stage);
    const extra = m.gifs?.length ? `<label>gif <select id="vGif"><option value="">— khung hình —</option>${m.gifs.map((g) => `<option value="${esc(g)}">${esc(g.split("/").pop())}</option>`).join("")}</select></label>` : "";
    ctrl.insertAdjacentHTML("beforeend", extra);
    if ($("#vGif")) $("#vGif").onchange = (e) => {
      if (!e.target.value) return showMedia(t);
      viewer.player?.stop(); viewer.player = null;
      stage.innerHTML = `<img src="${file(e.target.value, m.mtime)}">`;
    };
    return;
  }
  const g = m.gifs?.[0] || m.thumb;
  stage.innerHTML = `<img src="${file(g, m.mtime)}" style="max-width:100%;max-height:100%">`;
  ctrl.innerHTML = sw + (m.gifs?.length > 1 ? `<label>gif <select id="vGif">${m.gifs.map((x) => `<option value="${esc(x)}">${esc(x.split("/").pop())}</option>`).join("")}</select></label>` : "");
  wireSwatches(stage);
  if ($("#vGif")) $("#vGif").onchange = (e) => (stage.innerHTML = `<img src="${file(e.target.value, m.mtime)}">`);
}

class Player {
  constructor(stage, ctrl, urls, fps, swatches, hit) {
    this.stage = stage; this.urls = urls; this.fps = fps; this.i = 0; this.playing = true; this.hit = hit;
    this.zoom = localGet("hub.zoom", "fit"); this.imgs = []; this.alive = true;
    stage.innerHTML = `<canvas></canvas>`;
    this.cv = $("canvas", stage); this.ctx = this.cv.getContext("2d");
    ctrl.innerHTML = `<button id="pPlay">⏸</button><button id="pPrev">◀</button><button id="pNext">▶</button>
      <input type="range" id="pSeek" min="0" max="${urls.length - 1}" value="0"><span class="fno" id="pNo"></span>
      <label>fps <input type="number" id="pFps" min="1" max="60" value="${fps}"></label>
      <label>cỡ <select id="pZoom">${["fit", "0.5", "1", "2", "3"].map((z) => `<option value="${z}" ${z === this.zoom ? "selected" : ""}>${z === "fit" ? "vừa khung" : z === "0.5" ? "0.5× (cỡ game nếu @2x)" : z + "×"}</option>`).join("")}</select></label>
      ${swatches}`;
    $("#pPlay").onclick = () => this.toggle();
    $("#pPrev").onclick = () => this.step(-1);
    $("#pNext").onclick = () => this.step(1);
    $("#pSeek").oninput = (e) => { this.playing = false; $("#pPlay").textContent = "▶"; this.i = +e.target.value; this.draw(); };
    $("#pFps").onchange = (e) => (this.fps = Math.max(1, +e.target.value || 15));
    $("#pZoom").onchange = (e) => { this.zoom = e.target.value; localSet("hub.zoom", this.zoom); this.draw(); };
    this.onKey = (e) => {
      if (!$("#viewer").open || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      if (e.key === " ") { e.preventDefault(); this.toggle(); }
      if (e.key === "ArrowLeft") this.step(-1);
      if (e.key === "ArrowRight") this.step(1);
    };
    document.addEventListener("keydown", this.onKey);
    this.load();
  }
  async load() {
    this.imgs = this.urls.map((u) => { const im = new Image(); im.src = u; return im; });
    await this.imgs[0].decode().catch(() => {});
    this.draw();
    this.last = performance.now();
    const tick = (now) => {
      if (!this.alive) return;
      if (this.playing && now - this.last >= 1000 / this.fps) { this.last = now; this.i = (this.i + 1) % this.imgs.length; this.draw(); }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  scale(im) {
    if (this.zoom !== "fit") return +this.zoom;
    const r = this.stage.getBoundingClientRect();
    return Math.max(0.1, Math.min((r.width - 24) / im.naturalWidth, (r.height - 24) / im.naturalHeight, 4));
  }
  draw() {
    const im = this.imgs[this.i];
    if (!im || !im.complete || !im.naturalWidth) return;
    const s = this.scale(im), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.ctx.imageSmoothingEnabled = s < 1;
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(im, 0, 0, w, h);
    const seek = $("#pSeek"); if (seek) seek.value = this.i;
    const no = $("#pNo"); if (no) no.textContent = `${this.i + 1}/${this.imgs.length}${this.hit && this.i + 1 === this.hit ? " · hit" : ""}`;
  }
  toggle() { this.playing = !this.playing; $("#pPlay").textContent = this.playing ? "⏸" : "▶"; }
  step(d) { this.playing = false; $("#pPlay").textContent = "▶"; this.i = (this.i + d + this.imgs.length) % this.imgs.length; this.draw(); }
  stop() { this.alive = false; cancelAnimationFrame(this.raf); document.removeEventListener("keydown", this.onKey); }
}

$("#viewer").addEventListener("close", () => {
  viewer.player?.stop(); viewer.player = null; viewer.active?.destroy(); viewer.active = null; viewer.slot = null; $("#stage").innerHTML = "";
});
// A / R in the viewer: approve / send back the slot's manifest row (not inside an editor or a text field)
document.addEventListener("keydown", (e) => {
  if (!$("#viewer").open || viewer.active || !viewer.slot?.s.manifest || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const btn = e.key === "a" || e.key === "A" ? $('#vSide [data-st="done"]') : e.key === "r" || e.key === "R" ? $('#vSide [data-st="todo"]') : null;
  if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
});
$$("dialog [data-close]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#viewer").addEventListener("click", (e) => { if (e.target.id === "viewer") e.target.close(); });

// ------------------------------------------------------------------ trash

async function loadTrash() {
  const d = await api("/api/trash");
  $("#trashCount").textContent = d.items.length ? `(${d.items.length})` : "";
  $("#trashClear").disabled = !d.items.length;
  $("#trashList").innerHTML = d.items.map((t) => `<div class="trash-row"><div class="grow"><b>${esc(t.label)}</b> <span class="muted">${t.kind === "asset" ? "asset" : "nhân vật"} · ${t.items.length} mục · xoá lúc ${esc(t.time)}</span></div>
    <button data-restore="${esc(t.entry)}">Khôi phục</button><button class="danger" data-purge="${esc(t.entry)}" data-label="${esc(t.label)}">Xoá vĩnh viễn</button></div>`).join("")
    || `<p class="muted">Thùng rác trống.</p>`;
  $$("[data-restore]").forEach((b) => (b.onclick = async () => {
    try { const r = await api("/api/restore", { entry: b.dataset.restore }); toast(`Đã khôi phục ${r.label}`); loadTrash(); } catch (e) { toast(e.message, true); }
  }));
  $$("[data-purge]").forEach((b) => (b.onclick = async () => {
    if (!confirm(`Xoá vĩnh viễn ${b.dataset.label}?`)) return;
    try { await api("/api/trash/purge", { entry: b.dataset.purge }); toast("Đã xoá vĩnh viễn"); loadTrash(); } catch (e) { toast(e.message, true); }
  }));
}

$("#trashClear").onclick = async () => {
  try { const r = await api("/api/trash/clear", {}); toast(`Đã dọn sạch thùng rác (${r.removed} mục)`); loadTrash(); } catch (e) { toast(e.message, true); }
};

async function refreshTrashCount() {
  try { const d = await api("/api/trash"); $("#trashCount").textContent = d.items.length ? `(${d.items.length})` : ""; } catch { /* ignore */ }
}

// ------------------------------------------------------------------ fx

async function loadFx() {
  const d = await api("/api/fx");
  app.fx = d.effects;
  const fams = new Set(app.fx.map((e) => e.family)), groups = new Set(app.fx.map((e) => e.group));
  if (app.fxFamily !== "*" && !fams.has(app.fxFamily) && !groups.has(app.fxFamily)) app.fxFamily = [...fams].sort()[0] || "*";
  renderFx();
}

function fxFiltered() {
  const q = app.fxSearch.toLowerCase();
  return app.fx.filter((e) =>
    (q || app.fxFamily === "*" || e.family === app.fxFamily || e.group === app.fxFamily) &&   // a search looks in every family
    (app.fxStatus === "all" || e.status === app.fxStatus) &&
    (app.fxQa === "all" || e.qa === app.fxQa) &&
    (!q || [e.id, e.name, e.desc, ...e.tags].join(" ").toLowerCase().includes(q)));
}

function renderFx() {
  const groups = {};
  app.fx.forEach((e) => { (groups[e.group] ??= {})[e.family] = ((groups[e.group] ??= {})[e.family] || 0) + 1; });
  $("#fxTree").innerHTML = Object.keys(groups).sort().map((g) => {
    const fams = groups[g], n = Object.values(fams).reduce((a, b) => a + b, 0);
    return `<div class="g ${app.fxFamily === g ? "on" : ""}" data-fam="${esc(g)}">${esc(g)} <span class="n">${n}</span></div>` +
      Object.keys(fams).sort().map((f) => `<div class="f ${app.fxFamily === f ? "on" : ""}" data-fam="${esc(f)}">${esc(f.slice(g.length + 1))} <span class="n">${fams[f]}</span></div>`).join("");
  }).join("") + `<div class="g ${app.fxFamily === "*" ? "on" : ""}" data-fam="*">Tất cả <span class="n">${app.fx.length}</span></div>`;
  const chips = (id, key, attr, vals) => ($(id).innerHTML = vals.map(([v, l]) => `<button class="chip ${app[key] === v ? "on" : ""}" data-${attr}="${v}">${l}</button>`).join(""));
  chips("#fxStatus", "fxStatus", "fx-status", [["all", "mọi trạng thái"], ["draft", "draft"], ["approved", "approved"], ["rework", "rework"]]);
  chips("#fxQa", "fxQa", "fx-qa", [["all", "mọi QA"], ["ok", "QA ok"], ["warn", "QA warn"], ["fail", "QA fail"]]);
  const list = fxFiltered();
  const shown = list.slice(0, app.fxLimit);
  const qaBadge = (q) => q === "fail" ? "b-warn" : q === "warn" ? "b-wait" : "b-done";
  const stBadge = (s) => s === "approved" ? "b-done" : s === "rework" ? "b-warn" : "b-todo";
  $("#fxGrid").innerHTML = shown.map((e) => `<div class="card" data-fx="${esc(e.id)}">${thumbHtml(e.preview)}
    <div class="body"><div class="name">${esc(e.name)}</div><div class="meta">${esc(e.id)}</div>
    <div><span class="badge ${stBadge(e.status)}">${esc(e.status)}</span><span class="badge ${qaBadge(e.qa)}">QA ${esc(e.qa)}</span>${e.kit ? `<span class="badge b-skill">fxkit</span>` : ""}${e.built ? "" : `<span class="badge b-alt" title="frames/ chưa build (git bỏ qua)">chưa build</span>`}</div></div></div>`).join("")
    || `<p class="muted">Không có effect nào khớp bộ lọc.</p>`;
  $("#fxMore").hidden = list.length <= shown.length;
  $("#fxMore").textContent = `Xem thêm (${list.length - shown.length} effect)`;
}

$("#fxMore").onclick = () => { app.fxLimit += FX_PAGE; renderFx(); };

async function openFx(id) {
  const e = app.fx.find((x) => x.id === id);
  if (!e) return;
  let d;
  try { d = await api("/api/fx/one?id=" + encodeURIComponent(id)); } catch (err) { return toast(err.message, true); }
  const tabs = [];
  if (d.frames.length) tabs.push({ label: `Khung hình (${d.frames.length}, @2x)`, media: { type: "sheet", frames: d.frames, fps: d.fps, gifs: [], dir: "lib-fx/" + e.id, hit: d.hit_frame, mtime: d.mtime } });
  if (d.preview_game) tabs.push({ label: "Cỡ game (gif)", media: { type: "sheet", gifs: [d.preview_game], thumb: d.preview_game, dir: "lib-fx/" + e.id } });
  if (e.preview) tabs.push({ label: "@2x (gif)", media: { type: "sheet", gifs: [e.preview], thumb: e.preview, dir: "lib-fx/" + e.id } });
  const qa = [...d.qa_fail.map((x) => "FAIL " + x), ...d.qa_warn.map((x) => "warn " + x)].join("\n");
  const info = [["Mô tả", e.desc], ["Trạng thái", e.status], ["Tag", e.tags.join(", ")], ["fps · số khung", `${d.fps} · ${d.frames_n ?? "?"}`],
    ["Khung @2x", d.size_2x?.join("×")], ["Anchor @2x", d.anchor_2x?.join(", ")], ["Hit frame", d.hit_frame], ["Code", d.source]];
  const side = (qa ? `<dl><dt>QA</dt><dd><pre>${esc(qa)}</pre></dd></dl>` : "") +
    `<button id="fxBuild">${d.frames.length ? "Build lại frames" : "Build frames (0 USD, vài giây)"}</button><pre id="fxLog" hidden></pre>`;
  openViewer(e.name, e.id, tabs, info, () => side, () => wireBuild(e));
}

function wireBuild(e) {
  const btn = $("#fxBuild");
  if (!btn) return;
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = "Đang build…";
    try {
      const r = await api("/api/fx/build", { id: e.id });
      $("#fxLog").hidden = false; $("#fxLog").textContent = r.log.join("\n");
      toast(r.ok ? `Đã build ${e.id}` : `Build lỗi: xem log`, !r.ok);
      if (r.ok) { e.built = true; renderFx(); openFx(e.id); }
    } catch (err) { toast(err.message, true); }
    btn.disabled = false;
  };
}

// ------------------------------------------------------------------ events, live refresh

document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-pin],[data-cls],[data-view],[data-path],[data-fx],[data-fam],[data-fx-status],[data-fx-qa],[data-tab]");
  if (!t) return;
  if (t.dataset.pin) { e.stopPropagation(); const c = app.chars.find((x) => x.folder + "/" + x.id === t.dataset.pin); await togglePin(t.dataset.pin, !c.pinned); return loadChars(); }
  if (t.dataset.tab) return go("#" + t.dataset.tab);
  if (t.dataset.cls) { app.cls = t.dataset.cls; renderClassChips(); return renderChars(); }
  if (t.dataset.view) { app.view = t.dataset.view; localSet("hub.view", app.view); return renderChars(); }
  if (t.dataset.path) return go("#char/" + t.dataset.path);
  if (t.dataset.fx) return openFx(t.dataset.fx);
  if (t.dataset.fam !== undefined) { app.fxFamily = t.dataset.fam; app.fxLimit = FX_PAGE; localSet("hub.fxFamily", app.fxFamily); return renderFx(); }
  if (t.dataset.fxStatus) { app.fxStatus = t.dataset.fxStatus; app.fxLimit = FX_PAGE; return renderFx(); }
  if (t.dataset.fxQa) { app.fxQa = t.dataset.fxQa; app.fxLimit = FX_PAGE; return renderFx(); }
});
$("#charSearch").addEventListener("input", (e) => { app.search = e.target.value.trim(); renderChars(); });
$("#fxSearch").addEventListener("input", (e) => { app.fxSearch = e.target.value.trim(); app.fxLimit = FX_PAGE; renderFx(); });
$("#backBtn").onclick = () => go("#chars");
window.addEventListener("hashchange", route);

async function poll() {
  try {
    const v = await api("/api/version");
    $("#live").classList.remove("off"); $("#live").textContent = "● trực tiếp";
    const busy = $("#viewer").open;
    if (app.version && !busy) {
      if (v.fx !== app.version.fx) { app.fx = []; if (app.tab === "fx") await route(); }
      if (v.chars !== app.version.chars && !["fx", "tuner", "claude"].includes(app.tab)) await route();
    }
    if (!busy) app.version = v;
  } catch {
    $("#live").classList.add("off"); $("#live").textContent = "● mất kết nối server";
  }
  setTimeout(poll, 3000);
}

initClaude({ api, toast, go });
route().then(() => { refreshTrashCount(); poll(); });
