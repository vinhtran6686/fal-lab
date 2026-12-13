// Frame Tuner: sprite prep page. Every step runs in scripts/sprite_prep/ through serve.py; this page only shows and sends.
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
const qs = o => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
async function api(path, params = {}) { const r = await fetch(`api/prep/${path}?${qs(params)}`); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
async function post(path, body) { const r = await fetch(`api/prep/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok || j.ok === false) { const e = new Error(j.error || r.status); e.data = j; throw e; } return j; }
const loadImg = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
const clone = o => JSON.parse(JSON.stringify(o));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
function toast(msg, cls = '') { const j = $('#jobs'); j.textContent = msg; j.className = 'jobs ' + cls; }

const ACT_LABEL = { attack: 'Đánh', death: 'Chết', run: 'Chạy', skill1: 'Skill 1', skill2: 'Skill 2', skill3: 'Skill 3' };
const FLAG_LABEL = { edge: 'chạm mép', pink: 'còn hồng', spike: 'diện tích vọt (vệt chém, hiệu ứng)', foreign: 'có vật lạ (mảnh rời so với thân)', jump: 'thân đổi diện tích đột ngột', empty: 'trống' };
const S = {
  ws: null, sum: null, hero: null, action: null, tab: 'frames',
  ver: {}, infos: {}, strips: {},
  fr: { clip: null, cur: 0, size: 120, edits: null, flags: [], tool: 'brush', r: 6, onion: false, raw: false, onlyFlag: false, hist: {}, redo: {}, opKeys: new Set() },
  seq: null,
  view: { onion: false, scale: 'game2', bg: 'checker', playing: true, i: 0, speed: 1 },
};
const key = (h, c) => `${h}|${c}`;
const ver = (h, c) => S.ver[key(h, c)] || 0;
const bump = (h, c) => { S.ver[key(h, c)] = ver(h, c) + 1; delete S.strips[`${key(h, c)}|80`]; delete S.strips[`${key(h, c)}|200`]; };
const frameUrl = (h, c, f, raw = false) => `api/prep/frame?${qs({ ws: S.ws, clip: c, hero: h, f, raw: raw ? 1 : 0, v: ver(h, c) })}`;
async function info(h, c) { const k = key(h, c); if (!S.infos[k]) S.infos[k] = await api('info', { ws: S.ws, clip: c, hero: h }); return S.infos[k]; }
async function strip(h, c, height) {
  const k = `${key(h, c)}|${height}`;
  if (!S.strips[k]) S.strips[k] = (async () => { const meta = await api('stripmeta', { ws: S.ws, clip: c, hero: h, h: height }); const img = await loadImg(`api/prep/strip?${qs({ ws: S.ws, clip: c, hero: h, h: height, v: ver(h, c) })}`); return { img, ...meta }; })();
  return S.strips[k];
}
const act = () => S.sum.actions[S.hero][S.action];
const board = () => S.sum.board[S.hero][S.action];
const splitTakes = () => act().takes.filter(c => board().split.includes(c));

// ---------------------------------------------------------------------------------------------------------- jobs
let lastDone = new Set();
async function pollJobs() {
  try {
    const js = await api('jobs');
    const run = js.filter(j => j.status === 'running' || j.status === 'queued');
    const err = js.filter(j => j.status === 'error' && !lastDone.has(j.id));
    const done = js.filter(j => j.status === 'done' && !lastDone.has(j.id));
    if (run.length) { const r = run.find(j => j.status === 'running') || run[0]; toast(`${r.title}: ${Math.round(r.progress * 100)}% ${r.text}${run.length > 1 ? `  (+${run.length - 1} việc chờ)` : ''}`, 'warn'); }
    else if (err.length) { toast(`Lỗi: ${err[0].title}: ${err[0].error}`, 'bad'); }
    else if (done.length) toast(`Xong: ${done.map(j => j.title).join(', ')}`, 'ok');
    for (const j of js) if (j.status === 'done' || j.status === 'error') {
      if (!lastDone.has(j.id)) {
        lastDone.add(j.id);
        if (j.kind === 'split' || j.kind === 'export') { S.infos = {}; S.strips = {}; imgCache.clear(); await refreshSummary(); renderTab(); }
        if (j.kind === 'export' && j.result) exportLog(Object.entries(j.result).map(([a, o]) => `${a}: ${o}`).join('\n'));
        if (j.kind === 'export' && j.error) exportLog('LỖI: ' + j.error);
        if (j.kind === 'legacy' && j.status === 'done') location.href = 'legacy.html';
      }
    }
  } catch (e) { /* server restarting */ }
  setTimeout(pollJobs, 1000);
}

// ---------------------------------------------------------------------------------------------------------- workspace and board
async function init() {
  const list = await api('workspaces');
  const sel = $('#wsSel');
  for (const w of list) sel.append(el('option', { value: w.id }, `${w.title}`));
  const saved = localStorageGet('ft.ws');
  if (saved && list.some(w => w.id === saved)) sel.value = saved;
  // deep link from the Asset Hub: ?ws=<workspace>&hero=<id>&sheet=<sheet>&tab=<frames|export>
  const q = new URLSearchParams(location.search);
  if (q.get('ws') && list.some(w => w.id === q.get('ws'))) sel.value = q.get('ws');
  sel.onchange = () => openWs(sel.value);
  if (list.length) await openWs(sel.value);
  for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => setTab(b.dataset.tab);
  if (q.get('ws') && S.sum) {
    const h = q.get('hero') && S.sum.actions[q.get('hero')] ? q.get('hero') : S.hero;
    const a = Object.keys(S.sum.actions[h] || {}).find(k => (S.sum.actions[h][k].sheet || k) === q.get('sheet') || k === q.get('sheet'));
    if (a) select(h, a);
    const tabq = ['takes', 'clean', 'seq', 'view'].includes(q.get('tab')) ? 'frames' : q.get('tab');
    if (tabq && document.querySelector(`#tabs button[data-tab="${tabq}"]`)) setTab(tabq);
    history.replaceState(null, '', location.pathname);
  }
  $('#splitAll').onclick = async () => {
    const todo = Object.keys(S.sum.clips).filter(c => S.sum.heroes && Object.keys(S.sum.heroes).some(h => (S.sum.clips[c].heroes || Object.keys(S.sum.heroes)).includes(h)));
    const missing = todo.filter(c => Object.keys(S.sum.board).some(h => Object.values(S.sum.board[h]).some(a => a.takes.includes(c) && !a.split.includes(c))));
    if (!missing.length) return toast('Mọi clip đã tách.', 'ok');
    await post('split', { ws: S.ws, clips: missing }); toast(`Đã xếp ${missing.length} clip để tách.`, 'warn');
  };
  $('#helpBtn').onclick = () => $('#help').classList.remove('hidden');
  $('#helpClose').onclick = () => $('#help').classList.add('hidden');
  $('#legacyBtn').onclick = async () => {
    const p = await (await fetch('api/ping')).json();
    if (p.legacy_built) location.href = 'legacy.html';
    else { await fetch('api/legacy/build', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); toast('Đang dựng dữ liệu trang cũ (lần đầu ~80 s), xong sẽ tự mở.', 'warn'); }
  };
  document.addEventListener('keydown', onKey);
  pollJobs();
  requestAnimationFrame(tick);
}
function localStorageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
async function openWs(id) {
  S.ws = id; S.infos = {}; S.strips = {}; localStorageSet('ft.ws', id);
  await refreshSummary();
  const heroes = Object.keys(S.sum.actions);
  S.hero = heroes[0]; S.action = Object.keys(S.sum.actions[S.hero])[0];
  select(S.hero, S.action);
}
async function refreshSummary() { S.sum = await api('ws', { ws: S.ws }); renderBoard(); }
function renderBoard() {
  const b = $('#board'); b.innerHTML = '';
  const acts = [...new Set(Object.values(S.sum.actions).flatMap(a => Object.keys(a)))];
  const t = el('table', {}, el('tr', {}, el('th'), acts.map(a => el('th', {}, ACT_LABEL[a] || a))));
  for (const h of Object.keys(S.sum.actions)) {
    const tr = el('tr', {}, el('td', { class: 'h', title: S.sum.heroes[h].asset }, h));
    for (const a of acts) {
      const st = S.sum.board[h][a];
      if (!st) { tr.append(el('td')); continue; }
      const lab = { new: '–', split: 'tách', edited: 'dọn', sequenced: `${st.frames} kh`, exported: 'xuất' }[st.stage];
      tr.append(el('td', {}, el('span', { class: `st ${st.stage} ${h === S.hero && a === S.action ? 'sel' : ''}`, title: `${st.sheet}\ntake chọn: ${st.pick}\nđã tách: ${st.split.join(', ') || '-'}`, onclick: () => select(h, a) }, lab)));
    }
    t.append(tr);
  }
  b.append(t);
}
function select(h, a) {
  S.hero = h; S.action = a; S.seq = null; S.fr.clip = null; S.fr.cur = 0; S.view.i = 0;
  $('#cur').textContent = `${h} · ${ACT_LABEL[a] || a} → ${act().sheet}`;
  renderBoard(); renderTab();
}
function setTab(t) { S.tab = t; for (const b of document.querySelectorAll('#tabs button')) b.classList.toggle('on', b.dataset.tab === t); for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.id === 'pane-' + t); renderTab(); }
function renderTab() { if (!S.sum) return; ({ frames: renderFrames, export: renderExport })[S.tab](); }

