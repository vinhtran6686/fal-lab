/* Element VFX Lab: shared drawing kit and renderer.
 * Every effect is a list of layers drawn in order on one stage.
 * A layer = { id, name, role, blend, t:[start,end], back, desc, draw(c, t, S, E) }.
 * blend: 'add' (lighter), 'normal' (source-over), 'distort' (moves pixels already drawn).
 * Everything is a pure function of time t, so replay and scrubbing are exact.
 */
(function (G) {
  'use strict';

  const W = 480, H = 480;              // logical stage
  const P = { x: 240, y: 350 };        // impact point (feet of the target)
  const K = 0.36;                      // ground ellipse squash (3/4 view)

  // ---------- maths ----------
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, u) => a + (b - a) * u;
  const inv = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const ease = {
    lin: u => u,
    inQ: u => u * u,
    inC: u => u * u * u,
    outQ: u => 1 - (1 - u) * (1 - u),
    outC: u => 1 - (1 - u) ** 3,
    outE: u => u >= 1 ? 1 : 1 - 2 ** (-10 * u),
    inOut: u => u < .5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2,
    sine: u => -(Math.cos(Math.PI * u) - 1) / 2,
    outBack: (u, s = 1.9) => 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2,
  };
  // 0..1 envelope: rises over fi from a, falls over fo to b
  function env(t, a, b, fi, fo) {
    if (t < a || t > b) return 0;
    let v = 1;
    if (fi > 0) v = Math.min(v, (t - a) / fi);
    if (fo > 0) v = Math.min(v, (b - t) / fo);
    return clamp(v, 0, 1);
  }
  // seeded random
  function rng(seed) {
    let s = seed >>> 0;
    const f = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.r = (a, b) => a + (b - a) * f();
    f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
    f.s = () => (f() < .5 ? -1 : 1);
    return f;
  }
  // smooth 1D noise
  function noise(x, seed = 0) {
    const i = Math.floor(x), f = x - i;
    const h = n => { const v = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453; return v - Math.floor(v); };
    const u = f * f * (3 - 2 * f);
    return lerp(h(i), h(i + 1), u) * 2 - 1;
  }

  // ---------- colour ----------
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  // palette ramp: pal = array of hex from darkest to brightest, x in 0..1
  function ramp(pal, x, a = 1) {
    const cs = pal._rgb || (pal._rgb = pal.map(hex));
    const v = clamp(x, 0, 1) * (cs.length - 1), i = Math.floor(v), f = v - i;
    const c0 = cs[i], c1 = cs[Math.min(i + 1, cs.length - 1)];
    return `rgba(${(c0[0] + (c1[0] - c0[0]) * f) | 0},${(c0[1] + (c1[1] - c0[1]) * f) | 0},${(c0[2] + (c1[2] - c0[2]) * f) | 0},${clamp(a, 0, 1).toFixed(3)})`;
  }
  const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`; };

  // ---------- shapes ----------
  function glow(c, x, y, r, col, a, inner = 0) {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, r * inner, x, y, r);
    g.addColorStop(0, col(a)); g.addColorStop(.35, col(a * .45)); g.addColorStop(1, col(0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
  }
  // soft round puff (smoke, dust, foam)
  function puff(c, x, y, r, col, a) {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y - r * .15, r * .1, x, y, r);
    g.addColorStop(0, col(a)); g.addColorStop(.6, col(a * .75)); g.addColorStop(1, col(0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
  }
  function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(rx, .01), Math.max(ry, .01), 0, 0, 6.2832); }
  function ring(c, x, y, r, w, col, k = K) {
    if (w <= 0 || r <= 0) return;
    c.strokeStyle = col; c.lineWidth = w; ellipse(c, x, y, r, r * k); c.stroke();
  }
  // tapered stroke along points [[x,y],...], width w0 -> w1 -> w2 (start, middle, end)
  function taper(c, pts, w0, w1, w2) {
    const n = pts.length; if (n < 2) return;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const u = i / (n - 1), w = (u < .5 ? lerp(w0, w1, u * 2) : lerp(w1, w2, u * 2 - 1)) / 2;
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
    for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath(); c.fill();
  }
  // teardrop flame tongue, base centre (x,y), half width w, height h, tip offset bx
  function tongue(c, x, y, w, h, bx, wob) {
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 1.15, y - h * .45, x + bx * .4 - w * .5 + wob, y - h * .7, x + bx, y - h);
    c.bezierCurveTo(x + bx * .4 + w * .55 + wob, y - h * .68, x + w * 1.15, y - h * .4, x + w, y);
    c.bezierCurveTo(x + w * .6, y + w * .5, x - w * .6, y + w * .5, x - w, y);
    c.closePath();
  }
  // jagged line by midpoint displacement
  function bolt(r, x0, y0, x1, y1, rough, depth) {
    let pts = [[x0, y0], [x1, y1]];
    let d = rough;
    for (let k = 0; k < depth; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const o = r.r(-d, d);
        out.push([mx - dy / l * o, my + dx / l * o], b);
      }
      pts = out; d *= .52;
    }
    return pts;
  }
  function polyline(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); }
  function poly(c, pts) { polyline(c, pts); c.closePath(); }
  // 4 point star (glint)
  function star(c, x, y, r, thin = .18) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * thin : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  // ballistic particle with drag (k) and gravity (g): position at age u
  function ball(p, u, k = 0, g = 0) {
    const f = k > 0 ? (1 - Math.exp(-k * u)) / k : u;
    return [p.x + p.vx * f, p.y + p.vy * f + .5 * g * u * u];
  }
  function ballVel(p, u, k = 0, g = 0) {
    const e = k > 0 ? Math.exp(-k * u) : 1;
    return [p.vx * e, p.vy * e + g * u];
  }

  // ---------- distortion (moves what is already on the buffer) ----------
  // rows: dx(y) per horizontal strip; cols: dy(x) per vertical strip
  function distortRows(c, y0, y1, x0, x1, dx, step = 2) {
    const cv = c.canvas, s = cv.width / W;
    const snap = distortRows.snap || (distortRows.snap = document.createElement('canvas'));
    if (snap.width !== cv.width) { snap.width = cv.width; snap.height = cv.height; }
    const sc = snap.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, snap.width, snap.height); sc.drawImage(cv, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y += step) {
      const d = dx(y); if (Math.abs(d) < .05) continue;
      const sy = Math.round(y * s), sh = Math.ceil(step * s), sx = Math.round(Math.max(0, x0) * s), sw = Math.round((Math.min(W, x1) - Math.max(0, x0)) * s);
      c.drawImage(snap, sx, sy, sw, sh, sx + d * s, sy, sw, sh);
    }
    c.restore();
  }
  function distortCols(c, x0, x1, y0, y1, dy, step = 2) {
    const cv = c.canvas, s = cv.width / W;
    const snap = distortRows.snap || (distortRows.snap = document.createElement('canvas'));
    if (snap.width !== cv.width) { snap.width = cv.width; snap.height = cv.height; }
    const sc = snap.getContext('2d'); sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, snap.width, snap.height); sc.drawImage(cv, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x += step) {
      const d = dy(x); if (Math.abs(d) < .05) continue;
      const sx = Math.round(x * s), sw = Math.ceil(step * s), sy = Math.round(Math.max(0, y0) * s), sh = Math.round((Math.min(H, y1) - Math.max(0, y0)) * s);
      c.drawImage(snap, sx, sy, sw, sh, sx, sy + d * s, sw, sh);
    }
    c.restore();
  }

  // ---------- organic kit (v2): noise fields, curl flow, erosion ----------
  // Real-time VFX gets organic shapes from noise, not from hand-made curves:
  // a soft mask is eroded by scrolling, domain-warped fBm, then mapped through
  // a colour ramp (gradient map). Particles move through a curl-noise flow.
  const PERM = new Uint8Array(512);
  {
    const r = rng(1337), p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  }
  const GX = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0], GY = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142];
  // 2D gradient noise in about -1..1
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = PERM[PERM[X] + Y] & 7, b = PERM[PERM[X + 1] + Y] & 7, cc = PERM[PERM[X] + Y + 1] & 7, d = PERM[PERM[X + 1] + Y + 1] & 7;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const ga = GX[a] * xf + GY[a] * yf, gb = GX[b] * (xf - 1) + GY[b] * yf;
    const gc = GX[cc] * xf + GY[cc] * (yf - 1), gd = GX[d] * (xf - 1) + GY[d] * (yf - 1);
    const top = ga + (gb - ga) * u, bot = gc + (gd - gc) * u;
    return (top + (bot - top) * v) * 1.25;
  }
  // fractal sum, each octave rotated so no grid lines show
  function fbm(x, y, oct = 4, gain = .5) {
    let s = 0, a = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += a * n2(x, y); n += a; a *= gain;
      const nx = x * 1.6 + y * 1.2 + 17.3, ny = -x * 1.2 + y * 1.6 + 9.1; x = nx; y = ny;
    }
    return s / n;
  }
  // ridged fBm: sharp creases (cracks, crystal veins, wisps)
  function ridge(x, y, oct = 4) {
    let s = 0, a = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += a * (1 - Math.abs(n2(x, y))); n += a; a *= .5;
      const nx = x * 1.7 + y * 1.1 + 5.7, ny = -x * 1.1 + y * 1.7 + 3.3; x = nx; y = ny;
    }
    return s / n;
  }
  // curl of a noise potential: a swirling, divergence-free flow (vortices, no sinks).
  // sc = feature size in 1/px, returns velocity in units of about 1
  function curl(x, y, t, sc = .012) {
    const e = 1.5;
    const psi = (a, b) => n2(a * sc + t * .37, b * sc - t * .29) + .45 * n2(a * sc * 2.3 - t * .7 + 31, b * sc * 2.3 + t * .4 + 11);
    const dy = (psi(x, y + e) - psi(x, y - e)) / (2 * e), dx = (psi(x + e, y) - psi(x - e, y)) / (2 * e);
    return [dy / sc, -dx / sc];
  }
  // integrate a particle from its spawn (pure function of age, so scrubbing works):
  // o = { drag, g (px/s^2, + down), turb (px/s), sc, lift (px/s^2 up, buoyancy), pull:[cx,cy,k] }
  function advect(p, age, o = {}) {
    const dt = 1 / 60, drag = o.drag || 0, g = o.g || 0, turb = o.turb || 0, sc = o.sc || .012;
    let x = p.x, y = p.y, vx = p.vx || 0, vy = p.vy || 0, t = p.t0 || 0, left = Math.max(0, age);
    const kd = Math.exp(-drag * dt);
    while (left > 1e-6) {
      const h = Math.min(dt, left);
      vy += (g - (o.lift || 0)) * h;
      if (o.pull) { vx += (o.pull[0] - x) * o.pull[2] * h; vy += (o.pull[1] - y) * o.pull[2] * h; }
      const k = h === dt ? kd : Math.exp(-drag * h); vx *= k; vy *= k;
      let fx = 0, fy = 0;
      if (turb) { const f = curl(x, y, t + (p.seed || 0), sc); fx = f[0] * turb; fy = f[1] * turb; }
      x += (vx + fx) * h; y += (vy + fy) * h; t += h; left -= h;
      if (o.floor != null && y > o.floor) { y = o.floor; vy = -vy * (o.bounce || 0); vx *= .6; }
    }
    return { x, y, vx, vy };
  }
  const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  // colour ramp lookup table: stops [[value, '#hex', alpha], ...] in rising order.
  // soft = half width of the blend at each band edge (0.01 = crisp toon band, 0.3 = smooth gradient)
  function lut(stops, soft = .02) {
    const L = new Uint8ClampedArray(256 * 4), cs = stops.map(s => [s[0], hex(s[1]), s[2] == null ? 1 : s[2]]);
    for (let i = 0; i < 256; i++) {
      const d = i / 255; let r = cs[0][1][0], g = cs[0][1][1], b = cs[0][1][2], a = 0;
      for (const s of cs) {
        const k = smooth(s[0] - soft, s[0] + soft, d);
        r += (s[1][0] - r) * k; g += (s[1][1] - g) * k; b += (s[1][2] - b) * k; a += (s[2] - a) * k;
      }
      L[i * 4] = r; L[i * 4 + 1] = g; L[i * 4 + 2] = b; L[i * 4 + 3] = a * 255;
    }
    return L;
  }
  // sample fn(x, y) on a coarse grid over the box (res = logical px per cell)
  function field(x0, y0, x1, y1, res, fn) {
    const cols = Math.max(1, Math.ceil((x1 - x0) / res)), rows = Math.max(1, Math.ceil((y1 - y0) / res));
    const g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) {
      const y = y0 + (j + .5) * res;
      for (let i = 0; i < cols; i++) g[j * cols + i] = fn(x0 + (i + .5) * res, y);
    }
    return { x0, y0, cols, rows, res, g };
  }
  // metaballs: each blob adds r^2/d^2 to the grid (surface where the sum is 1). Blobs merge when close
  // and pinch apart when they separate, which is how liquid behaves. A blob stretches along its
  // velocity (st = stretch factor >= 1) and can be squashed flat (sy < 1, for drops that land).
  function metaballs(x0, y0, x1, y1, res, blobs, reach = 3.2) {
    const cols = Math.max(1, Math.ceil((x1 - x0) / res)), rows = Math.max(1, Math.ceil((y1 - y0) / res));
    const g = new Float32Array(cols * rows);
    for (const b of blobs) {
      if (!(b.r > 0)) continue;
      const st = b.st || 1, sy = b.sy || 1, sp = Math.hypot(b.vx || 0, b.vy || 0);
      const ux = sp > 1e-3 ? b.vx / sp : 1, uy = sp > 1e-3 ? b.vy / sp : 0, R = b.r * reach * Math.max(st, 1);
      const i0 = Math.max(0, Math.floor((b.x - R - x0) / res)), i1 = Math.min(cols - 1, Math.ceil((b.x + R - x0) / res));
      const j0 = Math.max(0, Math.floor((b.y - R - y0) / res)), j1 = Math.min(rows - 1, Math.ceil((b.y + R - y0) / res));
      const r2 = b.r * b.r, w = b.w == null ? 1 : b.w;
      for (let j = j0; j <= j1; j++) {
        const dy0 = (y0 + (j + .5) * res - b.y) / sy;
        for (let i = i0; i <= i1; i++) {
          const dx0 = x0 + (i + .5) * res - b.x;
          const al = (dx0 * ux + dy0 * uy) / st, pe = (-dx0 * uy + dy0 * ux) * Math.sqrt(st);
          const d2 = al * al + pe * pe;
          const f = 1 - d2 / (r2 * reach * reach);
          if (f > 0) g[j * cols + i] += w * r2 / (d2 + r2 * .05) * f * f;
        }
      }
    }
    return { x0, y0, cols, rows, res, g };
  }
  // paint a grid through a lut; map(v, i, j) turns the stored value into 0..1 (default: identity)
  // one shared scratch canvas (grows as needed) and a small cache of pixel buffers by grid size:
  // fields whose size changes every frame (a growing funnel) must not create a canvas per frame
  const OFF = { cv: null, cx: null, img: {}, n: 0 };
  function paint(c, G, L, map, alpha = 1) {
    if (!OFF.cv) { OFF.cv = document.createElement('canvas'); OFF.cv.width = 64; OFF.cv.height = 64; OFF.cx = OFF.cv.getContext('2d'); }
    if (OFF.cv.width < G.cols || OFF.cv.height < G.rows) { OFF.cv.width = Math.max(OFF.cv.width, G.cols); OFF.cv.height = Math.max(OFF.cv.height, G.rows); }
    const key = G.cols + 'x' + G.rows;
    let img = OFF.img[key];
    if (!img) { if (++OFF.n > 48) { OFF.img = {}; OFF.n = 1; } img = OFF.img[key] = OFF.cx.createImageData(G.cols, G.rows); }
    const d = img.data, g = G.g, n = g.length;
    for (let k = 0; k < n; k++) {
      let v = map ? map(g[k], k % G.cols, (k / G.cols) | 0) : g[k];
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      const i = (v * 255) | 0, q = k * 4, l = i * 4;
      d[q] = L[l]; d[q + 1] = L[l + 1]; d[q + 2] = L[l + 2]; d[q + 3] = L[l + 3] * alpha;
    }
    OFF.cx.putImageData(img, 0, 0);
    c.save(); c.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'high';
    c.drawImage(OFF.cv, 0, 0, G.cols, G.rows, G.x0, G.y0, G.cols * G.res, G.rows * G.res);
    c.restore();
  }
  // grid value at a point (bilinear), used for fake lighting and for reading density
  function sampleGrid(G, x, y) {
    const fx = (x - G.x0) / G.res - .5, fy = (y - G.y0) / G.res - .5;
    const i = clamp(Math.floor(fx), 0, G.cols - 2), j = clamp(Math.floor(fy), 0, G.rows - 2), u = clamp(fx - i, 0, 1), v = clamp(fy - j, 0, 1);
    const g = G.g, a = g[j * G.cols + i], b = g[j * G.cols + i + 1], cc = g[(j + 1) * G.cols + i], d = g[(j + 1) * G.cols + i + 1];
    return lerp(lerp(a, b, u), lerp(cc, d, u), v);
  }
  // memo per frame: the same field can feed several layers (body, core, rim) without recomputing
  function memo(S, key, t, make) {
    const m = S._memo || (S._memo = {});
    if (m[key] && m[key].t === t) return m[key].v;
    const v = make(); m[key] = { t, v }; return v;
  }
  // a band whose width and presence follow noise along its length (broken, uneven rings and trails)
  // pts: centre line; w(u) base width; seed, t: noise; cut: below this noise the band breaks
  function ribbon(c, pts, w, seed = 0, t = 0, amt = .6, cut = -1, freq = 3) {
    const n = pts.length; if (n < 2) return;
    let seg = [];
    const flush = () => {
      if (seg.length > 1) {
        c.beginPath(); c.moveTo(seg[0].l[0], seg[0].l[1]);
        for (let i = 1; i < seg.length; i++) c.lineTo(seg[i].l[0], seg[i].l[1]);
        for (let i = seg.length - 1; i >= 0; i--) c.lineTo(seg[i].r[0], seg[i].r[1]);
        c.closePath(); c.fill();
      }
      seg = [];
    };
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), nz = fbm(u * freq + seed * 3.1, t * 1.3 + seed, 2);
      if (nz < cut) { flush(); continue; }
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const ww = Math.max(0, w(u) * (1 + amt * nz) * smooth(cut, cut + .15, nz)) / 2;
      seg.push({ l: [pts[i][0] - dy * ww, pts[i][1] + dx * ww], r: [pts[i][0] + dy * ww, pts[i][1] - dx * ww] });
    }
    flush();
  }
  // ground ellipse as a centre line, radius wobbling with noise (no perfect circles in nature)
  function wobbleLoop(cx, cy, r, seed, t, amt = .08, n = 72, k = K, a0 = 0, a1 = 6.2832) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, rr = r * (1 + amt * fbm(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3 + t * .8, 2));
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * k]);
    }
    return pts;
  }
  // irregular closed shape: radius r modulated by noise around the outline (rocks, blobs, puffs)
  function lumpy(c, x, y, r, seed, amt = .25, n = 28, sy = 1, rot = 0) {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * 6.2832, rr = r * (1 + amt * fbm(Math.cos(a) * 1.1 + seed * 7.7, Math.sin(a) * 1.1 + seed * 3.3, 3));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr * sy;
      const X = x + px * Math.cos(rot) - py * Math.sin(rot), Y = y + px * Math.sin(rot) + py * Math.cos(rot);
      i ? c.lineTo(X, Y) : c.moveTo(X, Y);
    }
    c.closePath();
  }
  // cached texture canvas of size w x h built from fn(x, y) -> [r,g,b,a] (rock grain, frost)
  const TEX = {};
  function texture(key, w, h, fn) {
    if (TEX[key]) return TEX[key];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), img = cx.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = fn(x, y), q = (y * w + x) * 4; d[q] = v[0]; d[q + 1] = v[1]; d[q + 2] = v[2]; d[q + 3] = v[3]; }
    cx.putImageData(img, 0, 0);
    return (TEX[key] = cv);
  }
  // log-normal-ish size: many small, a few big (how particle sizes look in nature)
  const skew = (r, lo, hi, p = 2.2) => lo + (hi - lo) * Math.pow(r(), p);

  // ---------- vector kit: crisp smooth flat shapes from a field ----------
  // contours: marching squares on a field at one level -> closed loops in logical px.
  // The grid is padded with "outside" so every loop closes; saddles use the cell average.
  function contours(G, level, map) {
    const C = G.cols, R = G.rows, g = G.g, res = G.res;
    const val = (i, j) => (i < 0 || j < 0 || i >= C || j >= R) ? -1e9 : (map ? map(g[j * C + i], i, j) : g[j * C + i]) - level;
    const W = C + 2, vals = new Float64Array(W * (R + 2));
    for (let j = -1; j <= R; j++) for (let i = -1; i <= C; i++) vals[(j + 1) * W + i + 1] = val(i, j);
    const V = (i, j) => vals[(j + 1) * W + i + 1];
    const px = i => G.x0 + (i + .5) * res, py = j => G.y0 + (j + .5) * res;
    const NE = W * (R + 2) * 2, PX = new Float32Array(NE * 2), nxt = new Int32Array(NE).fill(-1), has = new Uint8Array(NE);
    // edge keys: horizontal edge from (i,j) to (i+1,j) and vertical edge from (i,j) to (i,j+1)
    const hk = (i, j) => ((j + 1) * W + i + 1) * 2, vk = (i, j) => ((j + 1) * W + i + 1) * 2 + 1;
    const ep = (k, i, j) => {
      if (has[k]) return; has[k] = 1;
      if (k & 1) { const a = V(i, j), b = V(i, j + 1), u = a / (a - b); PX[k * 2] = px(i); PX[k * 2 + 1] = py(j) + u * res; }
      else { const a = V(i, j), b = V(i + 1, j), u = a / (a - b); PX[k * 2] = px(i) + u * res; PX[k * 2 + 1] = py(j); }
    };
    const starts = [];
    const seg = (a, ai, aj, b, bi, bj) => { ep(a, ai, aj); ep(b, bi, bj); nxt[a] = b; starts.push(a); };
    for (let j = -1; j < R; j++) for (let i = -1; i < C; i++) {
      const a = V(i, j), b = V(i + 1, j), c2 = V(i + 1, j + 1), d = V(i, j + 1);
      const cs = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c2 > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
      if (cs === 0 || cs === 15) continue;
      const T = [hk(i, j), i, j], Rr = [vk(i + 1, j), i + 1, j], B = [hk(i, j + 1), i, j + 1], L = [vk(i, j), i, j];
      const S2 = (p, q) => seg(p[0], p[1], p[2], q[0], q[1], q[2]);
      // each segment keeps the inside on the same side, so the pieces chain into loops
      switch (cs) {
        case 1: S2(L, B); break; case 2: S2(B, Rr); break; case 3: S2(L, Rr); break;
        case 4: S2(Rr, T); break; case 6: S2(B, T); break; case 7: S2(L, T); break;
        case 8: S2(T, L); break; case 9: S2(T, B); break; case 11: S2(T, Rr); break;
        case 12: S2(Rr, L); break; case 13: S2(Rr, B); break; case 14: S2(B, L); break;
        case 5: if ((a + b + c2 + d) / 4 > 0) { S2(L, T); S2(Rr, B); } else { S2(Rr, T); S2(L, B); } break;
        case 10: if ((a + b + c2 + d) / 4 > 0) { S2(T, Rr); S2(B, L); } else { S2(T, L); S2(B, Rr); } break;
      }
    }
    const loops = [], seen = new Uint8Array(NE);
    for (const k0 of starts) {
      if (seen[k0]) continue;
      const loop = []; let k = k0;
      while (k >= 0 && !seen[k]) { seen[k] = 1; loop.push([PX[k * 2], PX[k * 2 + 1]]); k = nxt[k]; }
      if (loop.length > 3) loops.push(loop);
    }
    return loops;
  }
  // Chaikin corner cutting (closed loop): smooth vector edges from the grid staircase
  function chaikin(p, it = 2) {
    for (let n = 0; n < it; n++) {
      const q = [], m = p.length;
      for (let i = 0; i < m; i++) {
        const a = p[i], b = p[(i + 1) % m];
        q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
      }
      p = q;
    }
    return p;
  }
  const area = p => { let s = 0; for (let i = 0, m = p.length; i < m; i++) { const a = p[i], b = p[(i + 1) % m]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  // vshape: field -> Path2D of the region above level, smoothed, shifted by (dx, dy), specks under minA px^2 dropped
  function vshape(G, level, o = {}) {
    const P2 = new Path2D(), dx = o.dx || 0, dy = o.dy || 0, minA = o.minA == null ? 4 : o.minA;
    for (let loop of contours(G, level, o.map)) {
      if (area(loop) < minA) continue;
      for (let r = 0; r < (o.relax || 0); r++) loop = loop.map((q, i) => { const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
      loop = chaikin(loop, o.smooth == null ? 2 : o.smooth);
      const m = loop.length, mid = (a, b) => [(a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy];
      let s = mid(loop[m - 1], loop[0]); P2.moveTo(s[0], s[1]);
      for (let i = 0; i < m; i++) { const q = loop[i], e = mid(q, loop[(i + 1) % m]); P2.quadraticCurveTo(q[0] + dx, q[1] + dy, e[0], e[1]); }
      P2.closePath();
    }
    return P2;
  }
  // vstack: flat tones stacked like a vector illustration. tones: [{ lv, fill, dx, dy, G }], each tone
  // is clipped to the first (the silhouette) so offset inner tones never spill outside it.
  function vstack(c, G, tones, o = {}) {
    let clip = null;
    for (const T of tones) {
      const p = vshape(T.G || G, T.lv, { dx: T.dx, dy: T.dy, map: T.map || o.map, smooth: o.smooth, relax: o.relax, minA: T.minA });
      c.save();
      if (clip && !T.free) c.clip(clip, 'evenodd');
      if (T.alpha != null) c.globalAlpha *= T.alpha;
      c.fillStyle = T.fill; c.fill(p, 'evenodd');
      c.restore();
      if (!clip) clip = p;
    }
    return clip;
  }

  // vlight: cel shading of one flat silhouette, like a vector illustration lit from one side.
  // The silhouette is moved against itself (no extra contour work): a rim band on the lit edge,
  // a shadow band on the far edge, a lit band just inside the rim, the main tone in the middle.
  // o.s: unit vector pointing away from the light; o.rim, o.dark, o.band: band widths in px.
  function vlight(c, G, lv, o) {
    const S0 = vshape(G, lv, { minA: o.minA, map: o.map }), [sx, sy] = o.s || [.6, .8];
    const at = (d, f) => { c.save(); c.translate(sx * d, sy * d); f(); c.restore(); };
    c.save(); c.clip(S0, 'evenodd');
    c.fillStyle = o.rim; c.fill(S0, 'evenodd');
    at(o.rimW || 2.5, () => { c.fillStyle = o.dark; c.fill(S0, 'evenodd'); });
    const dw = o.darkW || 4;
    c.save(); c.translate(-sx * dw, -sy * dw); c.clip(S0, 'evenodd'); c.translate(sx * dw, sy * dw);
    at(o.rimW || 2.5, () => { c.fillStyle = o.light; c.fill(S0, 'evenodd'); });
    at(o.bandW || 8, () => { c.fillStyle = o.mid; c.fill(S0, 'evenodd'); });
    c.restore(); c.restore();
    return S0;
  }

  // ---------- stage ----------
  const BG = {
    dark: c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#151a26'); g.addColorStop(.62, '#1d2333'); g.addColorStop(.63, '#262b36'); g.addColorStop(1, '#1a1e27');
      c.fillStyle = g; c.fillRect(0, 0, W, H); grid(c, 'rgba(255,255,255,.05)');
    },
    light: c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#cfe3ee'); g.addColorStop(.62, '#e8f1f2'); g.addColorStop(.63, '#e3cf9f'); g.addColorStop(1, '#d6bd85');
      c.fillStyle = g; c.fillRect(0, 0, W, H); grid(c, 'rgba(80,60,20,.10)');
    },
    grass: c => {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6f8fa8'); g.addColorStop(.62, '#93aebb'); g.addColorStop(.63, '#5d8a45'); g.addColorStop(1, '#4b7438');
      c.fillStyle = g; c.fillRect(0, 0, W, H); grid(c, 'rgba(0,0,0,.08)');
    },
  };
  function grid(c, col) {
    c.strokeStyle = col; c.lineWidth = 1;
    for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(P.x + i * 46, 300); c.lineTo(P.x + i * 120, H); c.stroke(); }
    for (let j = 0; j < 7; j++) { const y = 300 + (j * j) * 4.3; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  }
  // neutral target dummy (about the size of a game character at 1.7x)
  function dummy(c) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,.28)'; ellipse(c, P.x, P.y + 2, 30, 9); c.fill();
    c.fillStyle = '#7b7f8c'; c.strokeStyle = '#2a2c33'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(P.x - 20, P.y - 72, 40, 70, 14); c.fill(); c.stroke();
    c.beginPath(); c.arc(P.x, P.y - 86, 17, 0, 6.2832); c.fill(); c.stroke();
    c.fillStyle = '#9aa0ae'; c.beginPath(); c.roundRect(P.x - 12, P.y - 66, 10, 50, 5); c.fill();
    c.restore();
  }

  // render one frame of effect E at time t into ctx (logical size W x H already scaled)
  function render(c, E, t, opt) {
    c.save();
    c.globalCompositeOperation = 'source-over';
    if (!opt.noBg) BG[opt.bg || 'dark'](c);
    const on = opt.on || {};
    const S = E._state;
    const pass = back => {
      for (const L of E.layers) {
        if (!!L.back !== back || on[L.id] === false) continue;
        if (opt.solo && opt.solo !== L.id) continue;
        if (t < L.t[0] - 1e-6 || t > L.t[1] + 1e-6) continue;
        c.save();
        c.globalCompositeOperation = L.blend === 'add' ? 'lighter' : 'source-over';
        L.draw(c, t, S, E, opt);
        c.restore();
      }
    };
    pass(true);
    // a group card (E.multi) draws its own dummies in depth order, so the single target is left out
    if (opt.dummy && !E.multi) dummy(c);
    pass(false);
    c.restore();
  }
  function shake(E, t, opt) {
    if (!E.shake || (opt.on && opt.on.__shake === false) || opt.solo) return [0, 0];
    const a = E.shake(t);
    if (a <= 0) return [0, 0];
    return [noise(t * 60, 1) * a, noise(t * 60, 7) * a * .6];
  }

  G.VFX = {
    W, H, P, K, clamp, lerp, inv, ease, env, rng, noise, hex, ramp, rgba,
    glow, puff, ellipse, ring, taper, tongue, bolt, polyline, poly, star, ball, ballVel,
    distortRows, distortCols, BG, render, shake, dummy,
    n2, fbm, ridge, curl, advect, smooth, lut, field, paint, sampleGrid, memo, ribbon, wobbleLoop, lumpy, texture, skew, metaballs, contours, chaikin, vshape, vstack, vlight,
  };
})(typeof window !== 'undefined' ? window : globalThis);
