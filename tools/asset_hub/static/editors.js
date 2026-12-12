// Asset Hub editors that take over the viewer: frame repair (erase, drop frames), VFX compose, "make this slot".
// Each one is a class with mount() / destroy(); app.js opens them as viewer tabs.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const file = (rel, v) => "/file/" + rel.split("/").map(encodeURIComponent).join("/") + (v ? `?v=${Math.round(v)}` : "");
const loadImg = (src) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });

// ------------------------------------------------------------------ frame repair

export class FrameEditor {
  constructor(ctx, charPath, sheet) {
    Object.assign(this, { ctx, charPath, sheet });
    this.i = 0; this.tool = "brush"; this.radius = 10; this.onion = false; this.marks = new Set();
    this.undo = []; this.dirty = new Set(); this.alive = true;
  }
  async mount(stage, ctrl, side) {
    Object.assign(this, { stage, ctrl, side });
    const { api, toast } = this.ctx;
    this.info = await api(`/api/sheet?path=${encodeURIComponent(this.charPath)}&sheet=${encodeURIComponent(this.sheet)}`);
    if (!this.info.editable) {
      stage.innerHTML = `<div class="ed-msg">${esc(this.info.reason)}</div>`;
      ctrl.innerHTML = "";
      side.innerHTML = `<p>${esc(this.info.reason)}</p>` + (this.ctx.tuner ? `<button id="edTune">✎ Mở trong Frame Tuner</button><small class="muted">Tab Dọn khung: tẩy từng khung. Tab Chọn khung: bỏ khung lỗi. Rồi Xuất lại.</small>` : "");
      if ($("#edTune")) $("#edTune").onclick = () => this.ctx.openTuner("clean");
      return;
    }
    const imgs = await Promise.all(this.info.frames_2x.map((f) => loadImg(file(f, this.info.mtime))));
    this.w = imgs[0].naturalWidth; this.h = imgs[0].naturalHeight;
    this.frames = imgs.map((im) => { const c = document.createElement("canvas"); c.width = this.w; c.height = this.h; c.getContext("2d").drawImage(im, 0, 0); return c; });
    stage.innerHTML = `<canvas class="ed-canvas"></canvas>`;
    this.cv = $("canvas", stage); this.g = this.cv.getContext("2d");
    side.innerHTML = `
      <div class="ed-tools"><button data-tool="brush" title="B">🖌 Cọ tẩy</button><button data-tool="lasso" title="L">➰ Lasso tẩy</button></div>
      <label class="ed-row">Cỡ cọ <input type="range" id="edRad" min="2" max="60" value="${this.radius}"> <span id="edRadV">${this.radius}</span></label>
      <label class="ed-row"><input type="checkbox" id="edOnion"> Hiện mờ khung trước (onion)</label>
      <button id="edUndo">↶ Hoàn tác (Ctrl+Z)</button>
      <button id="edMark">✕ Đánh dấu xoá khung này (D)</button>
      <div class="muted" id="edStat"></div>
      <div class="del-box"><button id="edSave" class="primary">Lưu thay đổi</button>
      ${this.info.backup ? `<button id="edRestore">Khôi phục bản gốc</button>` : ""}
      <small class="muted">Lưu ghi đè khung @2x, dựng lại @1x, sheet.png, preview.gif${this.info.fx.length ? `. Sheet có lớp fx khớp từng khung (${esc(this.info.fx.join(", "))}): chỉ tẩy, không xoá khung` : ""}. Lần lưu đầu giữ bản gốc trong .work/hub_edits/.</small></div>
      <small class="muted">Phím: ← → đổi khung, B cọ, L lasso, [ ] cỡ cọ, D đánh dấu xoá.</small>`;
    ctrl.innerHTML = `<div class="ed-strip" id="edStrip">${this.frames.map((_, k) => `<button data-k="${k}" class="ed-th"><canvas width="${Math.round(this.w / 4)}" height="${Math.round(this.h / 4)}"></canvas><span>${k + 1}${this.info.hit === k + 1 ? " ⚡" : ""}</span></button>`).join("")}</div>`;
    $$("#edStrip .ed-th").forEach((b) => (b.onclick = () => this.go(+b.dataset.k)));
    $$("[data-tool]", side).forEach((b) => (b.onclick = () => this.setTool(b.dataset.tool)));
    $("#edRad").oninput = (e) => { this.radius = +e.target.value; $("#edRadV").textContent = this.radius; };
    $("#edOnion").onchange = (e) => { this.onion = e.target.checked; this.draw(); };
    $("#edUndo").onclick = () => this.undoOne();
    $("#edMark").onclick = () => this.toggleMark();
    $("#edSave").onclick = () => this.save();
    if ($("#edRestore")) $("#edRestore").onclick = async () => {
      try { await api("/api/sheet/restore", { path: this.charPath, sheet: this.sheet }); toast("Đã khôi phục bản gốc"); this.ctx.done(); } catch (e) { toast(e.message, true); }
    };
    this.bindPointer();
    this.onKey = (e) => {
      if (!this.alive || e.target.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") this.go(this.i - 1);
      else if (e.key === "ArrowRight") this.go(this.i + 1);
      else if (e.key === "b" || e.key === "B") this.setTool("brush");
      else if (e.key === "l" || e.key === "L") this.setTool("lasso");
      else if (e.key === "d" || e.key === "D") this.toggleMark();
      else if (e.key === "[") { this.radius = Math.max(2, this.radius - 2); $("#edRad").value = this.radius; $("#edRadV").textContent = this.radius; }
      else if (e.key === "]") { this.radius = Math.min(60, this.radius + 2); $("#edRad").value = this.radius; $("#edRadV").textContent = this.radius; }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); this.undoOne(); }
      else return;
      e.stopPropagation();
    };
    document.addEventListener("keydown", this.onKey, true);
    this.setTool("brush");
    this.frames.forEach((_, k) => this.thumb(k));
    this.go(0);
  }
  setTool(t) { this.tool = t; $$("[data-tool]", this.side).forEach((b) => b.classList.toggle("on", b.dataset.tool === t)); }
  scale() { const r = this.stage.getBoundingClientRect(); return Math.max(0.2, Math.min((r.width - 24) / this.w, (r.height - 24) / this.h, 4)); }
  go(k) {
    this.i = (k + this.frames.length) % this.frames.length;
    $$("#edStrip .ed-th").forEach((b) => b.classList.toggle("on", +b.dataset.k === this.i));
    $(`#edStrip .ed-th[data-k="${this.i}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.draw();
  }
  draw(cursor) {
    const s = this.scale(); this.s = s;
    const W = Math.round(this.w * s), H = Math.round(this.h * s);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const g = this.g; g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = s < 1;
    if (this.onion && this.i > 0) { g.globalAlpha = 0.25; g.drawImage(this.frames[this.i - 1], 0, 0, W, H); g.globalAlpha = 1; }
    g.drawImage(this.frames[this.i], 0, 0, W, H);
    if (this.marks.has(this.i)) { g.fillStyle = "rgba(255,80,80,.25)"; g.fillRect(0, 0, W, H); g.strokeStyle = "#ff6b6b"; g.lineWidth = 3; g.strokeRect(1, 1, W - 2, H - 2); }
    if (this.lasso?.length > 1) { g.strokeStyle = "#7aa2ff"; g.lineWidth = 1.5; g.beginPath(); this.lasso.forEach(([x, y], n) => (n ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.stroke(); }
    if (cursor && this.tool === "brush") { g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1; g.beginPath(); g.arc(cursor[0] * s, cursor[1] * s, this.radius, 0, 7); g.stroke(); }
    $("#edStat").textContent = `Khung ${this.i + 1}/${this.frames.length} · đã sửa ${this.dirty.size} · đánh dấu xoá ${this.marks.size}`;
  }
  thumb(k) {
    const c = $(`#edStrip .ed-th[data-k="${k}"] canvas`); if (!c) return;
    const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); g.drawImage(this.frames[k], 0, 0, c.width, c.height);
    c.parentElement.classList.toggle("marked", this.marks.has(k)); c.parentElement.classList.toggle("dirty", this.dirty.has(k));
  }
  pos(e) { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) / this.s, (e.clientY - r.top) / this.s]; }
  snapshot() {
    const g = this.frames[this.i].getContext("2d");
    this.undo.push({ k: this.i, data: g.getImageData(0, 0, this.w, this.h), dirty: this.dirty.has(this.i) });
    if (this.undo.length > 30) this.undo.shift();
  }
  undoOne() {
    const u = this.undo.pop(); if (!u) return;
    this.frames[u.k].getContext("2d").putImageData(u.data, 0, 0);
    if (!u.dirty) this.dirty.delete(u.k);
    this.thumb(u.k); this.go(u.k);
  }
  bindPointer() {
    let down = false, last = null;
    const erase = (a, b) => {
      const g = this.frames[this.i].getContext("2d");
      g.save(); g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineJoin = "round";
      g.lineWidth = (this.radius * 2) / this.s; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + 0.01, b[1]); g.stroke(); g.restore();
    };
    this.cv.addEventListener("pointerdown", (e) => {
      down = true; this.cv.setPointerCapture(e.pointerId); this.snapshot(); last = this.pos(e);
      if (this.tool === "brush") { erase(last, last); this.dirty.add(this.i); this.draw(last); }
      else this.lasso = [last];
    });
    this.cv.addEventListener("pointermove", (e) => {
      const p = this.pos(e);
      if (down && this.tool === "brush") { erase(last, p); last = p; }
      else if (down && this.tool === "lasso") this.lasso.push(p);
      this.draw(p);
    });
    const up = () => {
      if (!down) return; down = false;
      if (this.tool === "lasso" && this.lasso?.length > 2) {
        const g = this.frames[this.i].getContext("2d");
        g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath();
        this.lasso.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.restore();
        this.dirty.add(this.i);
      } else if (this.tool === "lasso") this.undo.pop();
      this.lasso = null; this.thumb(this.i); this.draw();
    };
    this.cv.addEventListener("pointerup", up); this.cv.addEventListener("pointercancel", up);
    this.cv.addEventListener("pointerleave", () => this.draw());
  }
  toggleMark() { this.marks.has(this.i) ? this.marks.delete(this.i) : this.marks.add(this.i); this.thumb(this.i); this.draw(); }
  async save() {
    const { api, toast } = this.ctx;
    if (!this.dirty.size && !this.marks.size) return toast("Chưa có thay đổi");
    if (this.marks.size && !confirm(`Xoá ${this.marks.size} khung khỏi sheet? (bản gốc vẫn giữ trong .work/hub_edits/ để khôi phục)`)) return;
    const edits = {};
    this.dirty.forEach((k) => { if (!this.marks.has(k)) edits[k] = this.frames[k].toDataURL("image/png"); });
    $("#edSave").disabled = true; $("#edSave").textContent = "Đang lưu…";
    try {
      const r = await api("/api/sheet/save", { path: this.charPath, sheet: this.sheet, edits, delete: [...this.marks] });
      toast(`Đã lưu: sửa ${r.edited} khung, xoá ${r.deleted} khung, còn ${r.frames} khung${r.warn ? ". " + r.warn : ""}`);
      this.ctx.done();
    } catch (e) { toast(e.message, true); $("#edSave").disabled = false; $("#edSave").textContent = "Lưu thay đổi"; }
  }
  destroy() { this.alive = false; document.removeEventListener("keydown", this.onKey, true); }
}

