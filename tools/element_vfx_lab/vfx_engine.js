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
    BG[opt.bg || 'dark'](c);
    const on = opt.on || {};
    const S = E._state;
    const pass = back => {
      for (const L of E.layers) {
        if (!!L.back !== back || on[L.id] === false) continue;
        if (opt.solo && opt.solo !== L.id) continue;
        if (t < L.t[0] - 1e-6 || t > L.t[1] + 1e-6) continue;
        c.save();
        c.globalCompositeOperation = L.blend === 'add' ? 'lighter' : 'source-over';
        L.draw(c, t, S, E);
        c.restore();
      }
    };
    pass(true);
    if (opt.dummy) dummy(c);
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
  };
})(typeof window !== 'undefined' ? window : globalThis);