// ---------------------------------------------------------------------------------------------------------- 5 export
function exportLog(t) { const l = $('#exportLog'); if (l) l.textContent = t + '\n' + l.textContent; }
async function renderExport() {
  const p = $('#pane-export'); p.innerHTML = '';
  const h = S.hero, hc = S.sum.heroes[h];
  const cw = el('input', { type: 'number', value: hc.cell[0] }), ch = el('input', { type: 'number', value: hc.cell[1] }), body = el('input', { type: 'number', value: hc.body_2x });
  const shadow = el('input', { type: 'checkbox', checked: hc.shadow !== false });
  const assetIn = el('input', { type: 'text', value: hc.asset, style: 'width:420px' });
  p.append(el('div', { class: 'card' }, el('b', {}, `Thiết lập ${h}`),
    el('div', { class: 'row' }, 'Canvas @1x', cw, '×', ch, 'Thân @2x', body, 'px', el('label', {}, shadow, 'bóng dưới chân'),
      el('button', { onclick: async () => { await post('config', { ws: S.ws, hero: h, heroPatch: { cell: [+cw.value, +ch.value], body_2x: +body.value, shadow: shadow.checked } }); await refreshSummary(); toast('Đã lưu thiết lập.', 'ok'); renderExport(); } }, 'Lưu')),
    el('div', { class: 'muted' }, `Asset: ${hc.asset}. Lần xuất đầu tiên của một asset chốt canvas và cỡ thân cho MỌI động tác: kiểm tra canvas trước. ${hc.note || ''}`)));
  const fitBox = el('div', { class: 'card' }, el('b', {}, 'Canvas và cỡ thân'), el('div', { class: 'muted' }, 'đang đo…'));
  p.append(fitBox);
  const acts = Object.keys(S.sum.actions[h]).filter(a => S.sum.board[h][a].frames > 0);
  const checks = acts.map(a => el('input', { type: 'checkbox', checked: true, 'data-a': a }));
  p.append(el('div', { class: 'card' }, el('b', {}, 'Xuất sheet'),
    el('div', { class: 'row' }, acts.length ? acts.map((a, i) => el('label', {}, checks[i], `${ACT_LABEL[a] || a} → ${S.sum.actions[h][a].sheet}`)) : el('span', { class: 'muted' }, 'Chưa có động tác nào đã chọn khung.')),
    el('div', { class: 'row' }, 'Thư mục asset đích', assetIn, el('span', { class: 'muted' }, '(đổi sang thư mục khác để xuất thử)')),
    el('div', { class: 'row' }, el('button', { class: 'primary', disabled: !acts.length, onclick: async () => {
      const sel = checks.filter(c => c.checked).map(c => c.dataset.a); if (!sel.length) return;
      const body = { ws: S.ws, hero: h, actions: sel, asset: assetIn.value !== hc.asset ? assetIn.value : null };
      let r;
      try { r = await post('export', body); }
      catch (e) {
        if (!e.data || !e.data.confirm) return exportLog('LỖI: ' + e.message);
        if (!confirm(`Các sheet sau đã có trong asset và KHÔNG được xuất từ workspace này (có thể là bản đã duyệt):\n${e.data.confirm.join('\n')}\n\nGhi đè?`)) return exportLog('Đã hủy: không ghi đè ' + e.data.confirm.join(', '));
        r = await post('export', { ...body, force: true });
      }
      toast('Đang xuất…', 'warn'); exportLog(`xếp việc xuất ${sel.join(', ')} (job ${r.job})`);
    } }, 'Xuất (một động tác một lần trước, vòng lặp sau)')),
    el('div', { id: 'exportLog', class: 'log' }, '')));
  try {
    const [fit, bd] = await Promise.all([api('fit', { ws: S.ws, hero: h }), api('body', { ws: S.ws, hero: h })]);
    fitBox.innerHTML = '';
    const big = fit.suggest[0] > fit.cell[0] || fit.suggest[1] > fit.cell[1];
    fitBox.append(el('b', {}, 'Canvas và cỡ thân'), el('div', {}, `Hệ số thu phóng của hero: ×${fit.scale} (thân trong clip → ${hc.body_2x}px @2x).`),
      el('table', { class: 'grid' }, el('tr', {}, el('th', {}, 'Động tác'), el('th', {}, 'Cần canvas @1x'), el('th', {}, 'Vừa?'), el('th', {}, 'Cỡ thân khung đầu so với trung vị')),
        Object.keys(S.sum.actions[h]).filter(a => fit.per_action[a] || bd.actions[a]).map(a => el('tr', {}, el('td', {}, ACT_LABEL[a] || a),
          el('td', {}, fit.per_action[a] ? `${fit.per_action[a].w}×${fit.per_action[a].h}` : '-'),
          el('td', { class: fit.per_action[a]?.fits ? 'ok' : 'bad' }, fit.per_action[a] ? (fit.per_action[a].fits ? 'vừa' : 'không vừa') : '-'),
          el('td', { class: bd.actions[a]?.ok ? 'ok' : 'warn' }, bd.actions[a] ? `×${bd.actions[a].vs_median} (cao ${bd.actions[a].height}px)` : '-')))),
      big ? el('div', { class: 'row' }, el('span', { class: 'bad' }, `Canvas ${fit.cell.join('×')} không đủ: cần ${fit.suggest.join('×')}.`),
        el('button', { onclick: async () => { await post('config', { ws: S.ws, hero: h, heroPatch: { cell: fit.suggest } }); await refreshSummary(); renderExport(); } }, 'Dùng canvas gợi ý')) : el('div', { class: 'ok' }, `Mọi động tác vừa canvas ${fit.cell.join('×')}.`),
      el('div', { class: 'muted' }, 'Cỡ thân lệch quá 4% sẽ bị video_to_sheet co giãn theo cỡ thân của lần xuất đầu.'));
  } catch (e) { fitBox.append(el('div', { class: 'bad' }, String(e.message || e))); }
}