// ------------------------------------------------------------------ vfx compose

export class FxComposer {
  constructor(ctx, charPath, sheets, preset = {}) {
    Object.assign(this, { ctx, charPath, sheets });
    this.p = { sheet: preset.sheet || sheets[0], effect: "", name: preset.name || "", x: 0, y: 0, tx: 0, ty: 0, scale: 1, start: 0, layer: "front", mirror: false, pal: "", seed: 0 };
    this.i = 0; this.playing = true; this.alive = true; this.fx = null; this.result = null;
  }
  async mount(stage, ctrl, side) {
    Object.assign(this, { stage, ctrl, side });
    const { api } = this.ctx;
    const [effects, pals] = await Promise.all([this.ctx.fxList(), api("/api/fx/palettes")]);
    this.effects = effects; this.pals = pals.palettes;
    stage.innerHTML = `<canvas class="ed-canvas"></canvas>`;
    this.cv = $("canvas", stage); this.g = this.cv.getContext("2d");
    const groups = {};
    effects.forEach((e) => (groups[e.family] ??= []).push(e));
    side.innerHTML = `
      <label class="ed-row">Sheet <select id="cxSheet">${this.sheets.map((s) => `<option ${s === this.p.sheet ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
      <label class="ed-row">Effect <select id="cxFx"><option value="">— chọn trong lib-fx —</option>${Object.keys(groups).sort().map((g) => `<optgroup label="${esc(g)}">${groups[g].map((e) => `<option value="${esc(e.id)}">${esc(e.name)} (${esc(e.id.split("/").pop())})${e.kit ? " · fxkit" : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <div id="cxFxInfo" class="muted"></div>
      <label class="ed-row">Tên fx <input id="cxName" value="${esc(this.p.name)}" placeholder="vd. hit_star"></label>
      <label class="ed-row">Bảng màu <select id="cxPal"><option value="">màu gốc</option>${this.pals.map((p) => `<option>${esc(p)}</option>`).join("")}</select></label>
      <label class="ed-row">Cỡ <input type="range" id="cxScale" min="0.3" max="2" step="0.05" value="1"> <span id="cxScaleV">1</span></label>
      <label class="ed-row">Bắt đầu ở khung <input type="number" id="cxStart" min="1" value="1"></label>
      <div class="ed-row" id="cxOld"><label><input type="radio" name="cxLayer" value="front" checked> trước thân</label><label><input type="radio" name="cxLayer" value="back"> sau thân</label><label><input type="checkbox" id="cxMirror"> lật</label></div>
      <label class="ed-row" id="cxKit" hidden>Seed <input type="number" id="cxSeed" min="0" value="0" style="width:60px"></label>
      <small class="muted">Bấm vào khung hình để đặt điểm gốc của effect${""}; với fxkit, Shift + bấm đặt hướng bắn tới. Xem nhanh dùng khung của thư viện (gần đúng); "Dựng thử" dựng đúng như khi lưu (~7 s, 0 USD).</small>
      <div class="del-box"><button id="cxTry">Dựng thử</button><button id="cxSave" class="primary">Lưu vào nhân vật</button><pre id="cxLog" hidden></pre></div>`;
    $("#cxSheet").onchange = (e) => { this.p.sheet = e.target.value; this.loadBody(); };
    $("#cxFx").onchange = (e) => this.pickFx(e.target.value);
    $("#cxName").oninput = (e) => (this.p.name = e.target.value.trim());
    $("#cxPal").onchange = (e) => (this.p.pal = e.target.value);
    $("#cxScale").oninput = (e) => { this.p.scale = +e.target.value; $("#cxScaleV").textContent = this.p.scale; this.result = null; };
    $("#cxStart").onchange = (e) => { this.p.start = Math.max(0, (+e.target.value || 1) - 1); this.userStart = true; this.result = null; };
    $$("input[name=cxLayer]", side).forEach((r) => (r.onchange = () => (this.p.layer = r.value)));
    $("#cxMirror").onchange = (e) => (this.p.mirror = e.target.checked);
    $("#cxSeed").onchange = (e) => (this.p.seed = +e.target.value || 0);
    $("#cxTry").onclick = () => this.render(false);
    $("#cxSave").onclick = () => this.render(true);
    ctrl.innerHTML = `<button id="cxPlay">⏸</button><input type="range" id="cxSeek" min="0" value="0"><span class="fno" id="cxNo"></span><span class="muted" id="cxMode"></span>`;
    $("#cxPlay").onclick = () => { this.playing = !this.playing; $("#cxPlay").textContent = this.playing ? "⏸" : "▶"; };
    $("#cxSeek").oninput = (e) => { this.playing = false; $("#cxPlay").textContent = "▶"; this.i = +e.target.value; this.draw(); };
    this.cv.addEventListener("pointerdown", (e) => {
      const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) / this.s, y = (e.clientY - r.top) / this.s;
      if (e.shiftKey) { this.p.tx = x; this.p.ty = y; } else { const dx = this.p.tx - this.p.x, dy = this.p.ty - this.p.y; this.p.x = x; this.p.y = y; this.p.tx = x + dx; this.p.ty = y + dy; }
      this.result = null; this.draw();
    });
    await this.loadBody();
    let last = performance.now();
    const tick = (now) => {
      if (!this.alive) return;
      const n = (this.result?.imgs || this.body || []).length;
      if (this.playing && n && now - last >= 1000 / this.fps) { last = now; this.i = (this.i + 1) % n; this.draw(); }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  async loadBody() {
    const info = await this.ctx.api(`/api/sheet?path=${encodeURIComponent(this.charPath)}&sheet=${encodeURIComponent(this.p.sheet)}`);
    this.body = await Promise.all(info.frames_2x.map((f) => loadImg(file(f, info.mtime))));
    this.fps = info.fps || 15; this.w = this.body[0].naturalWidth; this.h = this.body[0].naturalHeight;
    if (!this.p.x) { this.p.x = Math.round(this.w * 0.62); this.p.y = Math.round(this.h * 0.6); this.p.tx = this.p.x + 120; this.p.ty = this.p.y; }
    this.bodyHit = info.hit || 0;
    if (info.hit && !this.p.start) { this.p.start = info.hit - 1; $("#cxStart").value = info.hit; }
    $("#cxSeek").max = this.body.length - 1; this.result = null; this.i = 0; this.draw();
  }
  async pickFx(id) {
    this.p.effect = id; this.fx = null; this.result = null;
    if (!id) return this.draw();
    const e = this.effects.find((x) => x.id === id);
    if (!this.p.name || this.autoName) { this.p.name = id.split("/").pop(); $("#cxName").value = this.p.name; this.autoName = true; }
    $("#cxOld").hidden = e.kit; $("#cxKit").hidden = !e.kit;
    let d = await this.ctx.api("/api/fx/one?id=" + encodeURIComponent(id));
    if (!d.frames.length) {
      $("#cxFxInfo").textContent = "Effect chưa có khung trong thư viện: đang build (vài giây)…";
      await this.ctx.api("/api/fx/build", { id });
      d = await this.ctx.api("/api/fx/one?id=" + encodeURIComponent(id));
    }
    this.fx = { ...d, kit: e.kit, imgs: await Promise.all(d.frames.map((f) => loadImg(file(f, d.mtime)))) };
    $("#cxFxInfo").textContent = `${d.frames.length} khung @${d.fps} fps · anchor ${d.anchor_2x?.join(",")}${d.hit_frame ? " · hit " + d.hit_frame : ""}`;
    if (this.bodyHit && !this.userStart) {   // line the effect's own hit up with the body's hit frame
      const fxHitAtBody = Math.round(((d.hit_frame || 1) - 1) * this.fps / d.fps);
      this.p.start = Math.max(0, this.bodyHit - 1 - fxHitAtBody); $("#cxStart").value = this.p.start + 1;
    }
    this.draw();
  }
  draw() {
    if (!this.body) return;
    const r = this.stage.getBoundingClientRect();
    const s = Math.max(0.2, Math.min((r.width - 24) / this.w, (r.height - 24) / this.h, 3)); this.s = s;
    const W = Math.round(this.w * s), H = Math.round(this.h * s);
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    const g = this.g; g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = s < 1;
    if (this.result) {
      g.drawImage(this.result.imgs[this.i % this.result.imgs.length], 0, 0, W, H);
      $("#cxMode").textContent = "· kết quả dựng thật (nền xám là nền xem trước)";
    } else {
      const fxIm = this.fxFrame();
      if (fxIm && this.p.layer === "back" && !this.fx.kit) this.drawFx(fxIm);
      g.drawImage(this.body[this.i % this.body.length], 0, 0, W, H);
      if (fxIm && (this.p.layer === "front" || this.fx.kit)) this.drawFx(fxIm);
      g.strokeStyle = "#7aa2ff"; g.lineWidth = 1.5; g.beginPath(); g.arc(this.p.x * s, this.p.y * s, 5, 0, 7); g.stroke();
      if (this.fx?.kit) { g.beginPath(); g.moveTo(this.p.x * s, this.p.y * s); g.lineTo(this.p.tx * s, this.p.ty * s); g.stroke(); g.beginPath(); g.arc(this.p.tx * s, this.p.ty * s, 3, 0, 7); g.fill(); }
      $("#cxMode").textContent = this.fx ? "· xem nhanh (gần đúng)" : "· chọn một effect";
    }
    $("#cxSeek").value = this.i; $("#cxNo").textContent = `${this.i + 1}/${(this.result?.imgs || this.body).length}`;
  }
  fxFrame() {
    if (!this.fx) return null;
    const j = Math.floor((this.i - this.p.start) * this.fx.fps / this.fps);
    return j >= 0 && j < this.fx.imgs.length ? this.fx.imgs[j] : null;
  }
  drawFx(im) {
    const g = this.g, s = this.s, [ax, ay] = this.fx.anchor_2x || [im.naturalWidth / 2, im.naturalHeight / 2];
    g.save(); g.translate(this.p.x * s, this.p.y * s);
    if (this.fx.kit) g.rotate(Math.atan2(this.p.ty - this.p.y, this.p.tx - this.p.x));
    if (this.p.mirror && !this.fx.kit) g.scale(-1, 1);
    g.scale(this.p.scale * s, this.p.scale * s); g.drawImage(im, -ax, -ay); g.restore();
  }
  async render(save) {
    const { api, toast } = this.ctx;
    if (!this.p.effect) return toast("Chọn một effect trước", true);
    if (!/^[a-z0-9_]{1,40}$/.test(this.p.name)) return toast("Tên fx: chữ thường, số, gạch dưới", true);
    const btn = save ? $("#cxSave") : $("#cxTry"); const label = btn.textContent;
    btn.disabled = true; btn.textContent = "Đang dựng…";
    try {
      const body = { path: this.charPath, ...this.p, x: Math.round(this.p.x), y: Math.round(this.p.y), tx: Math.round(this.p.tx), ty: Math.round(this.p.ty), save };
      let r;
      try { r = await api("/api/fx/compose", body); }
      catch (e) {
        if (!save || !e.message.startsWith("EXISTS")) throw e;
        if (!confirm(`Nhân vật đã có frames/fx/${this.p.name}. Thay bằng bản mới? (bản cũ chuyển vào thùng rác, hoàn tác được)`)) { btn.disabled = false; btn.textContent = label; return; }
        r = await api("/api/fx/compose", { ...body, overwrite: true });
      }
      if (save) {
        toast(`Đã lưu fx vào ${r.saved} (lớp: ${r.layers.join(", ")})`, false, r.trashed ? { label: "Hoàn tác thay thế", run: async () => {
          try {   // drop the new layer, then put the old one back from the trash
            await api("/api/fx/compose/undo", { path: this.charPath, name: this.p.name, entry: r.trashed });
            toast("Đã trả lại lớp fx cũ"); this.ctx.done();
          } catch (e) { toast(e.message, true); }
        } } : null);
        this.ctx.done(); return;
      }
      this.result = { imgs: await Promise.all(r.frames.map((f) => loadImg(file(f, Date.now())))) };
      this.i = 0; this.playing = true; this.draw();
      toast(`Dựng thử xong: ${r.fx_frames} khung fx, lớp ${r.layers.join(", ")}. Đổi thông số rồi Dựng thử lại, hoặc Lưu.`);
    } catch (e) { toast(e.message, true); }
    btn.disabled = false; btn.textContent = label;
  }
  destroy() { this.alive = false; cancelAnimationFrame(this.raf); }
}

// ------------------------------------------------------------------ make a missing slot

const COST = [
  [/fal-image|fal/i, "≈ 0,014 USD mỗi ảnh (gpt-image, quality low)"],
  [/video-sprite|video/i, "≈ 0,08–0,15 USD mỗi clip (ước tính theo video-sprite; báo số clip và giá trước khi chạy)"],
  [/puppet|lib-fx|fx-layers|vector|export|rig/i, "0 USD (code, không gọi API)"],
];

export function makeRequest(c, s) {
  const from = s.from || "";
  const skill = /video/i.test(from) ? "/video-sprite" : /fal/i.test(from) ? "/fal-image" : "";
  const ref = s.ref && s.ref !== "-" ? `\nMẫu tham khảo (classes/${c.cls}.md §6): ${s.ref}` : "";
  const cost = (COST.find(([re]) => re.test(from)) || [null, "chưa rõ"])[1];
  const lines = [
    `${skill ? skill + " " : ""}Làm slot \`${s.label.replace(/ \(.*\)$/, "")}\` cho ${c.cls} \`${c.id}\` (${c.path}).`,
    `Đọc ${c.path}/brief.md (manifest, role ${c.roles.join("/") || "?"}${c.skills.length ? ", skill " + c.skills.join(", ") : ""}) trước.${ref}`,
    `Làm bằng: ${from || "?"} · loại: ${s.kind || "?"}. Chi phí dự kiến: ${cost}.`,
    skill ? "Theo đủ các bước của skill (preflight, prompt_lint, mô tả động tác theo action-planes.md §9); báo số ảnh/clip và tiền rồi chờ mình đồng ý trước khi gọi API trả phí." : "Không gọi API trả phí.",
    "Xong thì cập nhật dòng manifest (⏳ chờ duyệt) và history.md.",
  ];
  return { text: lines.join("\n"), cost };
}