// ---------------------------------------------------------------------------------------------------------- frames: one screen
// Left: a grid of EVERY source frame of the chosen take (keep / drop, ms, flags, hit). Right: live preview of the whole chosen sequence
// and the editor of the selected frame. The page's S.seq is the truth: structural changes are saved at once (commitSeq), typed ms with a short debounce.
let viewItems = [];
let frTok = 0;
const imgCache = new Map();
const cachedImg = src => { if (!imgCache.has(src)) imgCache.set(src, loadImg(src)); return imgCache.get(src); };
const gridEl = () => $('#frGrid');
const thumbs = () => [...(gridEl()?.children || [])];
const segIdx = clip => (S.seq ? S.seq.segments.findIndex(s => s.clip === clip) : -1);
const curSeg = () => { const i = segIdx(S.fr.clip); return i < 0 ? null : S.seq.segments[i]; };
function segOf(clip) {
  if (!S.seq) S.seq = { loop: !!act().loop, segments: [], hit: null };
  let i = segIdx(clip);
  if (i < 0) { S.seq.segments.push({ clip, keep: [], ms: [], dx: 0, dy: 0 }); i = S.seq.segments.length - 1; }
  return i;
}
let saveTimer = null;                      // hero, action and the sequence are captured when the save is scheduled, so switching hero within 400 ms cannot write to the wrong file
function saveSeq() {
  const ws = S.ws, hero = S.hero, action = S.action, data = S.seq; if (!data) return;
  clearTimeout(saveTimer); saveTimer = setTimeout(async () => { await post('seq', { ws, hero, action, data }); if (S.ws === ws && S.hero === hero) refreshSummary(); }, 400);
}
async function commitSeq() {
  await post('seq', { ws: S.ws, hero: S.hero, action: S.action, data: S.seq });
  refreshSummary(); paintGrid(); paintStats(); refreshPreview();
}
function rekeep(si, keep) {
  // change the kept frames of a segment; durations and the hit follow their source frame
  const sq = S.seq, s = sq.segments[si];
  const old = Object.fromEntries(s.keep.map((f, i) => [f, s.ms[i]]));
  const hitF = sq.hit && sq.hit.seg === si ? s.keep[sq.hit.k] : undefined;
  s.keep = [...new Set(keep)].sort((x, y) => x - y);
  s.ms = s.keep.map(f => old[f] || s.ms[0] || 83);
  if (hitF !== undefined) { const k = s.keep.indexOf(hitF); sq.hit = k >= 0 ? { seg: si, k } : null; }
}
function setKeep(clip, keep) {
  const si = segOf(clip); rekeep(si, keep);
  const sq = S.seq;
  if (!sq.segments[si].keep.length && sq.segments.length > 1) {     // an empty extra segment is dropped
    sq.segments.splice(si, 1);
    if (sq.hit) sq.hit = sq.hit.seg === si ? null : sq.hit.seg > si ? { ...sq.hit, seg: sq.hit.seg - 1 } : sq.hit;
  }
  return commitSeq();
}
const keptOf = clip => { const s = S.seq && S.seq.segments.find(x => x.clip === clip); return s ? s.keep : []; };
const toggleKeep = f => { const k = keptOf(S.fr.clip); return setKeep(S.fr.clip, k.includes(f) ? k.filter(x => x !== f) : [...k, f]); };
function toggleHit() {
  const F = S.fr, si = segIdx(F.clip), s = si < 0 ? null : S.seq.segments[si], i = s ? s.keep.indexOf(F.cur) : -1;
  if (i < 0) return toast('Khung va chạm phải là khung đang giữ.', 'warn');
  S.seq.hit = (S.seq.hit && S.seq.hit.seg === si && S.seq.hit.k === i) ? null : { seg: si, k: i };
  commitSeq();
}
function trimTo(idx) {
  let n = 0; for (const s of S.seq.segments) { const room = Math.max(0, idx + 1 - n); n += s.keep.length; if (s.keep.length > room) { s.keep = s.keep.slice(0, room); s.ms = s.ms.slice(0, room); } }
  S.seq.segments = S.seq.segments.filter(s => s.keep.length || S.seq.segments.length === 1); S.seq.hit = null; commitSeq();
}

async function renderFrames() {
  const p = $('#pane-frames'), F = S.fr, tok = ++frTok;
  if (!S.seq) {                                                  // guard: a slower render of another hero must never set (and later save) this hero's sequence
    const h = S.hero, a = S.action, sq = await api('seq', { ws: S.ws, hero: h, action: a });
    if (tok !== frTok || h !== S.hero || a !== S.action) return;
    S.seq = sq;
  }
  const takes = act().takes, split = splitTakes();
  if (!F.clip || !split.includes(F.clip)) F.clip = (S.seq ? S.seq.segments.map(x => x.clip) : []).find(c => split.includes(c)) || (split.includes(act().pick) ? act().pick : split[0]) || null;
  p.innerHTML = '';
  // ---- bar 1: takes, zoom, flag filter
  const bar1 = el('div', { class: 'bar' });
  bar1.append(el('b', {}, 'Take'));
  for (const c of takes) {
    const ok = split.includes(c), used = keptOf(c).length;
    bar1.append(el('button', { class: `chip ${c === F.clip ? 'on' : ''} ${ok ? '' : 'dim'}`, title: ok ? `${c}${c === act().pick ? ' (take chính)' : ''}${used ? `\n${used} khung đang giữ` : ''}` : 'Chưa tách: bấm để tách',
      onclick: async () => {
        if (ok) { F.clip = c; F.cur = 0; F.edits = null; renderFrames(); }
        else { await post('split', { ws: S.ws, clips: [c] }); toast(`Đã xếp tách ${c}`, 'warn'); }
      } }, c, c === act().pick ? ' ★' : '', ok ? '' : ' (tách)', used ? el('span', { class: 'cnt' }, used) : ''));
  }
  if (F.clip && F.clip !== act().pick) bar1.append(el('button', { title: 'Đặt take này làm take chính của động tác (không đổi chuỗi khung)', onclick: async () => { await post('config', { ws: S.ws, hero: S.hero, action: S.action, pick: F.clip }); await refreshSummary(); renderFrames(); } }, '★ làm take chính'));
  bar1.append(el('span', { class: 'grow' }),
    el('label', { class: 'muted' }, 'Cỡ hình ', el('input', { type: 'range', min: 56, max: 240, value: F.size, oninput: e => { F.size = +e.target.value; sizeGrid(); } })),
    el('label', {}, el('input', { type: 'checkbox', checked: F.onlyFlag, onchange: e => { F.onlyFlag = e.target.checked; paintGrid(); } }), 'chỉ làm nổi khung nghi ngờ'),
    el('span', { id: 'flagInfo', class: 'muted' }));
  p.append(bar1);
  if (!F.clip) { p.append(el('p', { class: 'muted', style: 'padding:12px' }, 'Chưa có take nào đã tách. Bấm tên một take ở trên để tách (cần ffmpeg).')); return; }
  const inf = await info(S.hero, F.clip);
  if (tok !== frTok) return;
  F.edits = await api('edits', { ws: S.ws, hero: S.hero, clip: F.clip });
  F.opKeys = new Set(Object.keys(F.edits.ops || {}));
  F.cur = Math.min(F.cur, inf.frames - 1); F.over = {};
  if (inf.stale) p.append(el('p', { class: 'bad', style: 'padding:0 12px' }, 'Clip này được tách với thông số lưới khác: tách lại trước khi dọn (thao tác cũ sẽ lệch).'));
  // ---- bar 2: the sequence
  const msAll = el('input', { type: 'number', value: 83, min: 10, title: 'ms mỗi khung' }), every = el('input', { type: 'number', value: 2, min: 1, title: 'giữ 1 khung trong N khung' });
  const seamOut = el('span', { id: 'seamOut', class: 'muted' });
  const loopLbl = el('label', {}, el('input', { type: 'checkbox', checked: !!(S.seq && S.seq.loop), onchange: e => { segOf(F.clip); S.seq.loop = e.target.checked; commitSeq(); } }), 'lặp vòng');
  const evenMs = ms => { if (!S.seq) return; S.seq.segments.forEach(s => { s.ms = s.keep.map(() => ms); }); commitSeq(); };
  p.append(el('div', { class: 'bar' },
    el('b', { id: 'seqStat' }), loopLbl,
    el('button', { class: 'primary', id: 'autoBtn', title: 'Code chọn khung và nhịp: bỏ đầu / đuôi đứng yên, lấy khung cách đều theo chuyển động của thân, tránh khung nghi ngờ, tìm chu kỳ cho run, đoán khung va chạm. Ghi đè chuỗi đang có; sửa tiếp trong lưới.',
      onclick: async () => {
        if (S.seq && S.seq.segments.some(x => x.keep.length) && !confirm('Thay chuỗi khung đang có bằng chuỗi tự chọn?')) return;
        const b = $('#autoBtn'); b.disabled = true; b.textContent = 'đang tính…';
        try {
          const r = await api('autoseq', { ws: S.ws, hero: S.hero, action: S.action, clip: F.clip });
          S.seq = r.seq; await commitSeq();
          $('#autoNote').replaceChildren(...r.notes.map(n => el('div', {}, '• ' + n)));
          const first = r.seq.segments[0].keep[0]; if (first !== undefined) selectFrame(first);
        } catch (e) { toast('Không tự chọn được: ' + e.message, 'bad'); }
        b.disabled = false; b.textContent = 'Tự chọn khung';
      } }, 'Tự chọn khung'),
    el('span', { class: 'sep' }), 'Giữ 1 trong', every, el('button', { onclick: () => { const k = []; for (let f = 0; f < inf.frames; f += Math.max(1, +every.value)) k.push(f); setKeep(F.clip, k); } }, 'Áp'),
    el('button', { onclick: () => setKeep(F.clip, [...Array(inf.frames).keys()]) }, 'Giữ hết'), el('button', { onclick: () => setKeep(F.clip, []) }, 'Bỏ hết'),
    el('span', { class: 'sep' }), 'Thời gian đều', msAll, 'ms', el('button', { onclick: () => evenMs(+msAll.value || 83) }, 'Áp'),
    [8, 10, 12, 15].map(fps => el('button', { onclick: () => evenMs(Math.round(1000 / fps)) }, `${fps} fps`)),
    el('button', { id: 'seamBtn', onclick: async () => {
      const its = (S.seq?.segments || []).flatMap(s => s.keep.map(f => [s.clip, f]));
      if (its.length < 3) return seamOut.replaceChildren('Cần ít nhất 3 khung giữ.');
      const r = await post('seam', { ws: S.ws, hero: S.hero, items: its });
      seamOut.replaceChildren(el('span', { class: r.ok ? 'ok' : 'warn' }, `nối cuối → đầu: ${r.score} (bước thường ${r.typical_step}) ${r.ok ? 'mượt' : 'có giật'} `),
        r.suggest_end_index < its.length - 1 ? el('button', { onclick: () => trimTo(r.suggest_end_index) }, `Cắt sau khung giữ thứ ${r.suggest_end_index + 1}`) : '');
    } }, 'Kiểm tra vòng lặp'), seamOut,
    el('span', { id: 'segChips', class: 'segchips' }), el('span', { id: 'hitInfo' })));
  p.append(el('div', { id: 'autoNote', class: 'note' }));
  // ---- body: grid + side
  const grid = el('div', { class: 'frgrid', id: 'frGrid' });
  const side = el('div', { class: 'frside', id: 'frSide' });
  p.append(el('div', { class: 'frbody' }, grid, side));
  buildSide(side, inf);
  const st = await strip(S.hero, F.clip, 200);
  if (tok !== frTok) return;
  F.n = st.n; F.ar = st.w / st.h;
  for (let f = 0; f < st.n; f++) {
    const pct = st.n > 1 ? (f / (st.n - 1)) * 100 : 0;
    const t = el('div', { class: 'thumb', 'data-f': f, style: `background-image:url(${st.img.src});background-size:${st.n * 100}% 100%;background-position:${pct}% 0` },
      el('span', { class: 'n' }, f), el('span', { class: 'fl' }), el('span', { class: 'op', title: 'có thao tác dọn' }),
      el('button', { class: 'kp', title: 'Giữ / bỏ khung (K)', onclick: ev => { ev.stopPropagation(); selectFrame(f, false); toggleKeep(f); } }, '✓'), el('span', { class: 'hit' }, 'HIT'),
      el('input', { type: 'number', title: 'ms', onclick: ev => ev.stopPropagation(), onchange: e => {
        const s = curSeg(); if (!s) return; const i = s.keep.indexOf(f); if (i < 0) return;
        s.ms[i] = Math.max(10, +e.target.value || 83); saveSeq(); paintStats(); refreshPreview(); } }));
    t.onclick = ev => {
      if (ev.shiftKey && F.anchor !== undefined) {                      // Shift: keep / drop the whole range from the selected frame
        const lo = Math.min(F.anchor, f), hi = Math.max(F.anchor, f), want = !keptOf(F.clip).includes(f), k = new Set(keptOf(F.clip));
        for (let x = lo; x <= hi; x++) want ? k.add(x) : k.delete(x);
        selectFrame(f, false); setKeep(F.clip, [...k]); return;
      }
      selectFrame(f);
    };
    t.ondblclick = () => { selectFrame(f); toggleKeep(f); };
    grid.append(t);
  }
  sizeGrid(); paintGrid(); paintStats();
  selectFrame(F.cur, true);
  refreshPreview();
  api('flags', { ws: S.ws, clip: F.clip, hero: S.hero }).then(fl => { if (tok === frTok) { F.flags = fl; paintGrid(); } });
}
function sizeGrid() {
  const g = gridEl(); if (!g) return; const F = S.fr;
  g.style.setProperty('--tw', F.size + 'px'); g.style.setProperty('--th', Math.round(F.size / (F.ar || 0.8)) + 'px');
}
// update classes, flags, ms of every thumb: no rebuild, so typing in a ms box is never interrupted
function paintGrid() {
  const g = gridEl(); if (!g) return; const F = S.fr, sq = S.seq;
  const si = segIdx(F.clip), s = si < 0 ? null : sq.segments[si];
  const flags = Object.fromEntries((F.flags || []).map(x => [x.f, x.flags]));
  const bad = (F.flags || []).filter(x => x.flags.length);
  const fi = $('#flagInfo');
  if (fi) fi.textContent = F.flags && F.flags.length ? (bad.length ? `${bad.length} khung nghi ngờ: ` + Object.entries(bad.flatMap(x => x.flags).reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})).map(([k, n]) => `${FLAG_LABEL[k]} ${n}`).join(', ') : 'không có khung nghi ngờ') : 'đang kiểm tra khung…';
  thumbs().forEach((t, f) => {
    const ki = s ? s.keep.indexOf(f) : -1, kept = ki >= 0, fl = flags[f] || [];
    t.classList.toggle('keep', kept); t.classList.toggle('drop', !kept); t.classList.toggle('cur', f === F.cur);
    t.classList.toggle('isHit', !!(kept && sq.hit && sq.hit.seg === si && sq.hit.k === ki));
    t.classList.toggle('flagged', fl.length > 0); t.classList.toggle('mute', F.onlyFlag && !fl.length);
    t.classList.toggle('edited', F.opKeys && F.opKeys.has(String(f)));
    t.title = `khung ${f}${fl.length ? '\n' + fl.map(k => FLAG_LABEL[k]).join(', ') : ''}`;
    const dots = t.querySelector('.fl'); const sig = fl.join(','); if (dots.dataset.sig !== sig) { dots.dataset.sig = sig; dots.replaceChildren(...fl.map(k => el('i', { class: `fl-${k}` }))); }
    const inp = t.querySelector('input'); if (kept && document.activeElement !== inp) inp.value = s.ms[ki];
  });
}
function paintStats() {
  const sq = S.seq, F = S.fr; if (!$('#seqStat')) return;
  const segs = sq ? sq.segments : [];
  const n = segs.reduce((a, s) => a + s.keep.length, 0), total = segs.reduce((a, s) => a + s.ms.reduce((x, y) => x + y, 0), 0);
  $('#seqStat').textContent = `${n} khung · ${(total / 1000).toFixed(2)} s`;
  const chips = $('#segChips'); chips.replaceChildren();
  if (segs.length > 1 || (segs.length === 1 && segs[0].clip !== F.clip)) {
    chips.append(el('span', { class: 'muted' }, 'đoạn:'));
    segs.forEach((s, si) => chips.append(el('span', { class: `chip sm ${s.clip === F.clip ? 'on' : ''}`, title: 'Đoạn chạy theo thứ tự này. dx, dy: nhích đoạn cho khớp chỗ nối.' },
      el('span', { onclick: () => { F.clip = s.clip; F.cur = 0; renderFrames(); } }, `${s.clip} (${s.keep.length})`),
      el('input', { type: 'number', value: s.dx || 0, title: 'dx', onchange: e => { s.dx = +e.target.value; saveSeq(); refreshPreview(); } }),
      el('input', { type: 'number', value: s.dy || 0, title: 'dy', onchange: e => { s.dy = +e.target.value; saveSeq(); refreshPreview(); } }),
      si > 0 ? el('button', { title: 'Chạy đoạn này sớm hơn', onclick: () => { [sq.segments[si - 1], sq.segments[si]] = [sq.segments[si], sq.segments[si - 1]]; sq.hit = null; commitSeq(); } }, '←') : '',
      si < segs.length - 1 ? el('button', { title: 'Chạy đoạn này muộn hơn', onclick: () => { [sq.segments[si + 1], sq.segments[si]] = [sq.segments[si], sq.segments[si + 1]]; sq.hit = null; commitSeq(); } }, '→') : '',
      el('button', { title: 'Bỏ đoạn này', onclick: () => { sq.segments.splice(si, 1); sq.hit = null; commitSeq(); } }, '×'))));
  }
  $('#hitInfo').replaceChildren(sq && sq.hit ? el('span', { class: 'warn' }, `va chạm: đoạn ${sq.hit.seg + 1}, khung giữ thứ ${sq.hit.k + 1}`) : el('span', { class: 'muted' }, 'chưa có khung va chạm (H)'));
}
function selectFrame(f, scroll = true) {
  const F = S.fr; F.cur = f; F.anchor = f;
  thumbs().forEach((t, i) => t.classList.toggle('cur', i === f));
  if (scroll) thumbs()[f]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const lab = $('#edLabel'); if (lab) lab.textContent = `Khung ${f}${keptOf(F.clip).includes(f) ? ' · đang giữ' : ''}`;
  paintTools(); drawEditor();
}
function nextFlag() {
  const F = S.fr; const fl = (F.flags || []).filter(x => x.flags.length).map(x => x.f); if (!fl.length) return;
  selectFrame(fl.find(f => f > F.cur) ?? fl[0]);
}
const gridCols = () => { const g = gridEl(); return g ? Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length) : 1; };

// ---- side: live preview of the whole sequence + editor of the selected frame
function buildSide(side, inf) {
  const F = S.fr, V = S.view, hcfg = S.sum.heroes[S.hero];
  const tool = (id, label, k) => el('button', { class: 'tl', 'data-tool': id, title: `${label} (${k})`, onclick: () => { F.tool = id; paintTools(); } }, label, el('kbd', {}, k));
  const dn = F.edits.denoise || {};
  const specks = el('input', { type: 'number', min: 0, value: dn.specks || 0 }), pink = el('input', { type: 'checkbox', checked: !!dn.pink }), trail = el('input', { type: 'checkbox', checked: !!dn.trail });
  const val = () => ({ specks: +specks.value || 0, pink: pink.checked, trail: trail.checked });
  const copyN = el('input', { type: 'number', min: 1, value: 3 });
  const scales = [['src', 'nguồn'], ['game2', `game @2x (thân ${hcfg.body_2x}px)`], ['game1', 'game @1x ×3'], ['px60', 'thân 60 px ×3']];
  const bgs = [['checker', 'ca-rô'], ['dark', 'tối'], ['light', 'sáng'], ['green', 'cỏ'], ['magenta', 'magenta']];
  side.append(
    el('div', { class: 'card' },
      el('div', { class: 'row tight' }, el('b', {}, 'Xem trước'),
        el('button', { id: 'playBtn', onclick: () => { V.playing = !V.playing; $('#playBtn').textContent = V.playing ? '⏸' : '▶'; }, title: 'Chạy / dừng (Space)' }, V.playing ? '⏸' : '▶'),
        el('select', { onchange: e => { V.scale = e.target.value; refreshPreview(); } }, scales.map(([v, l]) => el('option', { value: v, selected: v === V.scale }, l))),
        el('select', { onchange: e => { V.bg = e.target.value; applyBg(); } }, bgs.map(([v, l]) => el('option', { value: v, selected: v === V.bg }, l))),
        el('label', { title: 'Hiện khung trước mờ 30%: kiểm tra chỗ nối và dx, dy' }, el('input', { type: 'checkbox', checked: V.onion, onchange: e => { V.onion = e.target.checked; drawView(); } }), 'onion'),
        el('select', { title: 'tốc độ', onchange: e => { V.speed = +e.target.value; } }, [0.25, 0.5, 1, 2].map(v => el('option', { value: v, selected: v === V.speed }, `×${v}`)))),
      el('div', { id: 'viewWrap', class: 'viewwrap checker' }, el('canvas', { id: 'viewCv' })),
      el('div', { id: 'viewInfo', class: 'muted' }, '')),
    el('div', { class: 'card' },
      el('div', { class: 'row tight' }, el('b', { id: 'edLabel' }, 'Khung'),
        el('span', { class: 'grow' }),
        el('label', {}, el('input', { id: 'onionCk', type: 'checkbox', checked: F.onion, onchange: e => { F.onion = e.target.checked; drawEditor(); } }), 'onion (O)'),
        el('label', {}, el('input', { type: 'checkbox', checked: F.raw, onchange: e => { F.raw = e.target.checked; drawEditor(); } }), 'bản gốc')),
      el('div', { class: 'row tight' }, tool('brush', 'Cọ', 'B'), tool('lasso', 'Vòng', 'L'), tool('erase', 'Mảnh', 'E'), tool('keep', 'Giữ mảnh', 'G'), tool('restore', 'Khôi phục', 'R')),
      el('div', { class: 'row tight' }, el('label', {}, 'Cỡ cọ', el('input', { type: 'range', min: 1, max: 40, value: F.r, oninput: ev => { F.r = +ev.target.value; } })),
        el('button', { onclick: undo, title: 'Ctrl+Z' }, '↶'), el('button', { onclick: redo, title: 'Ctrl+Y' }, '↷'),
        el('span', { id: 'opInfo', class: 'muted' }),
        el('button', { title: 'Xóa thao tác của khung này', onclick: () => mutate(ed => { delete (ed.ops || {})[String(F.cur)]; }) }, 'Xóa thao tác')),
      el('div', { class: 'row tight' }, el('button', { onclick: () => copyOps(+copyN.value), title: 'Chép thao tác của khung này sang các khung sau (vệt thừa cùng chỗ)' }, 'Chép thao tác sang'), copyN, 'khung sau'),
      el('div', { class: 'canvaswrap checker', id: 'edWrap' }, el('canvas', { id: 'edCanvas' }), el('canvas', { id: 'edOverlay', style: 'position:absolute;left:0;top:0;cursor:crosshair' })),
      el('details', {}, el('summary', {}, 'Khử nhiễu cả clip'),
        el('label', {}, 'Bỏ mảnh lẻ nhỏ hơn ', specks, ' px'), el('label', {}, pink, 'khử viền hồng còn sót'), el('label', {}, trail, 'xóa vệt chém tím nhạt'),
        el('div', { class: 'row tight' }, el('button', { class: 'primary', onclick: () => mutate(ed => { ed.denoise = val(); }) }, 'Áp cho clip này'),
          el('button', { onclick: () => batchDenoise(val(), [S.hero]) }, 'Mọi clip của hero'), el('button', { onclick: () => batchDenoise(val(), null) }, 'Cả workspace'))),
      el('div', { class: 'flagkey' }, Object.entries(FLAG_LABEL).map(([k, v]) => el('span', {}, el('i', { class: `fl-${k}` }), v)))));
  applyBg();
  const [x0, y0, x1, y1] = inf.crop, w = x1 - x0, h = y1 - y0;
  const aw = Math.max(260, (side.clientWidth || 460) - 40), z = Math.max(1, Math.min(4, aw / w, 380 / h));
  const cv = $('#edCanvas'), ov = $('#edOverlay');
  for (const c of [cv, ov]) { c.width = Math.round(w * z); c.height = Math.round(h * z); }
  F.zoom = z; F.crop = inf.crop;
  bindEditor(ov);
}
function applyBg() { const w = $('#viewWrap'); if (!w) return; const b = S.view.bg; w.classList.toggle('checker', b === 'checker'); w.style.background = { dark: '#1a1c22', light: '#e9e6dc', magenta: '#ff00ff', green: '#3c5a3c' }[b] || ''; }
function paintTools() {
  const F = S.fr;
  for (const b of document.querySelectorAll('#frSide .tl')) b.classList.toggle('on', b.dataset.tool === F.tool);
  const o = $('#opInfo'); if (o) o.textContent = `${((F.edits?.ops || {})[String(F.cur)] || []).length} thao tác`;
}
let edToken = 0;
async function drawEditor() {
  const F = S.fr, cv = $('#edCanvas'); if (!cv || !F.clip) return;
  const tok = ++edToken, n = F.n || (await info(S.hero, F.clip)).frames;
  const ctx = cv.getContext('2d'), z = F.zoom;
  const imgs = await Promise.all([loadImg(frameUrl(S.hero, F.clip, F.cur, F.raw)),
    F.onion && F.cur > 0 ? loadImg(frameUrl(S.hero, F.clip, F.cur - 1)) : null, F.onion && F.cur < n - 1 ? loadImg(frameUrl(S.hero, F.clip, F.cur + 1)) : null]);
  if (tok !== edToken) return;
  ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false;
  if (imgs[1]) { ctx.globalAlpha = 0.25; ctx.drawImage(imgs[1], 0, 0, imgs[1].width * z, imgs[1].height * z); }
  if (imgs[2]) { ctx.globalAlpha = 0.25; ctx.drawImage(imgs[2], 0, 0, imgs[2].width * z, imgs[2].height * z); }
  ctx.globalAlpha = 1; ctx.drawImage(imgs[0], 0, 0, imgs[0].width * z, imgs[0].height * z);
}
function bindEditor(ov) {
  const C = S.fr; const ctx = ov.getContext('2d'); let pts = null;
  const toWin = ev => { const r = ov.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) / C.zoom + C.crop[0]), Math.round((ev.clientY - r.top) / C.zoom + C.crop[1])]; };
  const toCv = p => [(p[0] - C.crop[0]) * C.zoom, (p[1] - C.crop[1]) * C.zoom];
  const drawLive = cur => {
    ctx.clearRect(0, 0, ov.width, ov.height);
    if (cur && (C.tool === 'brush' || C.tool === 'restore')) { ctx.strokeStyle = C.tool === 'restore' ? '#44c27a' : '#ef5b5b'; ctx.beginPath(); const c = toCv(cur); ctx.arc(c[0], c[1], C.r * C.zoom, 0, 7); ctx.stroke(); }
    if (!pts || pts.length < 1) return;
    ctx.strokeStyle = C.tool === 'restore' ? '#44c27a' : '#ef5b5b'; ctx.fillStyle = 'rgba(239,91,91,.25)';
    ctx.lineWidth = (C.tool === 'lasso') ? 1.5 : 2 * C.r * C.zoom; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((p, i) => { const c = toCv(p); i ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1]); });
    if (C.tool === 'lasso') { ctx.closePath(); ctx.fill(); }
    ctx.stroke(); ctx.lineWidth = 1;
  };
  ov.onmousedown = ev => {
    const p = toWin(ev);
    if (C.tool === 'erase' || C.tool === 'keep') return addOp({ op: 'piece', x: p[0], y: p[1], mode: C.tool === 'keep' ? 'keep' : 'erase' });
    pts = [p]; drawLive(p);
  };
  ov.onmousemove = ev => { const p = toWin(ev); if (pts) { const l = pts[pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 1.5) pts.push(p); } drawLive(p); };
  const end = () => {
    if (!pts) return; const ps = pts; pts = null; drawLive(null);
    if (C.tool === 'lasso') { if (ps.length >= 3) addOp({ op: 'lasso', pts: ps, mode: 'erase' }); }
    else addOp({ op: 'brush', pts: ps, r: C.r, mode: C.tool === 'restore' ? 'restore' : 'erase' });
  };
  ov.onmouseup = end; ov.onmouseleave = () => { end(); drawLive(null); };
}
function addOp(op) { const f = String(S.fr.cur); return mutate(ed => { ed.ops = ed.ops || {}; (ed.ops[f] = ed.ops[f] || []).push(op); }); }
async function copyOps(n) {
  const F = S.fr; const src = (F.edits.ops || {})[String(F.cur)]; if (!src) return toast('Khung này chưa có thao tác.', 'warn');
  await mutate(ed => { for (let f = F.cur + 1; f <= Math.min(F.n - 1, F.cur + n); f++) ed.ops[String(f)] = [...(ed.ops[String(f)] || []), ...clone(src)]; });
}
const refreshFlags = debounce(async () => { const F = S.fr; if (!F.clip) return; F.flags = await api('flags', { ws: S.ws, clip: F.clip, hero: S.hero }); paintGrid(); }, 900);
async function mutate(fn) {
  const F = S.fr, k = key(S.hero, F.clip);
  (F.hist[k] = F.hist[k] || []).push(clone(F.edits)); F.redo[k] = [];
  fn(F.edits); await saveEdits();
}
async function saveEdits() {
  const F = S.fr, was = F.opKeys || new Set(), now = new Set(Object.keys(F.edits.ops || {}));
  await post('edits', { ws: S.ws, hero: S.hero, clip: F.clip, data: F.edits });
  bump(S.hero, F.clip);
  // only the frames whose operations changed are re-fetched as single images; the big sheet stays as it was
  const changed = new Set([...was, ...now, String(F.cur)]); F.opKeys = now;
  for (const f of changed) { const t = thumbs()[+f]; if (t) t.style.cssText += `;background-image:url(${frameUrl(S.hero, F.clip, +f)});background-size:100% 100%;background-position:0 0`; }
  drawEditor(); refreshFlags(); paintGrid(); paintTools(); refreshPreview(); refreshSummary();
}
async function undo() { const F = S.fr, k = key(S.hero, F.clip); const h = F.hist[k]; if (!h || !h.length) return; (F.redo[k] = F.redo[k] || []).push(clone(F.edits)); F.edits = h.pop(); await saveEdits(); }
async function redo() { const F = S.fr, k = key(S.hero, F.clip); const r = F.redo[k]; if (!r || !r.length) return; F.hist[k].push(clone(F.edits)); F.edits = r.pop(); await saveEdits(); }
async function batchDenoise(dn, heroes) {
  const r = await post('denoise', { ws: S.ws, denoise: dn, heroes, clips: null });
  S.ver = {}; S.strips = {}; imgCache.clear(); toast(`Khử nhiễu đã áp cho ${r.count} cặp (hero, clip).`, 'ok'); renderFrames();
}

// ---- preview of the whole sequence (every kept frame of every segment, in order, with its ms)
const refreshPreview = debounce(async () => {
  const V = S.view, seq = S.seq, tok = ++V.tok || (V.tok = 1); const cv = $('#viewCv'); if (!cv) return;
  const items = [], hcfg = S.sum.heroes[S.hero];
  const missing = [];
  for (const [si, s] of (seq ? seq.segments : []).entries()) {
    let inf; try { inf = await info(S.hero, s.clip); } catch (e) { if (s.keep.length) missing.push(s.clip); continue; }     // a segment of a take that is not split here
    s.keep.forEach((f, k) => items.push({ clip: s.clip, f, ms: s.ms[k], dx: s.dx || 0, dy: s.dy || 0, inf, hit: !!(seq.hit && seq.hit.seg === si && seq.hit.k === k) }));
  }
  const imgs = await Promise.all(items.map(it => cachedImg(frameUrl(S.hero, it.clip, it.f)).catch(() => null)));
  if (V.tok !== tok || !$('#viewCv')) return;
  items.forEach((it, i) => it.img = imgs[i]);
  viewItems = items.filter(it => it.img); items.length = 0; items.push(...viewItems);
  const info_ = $('#viewInfo');
  if (!items.length) { cv.width = 200; cv.height = 60; cv.getContext('2d').clearRect(0, 0, 200, 60); if (info_) info_.textContent = 'Chưa giữ khung nào: bấm hình trong lưới (hoặc K).'; viewItems = []; return; }
  S.view.missing = missing;
  let L = 0, R = 0, U = 0, D = 0;
  for (const it of items) { const [ax, ay] = it.inf.anchor, [x0, y0, x1, y1] = it.inf.crop; L = Math.max(L, ax - x0 - it.dx); R = Math.max(R, x1 + it.dx - ax); U = Math.max(U, ay - y0 - it.dy); D = Math.max(D, y1 + it.dy - ay); }
  const bodyPx = hcfg.body_px || items[0].inf.body_px;
  const sc = { src: 1, game2: hcfg.body_2x / bodyPx, game1: hcfg.body_2x / 2 / bodyPx, px60: 60 / bodyPx }[V.scale];
  const zoom = V.scale === 'src' || V.scale === 'game2' ? 1 : 3;
  cv.width = Math.ceil((L + R) * sc * zoom) + 8; cv.height = Math.ceil((U + D) * sc * zoom) + 8;
  V.geo = { L, U, sc, zoom }; V.i = Math.min(V.i, items.length - 1);
  drawView();
}, 200);
function drawView() {
  const cv = $('#viewCv'); if (!cv || !viewItems.length || !S.view.geo) return;
  const V = S.view, { L, U, sc, zoom } = V.geo, c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.imageSmoothingEnabled = zoom === 1;
  const it = viewItems[V.i];
  const place = (q, alpha) => {
    const [ax, ay] = q.inf.anchor, [x0, y0] = q.inf.crop;
    const x = (x0 + q.dx - (ax - L)) * sc * zoom + 4, y = (y0 + q.dy - (ay - U)) * sc * zoom + 4;
    c.globalAlpha = alpha;
    if (zoom > 1) { const o = new OffscreenCanvas(Math.max(1, Math.round(q.img.width * sc)), Math.max(1, Math.round(q.img.height * sc))); o.getContext('2d').drawImage(q.img, 0, 0, o.width, o.height); c.drawImage(o, x, y, o.width * zoom, o.height * zoom); }
    else c.drawImage(q.img, x, y, q.img.width * sc, q.img.height * sc);
    c.globalAlpha = 1;
  };
  if (V.onion && viewItems.length > 1) place(viewItems[(V.i + viewItems.length - 1) % viewItems.length], 0.3);
  place(it, 1);
  if (it.hit) { c.strokeStyle = '#f2b94b'; c.lineWidth = 4; c.strokeRect(2, 2, cv.width - 4, cv.height - 4); }
  const vi = $('#viewInfo'); if (vi) vi.textContent = `khung ${V.i + 1}/${viewItems.length} (${it.clip} #${it.f}, ${it.ms} ms)` + (V.missing && V.missing.length ? `  ⚠ bỏ qua đoạn chưa tách: ${V.missing.join(', ')}` : '');
  for (const t of thumbs()) t.classList.remove('pl');
  if (it.clip === S.fr.clip) thumbs()[it.f]?.classList.add('pl');
}

// ---------------------------------------------------------------------------------------------------------- animation and keys
let lastT = performance.now(), acc = 0;
function tick(t) {
  const dt = t - lastT; lastT = t;
  if (S.tab === 'frames' && viewItems.length && S.view.playing) {
    const V = S.view; acc += dt * V.speed;
    if (acc >= viewItems[V.i].ms) { acc = 0; V.i = (V.i + 1) % viewItems.length; drawView(); }
  }
  requestAnimationFrame(tick);
}
function onKey(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || S.tab !== 'frames' || !S.fr.clip) return;
  const F = S.fr, k = e.key.toLowerCase();
  if (e.ctrlKey && k === 'z') { e.preventDefault(); return undo(); }
  if (e.ctrlKey && k === 'y') { e.preventDefault(); return redo(); }
  if (k === ' ') { e.preventDefault(); S.view.playing = !S.view.playing; const b = $('#playBtn'); if (b) b.textContent = S.view.playing ? '⏸' : '▶'; return; }
  const go = d => { e.preventDefault(); selectFrame(Math.max(0, Math.min((F.n || 1) - 1, F.cur + d))); };
  if (k === 'arrowleft') go(-1); else if (k === 'arrowright') go(1); else if (k === 'arrowup') go(-gridCols()); else if (k === 'arrowdown') go(gridCols());
  else if (k === 'k') toggleKeep(F.cur);
  else if (k === 'h') toggleHit();
  else if (k === 'n') nextFlag();
  else if (k === 'o') { F.onion = !F.onion; const c = $('#onionCk'); if (c) c.checked = F.onion; drawEditor(); }
  else if ('blegr'.includes(k) && k.length === 1) { F.tool = { b: 'brush', l: 'lasso', e: 'erase', g: 'keep', r: 'restore' }[k]; paintTools(); }
  else if (k === '[') F.r = Math.max(1, F.r - 1); else if (k === ']') F.r = Math.min(40, F.r + 1);
}
init().catch(e => toast('Không tải được: ' + e.message, 'bad'));
