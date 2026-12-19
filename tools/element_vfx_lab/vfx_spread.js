/* Element VFX Lab: spreading hits (đánh lan) on a group of dummies (2026-12-19).
 * One card per way an element spreads. A group of six small dummies walks to the left, as enemies on a tower
 * defense path; one approved attack card of the element is played on the group (fire burst, Sét 2, Đất 2, the
 * water shot, Băng 4, Gió C, Độc, Bóng tối 2, Ánh sáng), the hit then spreads to the other dummies in the element's
 * own way, and every dummy that is hit carries the element's status ring ("(vòng quay)" cards of vfx_elements.js).
 * The status also changes how the dummy moves: slowed dummies walk slower, stunned or rooted ones stop, a pushed one
 * is thrown back along the path.
 * A card has E.multi = true: the engine leaves out its single target and the card draws its dummies itself, sorted
 * by depth with the props that stand on the ground (flames, rocks, the played attack card).
 * Loaded after vfx_elements.js; reuses its cards and G.VFX_KIT (wind kit, Sét 2 bolt kit).
 */
(function (G) {
  'use strict';
  const V = G.VFX, ELEMENTS = G.VFX_ELEMENTS, KIT = G.VFX_KIT || {}, B2 = KIT.bolt2;
  const { P, inv, ease, lerp, clamp, rng, rgba, ellipse, star, bolt, n2 } = V;
  const TAU = Math.PI * 2, OFF = 6000;
  const mod = (a, b) => ((a % b) + b) % b;
  const arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const find = id => ELEMENTS.find(e => e.id === id);
  const fmt = x => x.toFixed(2).replace('.', ',');

  // the house glow: the path drawn far off the canvas, only its blurred shadow lands (blur in lab px)
  function soft(c, path, colr, a, blur) {
    if (a <= .002 || !path) return;
    const m = c.getTransform(), sc = Math.hypot(m.a, m.b) || 1;
    c.save(); c.translate(-OFF / sc, 0); c.fillStyle = '#000';
    c.shadowColor = rgba(colr, Math.min(1, a)); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * m.a / sc; c.shadowOffsetY = OFF * m.b / sc;
    c.fill(path); c.restore();
  }
  // tapered ribbon along a centreline, one width per point (straight segments; the points are dense)
  function ribbon(cl, ws) {
    const n = cl.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = cl[Math.max(0, i - 1)], b = cl[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = ws[i] / 2;
      L.push([cl[i][0] - dy / l * w, cl[i][1] + dx / l * w]); R.push([cl[i][0] + dy / l * w, cl[i][1] - dx / l * w]);
    }
    const p = new Path2D(); L.concat(R.reverse()).forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p;
  }
  const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, Math.max(r, .01), 0, TAU); return p; };
  const ell = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, Math.max(rx, .01), Math.max(ry, .01), 0, 0, TAU); return p; };
  const fillP = (c, p, col, a = 1) => { if (a <= .003) return; c.fillStyle = rgba(col, a); c.fill(p); };
  // a flame tongue (as in the status cards), base centre (x, y), half width w, height h, tip offset bx
  function flameP(x, y, w, h, bx = 0) {
    const p = new Path2D(); p.moveTo(x - w, y);
    p.bezierCurveTo(x - w * 1.15, y - h * .45, x + bx * .4 - w * .5, y - h * .7, x + bx, y - h);
    p.bezierCurveTo(x + bx * .4 + w * .55, y - h * .68, x + w * 1.15, y - h * .4, x + w, y);
    p.bezierCurveTo(x + w * .6, y + w * .5, x - w * .6, y + w * .5, x - w, y); p.closePath(); return p;
  }
  const FIRE = { rim: '#f0561c', mid: '#ffad3a', core: '#fff1c6', hot: '#ff5a14', far: '#b8300c', scorch: '#2a1208' };
  function flame(c, x, y, w, h, bx, a = 1) {
    if (h < 1 || a <= .01) return;
    c.save(); c.globalAlpha *= a;
    fillP(c, flameP(x, y, w, h, bx), FIRE.rim); fillP(c, flameP(x, y + .6, w * .68, h * .64, bx * .7), FIRE.mid); fillP(c, flameP(x, y + 1, w * .38, h * .34, bx * .5), FIRE.core);
    c.restore();
  }

  // ---------- playing another card inside this one ----------
  const state = E => E._state || (E._state = E.build(7));
  // draw one side (back or front) of card E at its own time tt in the current transform (P of E = P here);
  // a loop card plays round its loop; o.s scales about the waist (pop in, pop out); o.skip leaves layers out
  function play(c, E, tt, back, o = {}) {
    if (!E || tt < 0) return;
    if (E.loop) tt = mod(tt, E.dur); else if (tt > E.dur) return;
    const S = state(E), s = o.s == null ? 1 : o.s; if (s <= .01) return;
    c.save();
    if (s !== 1) { c.translate(P.x, P.y - (o.pivot || 46)); c.scale(s, s); c.translate(-P.x, -(P.y - (o.pivot || 46))); }
    for (const L of E.layers) {
      if (!!L.back !== back || L.blend === 'distort' || (o.skip && o.skip.includes(L.id))) continue;
      if (tt < L.t[0] - 1e-6 || tt > L.t[1] + 1e-6) continue;
      c.save(); c.globalCompositeOperation = L.blend === 'add' ? 'lighter' : 'source-over'; L.draw(c, tt, S, E); c.restore();
    }
    c.restore();
  }
  // run fn in a transform where the stage point P lands on (x, y) at scale k
  function at(c, x, y, k, fn) { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-P.x, -P.y); fn(); c.restore(); }
  const playAt = (c, E, tt, x, y, k, back, o) => at(c, x, y, k, () => play(c, E, tt, back, o));

  // ---------- the group ----------
  // feet of the six dummies when the card starts (before the walk offset), far row first; scale grows toward the viewer
  const FORM = [[176, 334], [256, 322], [336, 332], [214, 392], [298, 400], [380, 388]];
  const kOf = y => .5 + (y - 320) * .0019;
  const KS = .62;                                     // ground squash for distances and rings in the group view
  const gdist = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) / KS);
  const DT = 1 / 60, CHEST = 54, WAIST = 46;          // chest and waist height over the feet, in dummy px
  // the dummy of vfx_engine.js, drawn here so its shadow can stay on the ground when the body is lifted
  const BODY = (() => { const p = new Path2D(); p.roundRect(P.x - 20, P.y - 72, 40, 70, 14); p.moveTo(P.x + 17, P.y - 86); p.arc(P.x, P.y - 86, 17, 0, TAU); return p; })();
  function body(c) {
    c.fillStyle = '#7b7f8c'; c.strokeStyle = '#2a2c33'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(P.x - 20, P.y - 72, 40, 70, 14); c.fill(); c.stroke();
    c.beginPath(); c.arc(P.x, P.y - 86, 17, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#9aa0ae'; c.beginPath(); c.roundRect(P.x - 12, P.y - 66, 10, 50, 5); c.fill();
  }
  // a tint on the body: from the feet up to `top` px when climb is given, else even
  function tintBody(c, col, a, top) {
    if (a <= .01) return;
    c.save(); c.clip(BODY);
    if (top) { const g = c.createLinearGradient(0, P.y, 0, P.y - top); g.addColorStop(0, rgba(col, a)); g.addColorStop(.75, rgba(col, a * .8)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; }
    else c.fillStyle = rgba(col, a);
    c.fillRect(P.x - 40, P.y - 120, 80, 130); c.restore();
  }
  // speed multipliers: eased slow from t0 (to m) and back after t1; a stop between t0 and t1
  const ramp01 = (t, a, b) => ease.sine(inv(a, b, t));
  const slowM = (t0, t1, m, r = .35) => t => t < t0 ? 1 : t < t1 ? lerp(1, m, ramp01(t, t0, t0 + r)) : lerp(m, 1, ramp01(t, t1, t1 + r));
  const stopM = (t0, t1) => t => t < t0 ? 1 : t < t1 ? 1 - ramp01(t, t0, t0 + .06) : ramp01(t, t1, t1 + .3);
  // pop of a status: grows in with a small overshoot, shrinks away at the end
  const popS = (t, t0, t1) => t < t0 || t > t1 ? 0 : ease.outBack(inv(t0, t0 + .3, t), 2.2) * (1 - ease.inQ(inv(t1 - .3, t1, t)));
  const flashA = (t, t0, d = .16) => t < t0 || t > t0 + d ? 0 : 1 - (t - t0) / d;

  /* group(o): o.dur, o.v (walk speed, px/s), o.shift (start offset to the right), o.spec(u, plain, U) -> fields of
     unit u: hit (time), sts [{ id, t0, t1 }], mult(t), off(t) -> [dx, dy] in dummy px, lean(t), tint(t) -> [col, a, top],
     jit(t) -> amplitude of a shake. plain(u, t) is the unit's x with no status (for planning). */
  function group(o) {
    const steps = Math.ceil(o.dur / DT) + 2;
    const U = FORM.map(([x, y], i) => ({ i, x0: x + (o.shift == null ? 34 : o.shift), y0: y, k: kOf(y), sts: [] }));
    const plain = (u, t) => u.x0 - o.v * t;
    for (const u of U) Object.assign(u, o.spec(u, plain, U) || {});
    for (const u of U) {
      const X = new Float32Array(steps), D = new Float32Array(steps), M = new Float32Array(steps); let x = u.x0, d = 0;
      for (let s = 0; s < steps; s++) { const m = u.mult ? u.mult(s * DT) : 1; X[s] = x; D[s] = d; M[s] = m; x -= o.v * m * DT; d += o.v * m * DT; }
      Object.assign(u, { X, D, M });
    }
    const look = (A, t) => { const f = clamp(t / DT, 0, steps - 1.001), i = Math.floor(f), w = f - i; return lerp(A[i], A[i + 1], w); };
    // pose at t: feet x, y (ground), lift (up is negative), scale, lean
    const pose = (u, t) => {
      const off = u.off ? u.off(t) : [0, 0], m = look(u.M, t), dist = look(u.D, t), j = u.jit ? u.jit(t) : 0;
      const bob = -2.4 * Math.abs(Math.sin(dist * .21));
      return {
        x: look(u.X, t) + (off[0] + j * n2(t * 60, u.i * 3)) * u.k, y: u.y0,
        lift: (off[1] + bob * Math.min(1, m * 1.5)) * u.k, k: u.k, lean: -.07 * m + (u.lean ? u.lean(t) : 0),
      };
    };
    const chest = (u, t) => { const p = pose(u, t); return [p.x, p.y + p.lift - CHEST * p.k]; };
    const waist = (u, t) => { const p = pose(u, t); return [p.x, p.y + p.lift - WAIST * p.k]; };
    return { U, plain, pose, chest, waist, dur: o.dur };
  }
  function drawUnit(c, R, u, t, opt) {
    const p = R.pose(u, t);
    c.save(); c.translate(p.x, p.y); c.scale(p.k, p.k);
    // the shadow stays on the ground and shrinks while the body is in the air
    const air = clamp(-p.lift / p.k / 40, 0, .55);
    if (opt.dummy !== false) { c.fillStyle = 'rgba(0,0,0,' + (.28 * (1 - air * .6)).toFixed(3) + ')'; ellipse(c, 0, 2, 30 * (1 - air * .5), 9 * (1 - air * .5)); c.fill(); }
    c.translate(0, p.lift / p.k); c.rotate(p.lean); c.translate(-P.x, -P.y);
    const live = u.sts.filter(s => t >= s.t0 && t <= s.t1);
    for (const s of live) play(c, find(s.id), t - s.t0, true, { s: popS(t, s.t0, s.t1), pivot: s.pivot });
    if (opt.dummy !== false) {
      body(c);
      if (u.tint) { const tn = u.tint(t); if (tn) tintBody(c, tn[0], tn[1], tn[2]); }
      if (u.hit != null) { const f = flashA(t, u.hit); if (f > 0) tintBody(c, u.flash || '#ffffff', .75 * f); }
    }
    for (const s of live) play(c, find(s.id), t - s.t0, false, { s: popS(t, s.t0, s.t1), pivot: s.pivot });
    c.restore();
  }

  /* spreadCard(o): o.id, name, title, dur, pal, accent, shape, colour, timing, R (the group), ground(c, t) (decals
     under everyone), props(t) -> [{ y, draw(c) }] (things standing on the ground, sorted with the dummies), over(c, t)
     (in front of everyone), and the names and notes of those three layers */
  function spreadCard(o) {
    const R = o.R;
    const L = [];
    if (o.ground) L.push({ id: 'ground', name: o.groundName || 'Vết trên đất', role: 'Vết đất', blend: 'normal', back: true, t: [0, o.dur], desc: o.groundDesc || '', draw: (c, t) => o.ground(c, t) });
    L.push({
      id: 'units', name: 'Hình nộm và trạng thái', role: 'Thân', blend: 'normal', t: [0, o.dur],
      desc: (o.unitsDesc || '') + ' Sáu hình nộm đi sang trái như quân trên đường; quân trúng đòn chớp sáng rồi mang vòng trạng thái (phần sau vòng vẽ sau người, phần trước vẽ trước). Nút "Mục tiêu" tắt hình nộm để xem riêng trạng thái.',
      draw: (c, t, S, E, opt = {}) => {
        const items = R.U.map(u => ({ y: u.y0, draw: () => drawUnit(c, R, u, t, opt) }));
        if (o.props) for (const p of o.props(t)) items.push(p);
        items.sort((a, b) => a.y - b.y);
        for (const it of items) { c.save(); it.draw(c); c.restore(); }
      },
    });
    if (o.over) L.push({ id: 'over', name: o.overName || 'Đường lan', role: 'Lõi', blend: 'normal', t: [0, o.dur], desc: o.overDesc || '', draw: (c, t) => o.over(c, t) });
    const hits = R.U.filter(u => u.hit != null).length;
    ELEMENTS.push({
      id: o.id, name: o.name, title: o.title, dur: o.dur, hit: o.hit, pal: o.pal, accent: o.accent, multi: true,
      shape: o.shape, colour: o.colour, timing: o.timing + ' Trúng ' + hits + ' trên 6 hình nộm.',
      shake: o.shake, build() { return {}; }, layers: L,
    });
  }

  /* ============ 1. Lửa: cầu lửa nổ, lửa lan theo vòng trên đất ============ */
  {
    const dur = 4.6, H = .55, SPD = 280, RAD = 118, tgt = 1, BURST = find('burst2');
    let C = [0, 0];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        const T0 = U[tgt]; C = [plain(T0, H), T0.y0];
        const d = gdist(C[0], C[1], plain(u, H), u.y0);
        if (d > RAD) return {};
        const hit = H + (u === T0 ? 0 : d / SPD), sd = Math.sign(plain(u, H) - C[0]) || 1;
        return {
          hit, flash: '#ffe2b0', sts: [{ id: 'st_burn_ring', t0: hit + .06, t1: dur - .05 }],
          off: t => [sd * 6 * Math.sin(Math.PI * inv(hit, hit + .35, t)) * (t > hit ? 1 : 0), 0],
          tint: t => t > hit ? ['#ff8a2a', .16 + .06 * Math.sin(t * 13 + u.i)] : null,
        };
      },
    });
    // the fireball flies from the left in an arc to the target's waist
    const from = [-24, 250];
    const ballAt = t => { const u = inv(0, H, t), to = [C[0], C[1] - WAIST * R.U[tgt].k]; return [lerp(from[0], to[0], u), lerp(from[1], to[1], u) - 50 * Math.sin(Math.PI * u), u]; };
    function fireball(c, t) {
      if (t > H) return;
      const [x, y] = ballAt(t), [x2, y2] = ballAt(Math.max(0, t - .02)), a = Math.atan2(y - y2, x - x2);
      c.save(); c.translate(x, y); c.rotate(a);
      const tail = (len, w0) => { const cl = arr(14, i => [-len * i / 13, 2.2 * Math.sin(i * .9 - t * 40) * i / 13]); return ribbon(cl, cl.map((q, i) => w0 * (1 - i / 13) ** .8 + .3)); };
      const o = new Path2D(); o.addPath(circ(0, 0, 9)); o.addPath(tail(38, 18));
      c.globalCompositeOperation = 'lighter'; soft(c, o, FIRE.hot, .75, 12); soft(c, o, FIRE.far, .5, 26); c.globalCompositeOperation = 'source-over';
      fillP(c, o, FIRE.rim);
      const m = new Path2D(); m.addPath(circ(1, 0, 6.2)); m.addPath(tail(26, 11)); fillP(c, m, FIRE.mid);
      const k = new Path2D(); k.addPath(circ(2, 0, 3.6)); k.addPath(tail(14, 6)); fillP(c, k, FIRE.core);
      c.restore();
    }
    // a low ring of flames that runs out over the ground from the blast
    function fireRing(c, t) {
      const r = (t - H) * SPD; if (t < H || r > RAD + 40) return;
      const f = 1 - inv(RAD - 20, RAD + 40, r), ry = r * KS;
      c.save();
      const band = new Path2D(); band.ellipse(C[0], C[1], r + 5, ry + 4, 0, 0, TAU); band.ellipse(C[0], C[1], Math.max(.1, r - 5), Math.max(.1, ry - 3), 0, 0, TAU, true);
      c.globalCompositeOperation = 'lighter'; soft(c, band, FIRE.hot, .6 * f, 10); c.globalCompositeOperation = 'source-over';
      c.fillStyle = rgba(FIRE.rim, .85 * f); c.fill(band, 'evenodd');
      const inner = new Path2D(); inner.ellipse(C[0], C[1], r + 1.5, ry + 1, 0, 0, TAU); inner.ellipse(C[0], C[1], Math.max(.1, r - 1.5), Math.max(.1, ry - 1), 0, 0, TAU, true);
      c.fillStyle = rgba(FIRE.core, .8 * f); c.fill(inner, 'evenodd');
      c.restore();
    }
    function ringFlames(t, front) {
      const r = (t - H) * SPD; if (t < H || r > RAD + 40) return [];
      const f = 1 - inv(RAD - 20, RAD + 40, r), out = [];
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU + .2, x = C[0] + Math.cos(a) * r, y = C[1] + Math.sin(a) * r * KS;
        if ((Math.sin(a) > 0) !== front) continue;
        const h = (10 + 5 * n2(i * 3.1, t * 6)) * f * Math.min(1, r / 30);
        out.push({ y, draw: c => flame(c, x, y + 1, 3.4, h, 1.5 * n2(i, t * 5)) });
      }
      return out;
    }
    spreadCard({
      id: 'sp_fire_ball', name: 'Lan: Lửa (cầu lửa)', title: 'Cầu lửa nổ giữa đám đông, vòng lửa lan trên đất, quân trong vòng bị cháy', dur, hit: H, R,
      pal: ['#4a0c06', '#b8300c', '#f0561c', '#ff8a2a', '#ffad3a', '#fff1c6', '#fff8e2'], accent: '#ff8a2a',
      shape: 'Cầu lửa ba tông (đỏ cam chứa cam chứa kem) kéo đuôi lượn bay tới từ bên trái, trúng hình nộm giữa hàng sau rồi nổ bằng "Lửa tái tạo 2" thu nhỏ. Từ chỗ nổ một vòng lửa thấp chạy ra trên mặt đất; vòng chạm tới quân nào thì quân đó chớp sáng, bị hất nhẹ ra ngoài và mang "Cháy (vòng quay)". Quân ngoài vòng vẫn đi bình thường, cho thấy rõ tầm nổ.',
      colour: 'Như "Lửa tái tạo 2": #f0561c, #ffad3a, #fff1c6, quầng #ff5a14 và #b8300c. Quân cháy hơi ngả cam.',
      timing: 'Cầu lửa bay 0,55 s, nổ ở 0,55 s, vòng lửa chạy ra ' + SPD + ' px/s tới tầm ' + RAD + ' px, quân trúng muộn dần theo khoảng cách. Trạng thái cháy bám tới cuối.',
      shake: t => 3 * Math.max(0, 1 - Math.abs(t - H) / .25) ** 2,
      ground: (c, t) => { fireRing(c, t); if (t >= H) { const f = 1 - inv(H + .8, dur, t); c.fillStyle = rgba(FIRE.scorch, .45 * f); c.beginPath(); c.ellipse(C[0], C[1] + 2, 34, 12, 0, 0, TAU); c.fill(); } },
      groundName: 'Vòng lửa và vết cháy', groundDesc: 'Vòng lửa thấp chạy ra từ chỗ nổ (dải đỏ cam viền kem, quầng nhòe), vết cháy sẫm ở tâm.',
      props: t => [...ringFlames(t, false).map(p => Object.assign(p, { y: p.y - .5 })), ...ringFlames(t, true),
        { y: C[1] + .5, draw: c => { playAt(c, BURST, t - H + BURST.hit, C[0], C[1], .6, true); playAt(c, BURST, t - H + BURST.hit, C[0], C[1], .6, false); } }],
      unitsDesc: 'Ngọn lửa trên vòng lửa và vụ nổ "Lửa tái tạo 2" đứng chung hàng với các hình nộm theo độ xa.',
      over: (c, t) => fireball(c, t), overName: 'Cầu lửa', overDesc: 'Cầu lửa ba tông kéo đuôi bay tới theo đường cong.',
    });
  }

  /* ============ 2. Lửa: vùng đất cháy, quân bước vào thì bắt lửa ============ */
  {
    const dur = 5.6, V0 = 30, Z = { x: 188, y: 362, rx: 66, ry: 50 };
    const inZ = (x, y) => ((x - Z.x) / Z.rx) ** 2 + ((y - Z.y) / Z.ry) ** 2 < 1;
    const R = group({
      dur, v: V0, shift: 70, spec(u, plain) {
        let hit = null; for (let t = 0; t < dur; t += DT) if (inZ(plain(u, t), u.y0)) { hit = t; break; }
        if (hit == null) return {};
        return { hit, flash: '#ffe2b0', sts: [{ id: 'st_burn_ring', t0: hit + .04, t1: dur - .05 }], tint: t => t > hit ? ['#ff8a2a', .15 + .06 * Math.sin(t * 13 + u.i)] : null };
      },
    });
    const r0 = rng(31);
    const SPOT = []; for (let k = 0; SPOT.length < 13 && k < 600; k++) { const x = Z.x + r0.r(-1, 1) * Z.rx * .9, y = Z.y + r0.r(-1, 1) * Z.ry * .82; if (inZ(x, y) && SPOT.every(s => Math.hypot(s.x - x, (s.y - y) * 1.5) > 24)) SPOT.push({ x, y, s: r0.r(.8, 1.25), ph: r0.r(0, 9) }); }
    const grow = t => ease.outQ(inv(0, .45, t)) * (1 - inv(dur - .4, dur, t));
    const flameH = (s, t) => (17 + 6 * n2(s.ph, t * 5)) * s.s * grow(t);
    spreadCard({
      id: 'sp_fire_ground', name: 'Lan: Lửa (đất cháy)', title: 'Vùng đất cháy trên đường, quân đi qua thì bắt lửa', dur, hit: .5, R,
      pal: ['#2a1208', '#b8300c', '#f0561c', '#ff8a2a', '#ffad3a', '#fff1c6', '#fff8e2'], accent: '#ff8a2a',
      shape: 'Một vùng đất cháy nằm trên đường: nền đất sém, ánh lửa hắt lên mặt đất và khoảng mười ngọn lửa ba tông nhỏ (như lửa trạng thái) lay theo nhiễu. Hình nộm đi từ phải sang, bước vào vùng là chớp sáng và mang "Cháy (vòng quay)", ra khỏi vùng vẫn cháy. Ngọn lửa đứng chung hàng với hình nộm nên quân đi giữa đám lửa.',
      colour: 'Đất sém #2a1208, ánh lửa #ff5a14 nhòe, ngọn lửa #f0561c chứa #ffad3a chứa #fff1c6.',
      timing: 'Vùng lửa bùng lên trong 0,45 s rồi cháy suốt, tắt ở 0,4 s cuối; quân đi ' + V0 + ' px/s nên bắt lửa lần lượt theo thứ tự tới vùng.',
      ground: (c, t) => {
        const g = grow(t); if (g <= 0) return;
        const p = ell(Z.x, Z.y, Z.rx * (.9 + .1 * g), Z.ry * (.9 + .1 * g));
        c.save(); c.clip(p); const gr = c.createRadialGradient(Z.x, Z.y, 0, Z.x, Z.y, Z.rx);
        gr.addColorStop(0, rgba(FIRE.scorch, .6 * g)); gr.addColorStop(.75, rgba(FIRE.scorch, .45 * g)); gr.addColorStop(1, rgba(FIRE.scorch, 0));
        c.save(); c.translate(Z.x, Z.y); c.scale(1, Z.ry / Z.rx); c.translate(-Z.x, -Z.y); c.fillStyle = gr; c.fillRect(Z.x - Z.rx, Z.y - Z.rx, Z.rx * 2, Z.rx * 2); c.restore(); c.restore();
        c.save(); c.globalCompositeOperation = 'lighter'; soft(c, ell(Z.x, Z.y, Z.rx * .7, Z.ry * .6), FIRE.hot, (.3 + .06 * Math.sin(t * 9)) * g, 22);
        const base = new Path2D(); for (const s of SPOT) base.addPath(ell(s.x, s.y, 7 * s.s, 3 * s.s)); soft(c, base, '#ffad3a', .5 * g, 6); c.restore();
      },
      groundName: 'Đất sém và ánh lửa', groundDesc: 'Nền đất sém sẫm, ánh lửa nhòe hắt lên mặt đất, chấm sáng dưới gốc mỗi ngọn lửa.',
      props: t => SPOT.map((s, i) => ({ y: s.y, draw: c => { const h = flameH(s, t); if (h < 1) return; c.save(); c.globalCompositeOperation = 'lighter'; soft(c, flameP(s.x, s.y, 5.6 * s.s, h, 0), FIRE.hot, .55, 8); c.restore(); flame(c, s.x, s.y, 5.6 * s.s, h, 2 * n2(i * 2.3, t * 4)); } })),
      unitsDesc: 'Các ngọn lửa của vùng cháy đứng chung hàng với hình nộm theo độ xa.',
    });
  }

  /* ============ 3. Sét: đánh một quân, sét nhảy dây chuyền qua các quân khác ============ */
  {
    const dur = 4.4, SET2 = find('lightning2'), H = SET2.hit, HOP = .15, first = 1;
    const order = [];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        if (!order.length) {
          order.push(U[first]); const left = U.filter(x => x !== U[first]);
          while (left.length) { const a = order[order.length - 1], ta = H + HOP * (order.length - 1); left.sort((p, q) => gdist(plain(a, ta), a.y0, plain(p, ta), p.y0) - gdist(plain(a, ta), a.y0, plain(q, ta), q.y0)); order.push(left.shift()); }
        }
        const j = order.indexOf(u), hit = H + HOP * j;
        return { hit, flash: '#e4f8ff', sts: [{ id: 'st_shock_ring', t0: hit + .05, t1: dur - .05 }], mult: stopM(hit, hit + .6), jit: t => t > hit && t < hit + .6 ? 1.6 * (1 - inv(hit, hit + .6, t)) : 0, tint: t => t > hit ? ['#a8e6ff', .1 + .08 * Math.abs(Math.sin(t * 23 + u.i))] : null };
      },
    });
    const T0 = order[0];
    const strikeAt = [R.plain(T0, H), T0.y0];
    // one hop: a bolt in the Sét 2 style from the last dummy's chest to the next one's, growing toward the target, then
    // going out from the source end; it changes shape once while alive
    function hopShape(a, b, j, t, hit) {
      const seed = j * 7 + (t > hit + .08 ? 3 : 0), pts = bolt(rng(seed + 11), a[0], a[1], b[0], b[1], Math.hypot(b[0] - a[0], b[1] - a[1]) * .18, 4);
      const ws = pts.map((q, i) => lerp(4.6, 1.8, i / (pts.length - 1)));
      const D = B2.dense(pts, ws, 3), n = D.P.length;
      const head = Math.ceil(n * ease.outQ(inv(hit - .045, hit, t))), tail = Math.floor(n * ease.inQ(inv(hit + .1, hit + .26, t)));
      if (head - tail < 3) return null;
      return { P: D.P.slice(tail, head), W: D.W.slice(tail, head).map((w, i, A) => w * Math.min(1, i / 3 + .2, (A.length - i) / 3 + .2)), seed: seed + 1 };
    }
    function hops(c, t) {
      if (!B2) return;
      const list = [];
      for (let j = 1; j < order.length; j++) {
        const hit = H + HOP * j; if (t < hit - .05 || t > hit + .3) continue;
        const s = hopShape(R.chest(order[j - 1], t), R.chest(order[j], t), j, t, hit); if (s) list.push(s);
      }
      if (!list.length) return;
      c.save(); c.globalCompositeOperation = 'lighter'; B2.glowShapes(c, list, 1); c.restore();
      B2.fillShapes(c, list);
      // a white spark where each hop lands
      for (let j = 1; j < order.length; j++) {
        const hit = H + HOP * j, f = flashA(t, hit, .16); if (f <= 0) continue;
        const [x, y] = R.chest(order[j], t);
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(B2.LC.near, .8 * f); star(c, x, y, 16 * f + 4, .16); c.fillStyle = rgba(B2.LC.core, f); star(c, x, y, 9 * f + 2, .14); c.restore();
      }
    }
    spreadCard({
      id: 'sp_lightning', name: 'Lan: Sét (dây chuyền)', title: 'Sét đánh một quân rồi nhảy dây chuyền qua các quân gần nhất', dur, hit: H, R,
      pal: ['#0b1640', '#1d47d6', '#2f7dff', '#5fc4ff', '#a8e6ff', '#e4f8ff', '#ffffff'], accent: '#7fd8ff',
      shape: '"Sét 2" đánh từ trời xuống hình nộm giữa hàng sau. Từ ngực quân đó một tia sét cùng kiểu (lõi trắng to, viền xanh mảnh, quầng hai tầng, mép rách) mọc về ngực quân gần nhất chưa bị đánh, rồi từ đó sang quân kế tiếp, lần lượt qua cả nhóm; mỗi tia mọc về phía đích, đổi hình một lần rồi tắt từ đầu nguồn. Chỗ tia chạm có sao chớp trắng. Quân trúng giật tại chỗ, đứng khựng 0,6 s rồi đi tiếp với "Tê điện (vòng quay)".',
      colour: 'Màu "Sét 2": lõi #f2fcff, viền #5fc4ff, quầng #7fd8ff và #2a6cff; quân bị điện hơi ngả xanh nhấp nháy.',
      timing: 'Sét đánh ở ' + fmt(H) + ' s, mỗi bước nhảy cách nhau ' + fmt(HOP) + ' s (mọc 0,045 s, sống 0,1 s, tắt 0,16 s), cả nhóm trúng trong khoảng 0,75 s.',
      shake: t => 3 * Math.max(0, 1 - Math.abs(t - H) / .2) ** 2,
      ground: (c, t) => playAt(c, SET2, t, strikeAt[0], strikeAt[1], .78, true),
      groundName: 'Nứt đất của "Sét 2"', groundDesc: 'Vết nứt xanh của "Sét 2" dưới chân quân bị đánh đầu tiên.',
      over: (c, t) => { playAt(c, SET2, t, strikeAt[0], strikeAt[1], .78, false); hops(c, t); },
      overName: 'Sét đánh và sét nhảy', overDesc: 'Tia "Sét 2" từ trời xuống quân đầu, rồi các tia nhảy từ ngực quân này sang ngực quân gần nhất.',
    });
  }

  /* ============ 4. Đất: đập đất, sóng chấn lan ra, quân bị hất lên rồi choáng ============ */
  {
    const dur = 5.2, E2 = find('earth2'), H = E2.hit, SPD = 230, RAD = 230, STUN = 2.1;
    const RC = { dark: '#5e4430', mid: '#86643f', top: '#dcc191', light: '#b18c5c', seam: '#ffd36a', dust: '#b9a58a' };
    let C = [0, 0];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        C = [U.reduce((s, x) => s + plain(x, H), 0) / U.length - 4, 362];
        const d = gdist(C[0], C[1], plain(u, H), u.y0); if (d > RAD) return {};
        const hit = H + .05 + d / SPD;
        return {
          hit, flash: '#f4e6c2', sts: [{ id: 'st_stun_ring', t0: hit + .38, t1: hit + .38 + STUN, pivot: 100 }], mult: stopM(hit, hit + .38 + STUN),
          off: t => [0, -17 * Math.sin(Math.PI * clamp(inv(hit, hit + .38, t), 0, 1)) * (t >= hit && t <= hit + .38 ? 1 : 0)],
          lean: t => t > hit + .38 && t < hit + .38 + STUN ? .1 * Math.sin((t - hit) * 8) * (1 - inv(hit + STUN - .2, hit + .38 + STUN, t)) : 0,
        };
      },
    });
    // the ground shock: a thin crack ring with a gold seam running out, dust lifting where it passes
    function shock(c, t) {
      const r = (t - H - .05) * SPD; if (r < 0 || r > RAD + 50) return;
      const f = 1 - inv(RAD - 30, RAD + 50, r), ry = r * KS;
      const band = (w, wy) => { const p = new Path2D(); p.ellipse(C[0], C[1], r + w, ry + wy, 0, 0, TAU); p.ellipse(C[0], C[1], Math.max(.1, r - w), Math.max(.1, ry - wy), 0, 0, TAU, true); return p; };
      c.save(); c.fillStyle = rgba(RC.dark, .7 * f); c.fill(band(3, 2), 'evenodd');
      c.globalCompositeOperation = 'lighter'; soft(c, band(2, 1.5), RC.seam, .6 * f, 8); c.fillStyle = rgba(RC.seam, .8 * f); c.fill(band(1, .7), 'evenodd'); c.restore();
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = C[0] + Math.cos(a) * r, y = C[1] + Math.sin(a) * ry, rr = 10 * f * (.8 + .4 * Math.abs(n2(i, 3))); fillP(c, ell(x, y - rr * .3, rr, rr * .55), RC.dust, .28 * f); }
    }
    // three small slabs pop up under a dummy when the wave reaches it and sink back
    function slabs(u, t) {
      const h0 = u.hit; if (h0 == null || t < h0 || t > h0 + .9) return [];
      const q = t - h0, up = ease.outBack(inv(0, .12, q), 2) * (1 - ease.inQ(inv(.45, .9, q))), x = R.pose(u, h0).x, k = u.k, out = [];
      for (const [dx, dy, w, h] of [[-15, -3, 11, 15], [14, -2, 10, 12], [2, 5, 12, 10]]) {
        const X = x + dx * k, Y = u.y0 + dy * k, hh = h * k * up, ww = w * k;
        out.push({ y: Y, draw: c => { if (hh < .5) return; const sl = new Path2D(); sl.roundRect(X - ww / 2, Y - hh, ww, hh, 2.5 * k); fillP(c, sl, RC.mid); const tp = new Path2D(); tp.roundRect(X - ww / 2, Y - hh, ww, Math.min(hh, 4 * k), 2.5 * k); fillP(c, tp, RC.top); const sd = new Path2D(); sd.rect(X + ww * .15, Y - hh + 4 * k, ww * .35, Math.max(0, hh - 4 * k)); fillP(c, sd, RC.dark, .55); } });
      }
      return out;
    }
    spreadCard({
      id: 'sp_earth', name: 'Lan: Đất (choáng)', title: 'Đập đất giữa đám đông, sóng chấn lan ra, quân bị hất lên rồi choáng', dur, hit: H, R,
      pal: ['#1a120b', '#3b2a1b', '#5e4430', '#86643f', '#b18c5c', '#dcc191', '#f4e6c2'], accent: '#ffd36a',
      shape: '"Đất 2" (núi đá trồi) thu nhỏ đập xuống giữa nhóm. Từ đó một vòng nứt mảnh có khe sáng vàng chạy ra trên mặt đất, bụi bốc theo vòng. Vòng chạm tới quân nào thì ba phiến đá nhỏ bật lên dưới chân quân đó, quân bị hất lên rồi rơi xuống, đứng lắc lư tại chỗ với "Choáng (vòng quay)" (ba sao vàng quay trên đầu) rồi đi tiếp khi hết choáng.',
      colour: 'Đá và khe sáng của "Đất 2": nâu #86643f, mặt trên #dcc191, mặt tối #5e4430, khe vàng #ffd36a; sao choáng vàng #f7b733 lõi #fff1b8.',
      timing: 'Đập đất ở ' + fmt(H) + ' s, sóng chấn chạy ' + SPD + ' px/s, quân bị hất 0,38 s rồi choáng ' + fmt(STUN) + ' s, không đi được trong lúc choáng.',
      shake: t => 4 * Math.max(0, 1 - Math.abs(t - H) / .3) ** 2,
      ground: (c, t) => shock(c, t), groundName: 'Sóng chấn', groundDesc: 'Vòng nứt mảnh có khe sáng vàng chạy ra trên đất, bụi bốc theo vòng.',
      props: t => [{ y: C[1], draw: c => { playAt(c, E2, t, C[0], C[1], .42, true); playAt(c, E2, t, C[0], C[1], .42, false); } }, ...R.U.flatMap(u => slabs(u, t))],
      unitsDesc: '"Đất 2" thu nhỏ và các phiến đá bật dưới chân đứng chung hàng với hình nộm theo độ xa.',
    });
  }

  /* ============ 5. Nước: đòn nước trúng một quân, nước té bắn sang quân bên cạnh, làm chậm ============ */
  {
    const dur = 5.0, SHOT = find('water_shot2'), SPL = find('water_splash2'), H = SHOT.hit, RAD = 190, tgt = 0;
    const BALL = { dark: '#134a98', mid: '#2486d8', light: '#5cc0f6', core: '#bff0ff', spec: '#f4fdff', glow: '#4cc8ff' };
    let C = [0, 0];
    const fly = [];
    const R = group({
      dur, v: 16, spec(u, plain, U) {
        const T0 = U[tgt]; C = [plain(T0, H), T0.y0];
        const d = gdist(C[0], C[1], plain(u, H), u.y0); if (d > RAD) return {};
        let hit = H;
        if (u !== T0) { const t0 = H + .06, tf = .32 + d / 700; hit = t0 + tf; fly.push({ u, t0, tf, h: 34 + d * .18 }); }
        return { hit, flash: '#e8fdff', sts: [{ id: 'st_slow_water', t0: hit + .05, t1: dur - .05, pivot: 0 }], mult: slowM(hit, 99, .35), tint: t => t > hit ? ['#4ab2f2', .14] : null };
      },
    });
    // a water drop (the water ball's tones, small) flying in an arc from the hit to a neighbour, a few droplets behind
    function drops(c, t) {
      for (const f of fly) {
        const q = (t - f.t0) / f.tf; if (q < 0 || q > 1) continue;
        const a = R.waist(R.U[tgt], f.t0), b = R.waist(f.u, f.t0 + f.tf);
        const pos = s => [lerp(a[0], b[0], s), lerp(a[1], b[1], s) - f.h * 4 * s * (1 - s)];
        const [x, y] = pos(q), [x2, y2] = pos(Math.max(0, q - .04)), ang = Math.atan2(y - y2, x - x2), r = 5.2;
        c.save(); c.translate(x, y); c.rotate(ang);
        const body = new Path2D(); body.ellipse(0, 0, r * 1.25, r * .92, 0, 0, TAU);
        c.save(); c.globalCompositeOperation = 'lighter'; soft(c, body, BALL.glow, .45, 7); c.restore();
        fillP(c, body, BALL.mid); fillP(c, ell(-.6, -r * .2, r * .85, r * .6), BALL.light); fillP(c, circ(r * .35, -r * .35, r * .28), BALL.spec);
        c.restore();
        for (let i = 1; i <= 3; i++) { const [dx, dy] = pos(Math.max(0, q - i * .07)); fillP(c, circ(dx, dy, 2.2 - i * .45), BALL.light, .8 - i * .2); }
      }
    }
    spreadCard({
      id: 'sp_water', name: 'Lan: Nước (làm chậm)', title: 'Cầu nước trúng một quân, nước té bắn sang các quân gần, quân ướt đi chậm lại', dur, hit: H, R,
      pal: ['#0b2a5c', '#134a98', '#2470d2', '#4ab2f2', '#b4efff', '#e8fdff', '#ffffff'], accent: '#4ab2f2',
      shape: '"Đòn bắn nước 2" (cầu nước bay tới, té nước) trúng hình nộm đầu hàng. Từ chỗ trúng vài giọt nước to (tông của quả cầu nước: xanh giữa, mặt sáng, chấm trắng, kéo ba giọt nhỏ) bay vòng cung sang từng quân trong tầm, chạm vào thì té một "Nước té 2" nhỏ. Quân ướt mang "Chậm do nước (vòng quay)" ở chân và đi chậm còn khoảng 35 % tốc độ; quân ngoài tầm đi bình thường nên nhìn thấy rõ chênh tốc độ.',
      colour: 'Màu quả cầu nước: #2486d8, #5cc0f6, #f4fdff, quầng #4cc8ff; chân quân ướt ngả xanh #4ab2f2.',
      timing: 'Cầu nước trúng ở ' + fmt(H) + ' s, giọt bay 0,3 đến 0,6 s tuỳ xa gần, quân chậm dần trong 0,35 s sau khi ướt.',
      props: t => [{ y: R.U[tgt].y0 + .5, draw: c => { playAt(c, SHOT, t, C[0], C[1], .72, true); playAt(c, SHOT, t, C[0], C[1], .72, false); } },
        ...fly.map(f => { const land = f.t0 + f.tf; return { y: f.u.y0 + .5, draw: c => { const p = R.pose(f.u, land); playAt(c, SPL, t - land + SPL.hit, p.x, p.y - 26 * f.u.k, .38, true); playAt(c, SPL, t - land + SPL.hit, p.x, p.y - 26 * f.u.k, .38, false); } }; })],
      unitsDesc: '"Đòn bắn nước 2" và các "Nước té 2" nhỏ đứng chung hàng với hình nộm theo độ xa.',
      over: (c, t) => drops(c, t), overName: 'Giọt nước bắn sang', overDesc: 'Giọt nước to bay vòng cung từ chỗ trúng sang ngực từng quân trong tầm.',
    });
  }

  /* ============ 6. Băng: băng nhọn trồi trúng một quân, sương băng lan trên đất, quân chạm sương đi chậm ============ */
  {
    const dur = 5.2, ICE = find('ice4'), H = ICE.hit, SPD = 200, RAD = 230, tgt = 1;
    const IC = { a: '#aee4fb', b: '#d8f3ff', rim: '#f6fdff', glow: '#8fdcff', deep: '#7cc8f0' };
    let C = [0, 0];
    const R = group({
      dur, v: 16, spec(u, plain, U) {
        const T0 = U[tgt]; C = [plain(T0, H), T0.y0];
        const d = gdist(C[0], C[1], plain(u, H), u.y0); if (d > RAD) return {};
        const hit = H + d / SPD;
        return { hit, flash: '#f6fdff', sts: [{ id: 'st_slow_ice', t0: hit + .05, t1: dur - .05, pivot: 0 }], mult: slowM(hit, 99, .22, .4), tint: t => t > hit ? ['#bfeaff', .5 * ease.outQ(inv(hit, hit + .5, t)), 30 + 70 * ease.outQ(inv(hit, hit + .5, t))] : null };
      },
    });
    // the frost sheet: an uneven ellipse growing out over the ground, two pale tones and a bright advancing edge
    const far = () => Math.max(...R.U.filter(u => u.hit != null).map(u => (u.hit - H) * SPD)) + 22;
    const rad = t => Math.min(far(), Math.max(0, (t - H) * SPD));
    function sheet(c, t) {
      const r = rad(t); if (r <= 1) return;
      // once the edge has reached the last dummy the sheet melts away; the frost stays only at their feet (status)
      const tEnd = H + far() / SPD, fa = 1 - inv(tEnd, tEnd + .9, t), edge = 1 - inv(far() - 30, far(), r);
      if (fa <= 0) return;
      const shape = (rr, sd) => { const p = new Path2D(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, w = rr * (1 + .1 * n2(Math.cos(a) * 1.6 + sd, Math.sin(a) * 1.6)); i ? p.lineTo(C[0] + Math.cos(a) * w, C[1] + Math.sin(a) * w * KS) : p.moveTo(C[0] + Math.cos(a) * w, C[1] + Math.sin(a) * w * KS); } p.closePath(); return p; };
      const outer = shape(r, 2), inner = shape(r * .78, 5);
      fillP(c, outer, IC.a, .17 * fa); fillP(c, inner, IC.b, .12 * fa);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(IC.rim, .55 * fa * (.35 + .65 * edge)); c.lineWidth = 2; c.stroke(outer); soft(c, outer, IC.glow, .2 * fa * edge, 6); c.restore();
      // a few straight cracks of light from the centre
      c.save(); c.clip(outer); c.strokeStyle = rgba(IC.rim, .22 * fa); c.lineWidth = 1;
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, L = r * (.6 + .3 * Math.abs(n2(i, 1))); c.beginPath(); c.moveTo(C[0], C[1]); c.lineTo(C[0] + Math.cos(a) * L * .5 + 4 * n2(i, 3), C[1] + Math.sin(a) * L * .5 * KS); c.lineTo(C[0] + Math.cos(a + .1) * L, C[1] + Math.sin(a + .1) * L * KS); c.stroke(); }
      c.restore();
      // glints that twinkle on the sheet
      for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = r * (.3 + .6 * ((i * .37) % 1)), x = C[0] + Math.cos(a) * rr, y = C[1] + Math.sin(a) * rr * KS, g = Math.max(0, Math.sin(t * 5 + i * 1.7)) ** 6 * fa; if (g > .02) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(IC.rim, g); star(c, x, y, 6 * g + 1, .16); c.restore(); } }
    }
    spreadCard({
      id: 'sp_ice', name: 'Lan: Băng (làm chậm)', title: 'Băng nhọn trồi trúng một quân, sương băng lan trên đất, quân chạm sương đi chậm hẳn', dur, hit: H, R,
      pal: ['#0f2238', '#24508f', '#3d86c8', '#7cc8f0', '#aee4fb', '#d8f3ff', '#ffffff'], accent: '#8fdcff',
      shape: '"Băng 4 (nhọn)" thu nhỏ trồi lên dưới hình nộm giữa hàng sau. Từ đó một mảng sương băng mỏng (hai tông xanh băng nhạt, mép sáng đang lan, vài vệt nứt sáng, sao lóe) loang ra trên mặt đất; sương chạm tới quân nào thì sương leo từ chân lên thân quân đó, quân mang "Chậm do băng (vòng quay)" và đi chậm còn khoảng 22 % tốc độ, chậm hơn nước.',
      colour: 'Màu băng của "Băng 2": #aee4fb, #d8f3ff, mép #f6fdff, quầng #8fdcff; thân quân phủ sương #bfeaff từ chân lên.',
      timing: 'Băng trồi ở ' + fmt(H) + ' s, sương lan ' + SPD + ' px/s, sương leo lên thân trong 0,5 s, quân chậm dần trong 0,4 s; mảng sương tan trong 0,9 s sau khi tới quân xa nhất, chỉ còn sương dưới chân từng quân.',
      shake: t => 2.5 * Math.max(0, 1 - Math.abs(t - H) / .25) ** 2,
      ground: (c, t) => sheet(c, t), groundName: 'Sương băng lan', groundDesc: 'Mảng sương băng loang ra trên đất từ chỗ trúng, mép sáng, vệt nứt sáng, sao lóe.',
      props: t => [{ y: C[1] + .5, draw: c => { playAt(c, ICE, t, C[0], C[1], .4, true); playAt(c, ICE, t, C[0], C[1], .4, false); } }],
      unitsDesc: '"Băng 4 (nhọn)" thu nhỏ đứng chung hàng với hình nộm theo độ xa.',
    });
  }

  /* ============ 7. Gió (đề xuất): lốc xoáy đi ngược đường, cuốn quân hất lùi về sau rồi trói tại chỗ ============ */
  {
    const dur = 5.2, WC = find('wind_c'), T0 = .15, T1 = 2.4, X0 = 96, X1 = 440, Y = 362, PUSH = 64, CARRY = .6, ROOT = 1.6;
    const tx = t => lerp(X0, X1, ease.inOut(inv(T0, T1, t)));
    const R = group({
      dur, v: 16, spec(u, plain) {
        let hit = null; for (let t = T0 + .1; t < T1; t += DT) if (tx(t) >= plain(u, t) - 6) { hit = t; break; }
        if (hit == null) return {};
        const e = hit + CARRY;
        return {
          hit, flash: '#effff9', sts: [{ id: 'st_wind_ring', t0: e - .1, t1: e + ROOT }], mult: stopM(hit, e + ROOT),
          off: t => t < hit ? [0, 0] : [PUSH * ease.outQ(inv(hit, e, t)), -22 * Math.sin(Math.PI * inv(hit, e, t))],
          lean: t => t > hit && t < e ? .5 * Math.sin(Math.PI * inv(hit, e, t)) * Math.sin((t - hit) * 18) : 0,
        };
      },
    });
    spreadCard({
      id: 'sp_wind', name: 'Lan: Gió (đẩy lùi, đề xuất)', title: 'Lốc xoáy đi ngược đường qua cả nhóm, cuốn quân hất lùi rồi trói tại chỗ', dur, hit: .45, R,
      pal: ['#1f5f56', '#2a8a7a', '#4fc0a8', '#7fdcc4', '#9ee8d2', '#d8fff2', '#ffffff'], accent: '#4fc0a8',
      shape: 'Đề xuất cho gió: gió đẩy lùi quân về phía sau đường (rất hợp thủ thành). "Gió C: lốc xoáy 2" thu nhỏ chạy từ trái sang phải, ngược chiều quân đi, quét qua cả nhóm. Lốc chạm quân nào thì cuốn quân đó lên, xoay lắc, ném lùi về sau khoảng 64 px, rơi xuống mang "Trói gió (vòng quay)" và đứng yên 1,6 s rồi mới đi tiếp.',
      colour: 'Màu gió đã duyệt: dải #4fc0a8 lõi #effff9, quầng #8dffe0, bụi nhạt, lá hai tông.',
      timing: 'Lốc chạy từ ' + fmt(T0) + ' s tới ' + fmt(T1) + ' s (nhanh dần rồi chậm dần), mỗi quân bị cuốn ' + fmt(CARRY) + ' s, trói ' + fmt(ROOT) + ' s.',
      props: t => [{ y: Y, draw: c => { playAt(c, WC, t, tx(t), Y, .62, true); playAt(c, WC, t, tx(t), Y, .62, false); } }],
      unitsDesc: '"Gió C" thu nhỏ chạy ngang qua nhóm và đứng chung hàng với hình nộm theo độ xa.',
    });
  }

  /* ============ 8. Độc (đề xuất): độc trúng một quân rồi lây từ quân này sang quân gần nhất ============ */
  {
    const dur = 5.6, PZN = find('poison'), H = PZN.hit, first = 2, WAIT = .55, FLY = .5;
    const PZ = { dark: '#1f7034', mid: '#3aae46', body: '#76da4e', light: '#b8f46a', pale: '#eeffc8', glow: '#7dff52' };
    const spits = [];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        if (!spits.length && !U._done) {
          // infection spreads like a sickness: each sick dummy spits once (and the first one twice) at the nearest healthy one
          U._done = true; const sick = new Map([[U[first], H]]), queue = [[U[first], H, 2]];
          while (queue.length) {
            queue.sort((a, b) => a[1] - b[1]); const [a, ta, n] = queue.shift();
            for (let k = 0; k < n; k++) {
              const ts = ta + WAIT + k * .45, healthy = U.filter(x => !sick.has(x)); if (!healthy.length) break;
              healthy.sort((p, q) => gdist(plain(a, ts), a.y0, plain(p, ts), p.y0) - gdist(plain(a, ts), a.y0, plain(q, ts), q.y0));
              const b = healthy[0], tl = ts + FLY; sick.set(b, tl); spits.push({ a, b, ts, tl }); queue.push([b, tl, 1]);
            }
          }
          U._sick = sick;
        }
        const hit = U._sick.get(u); if (hit == null) return {};
        return { hit, flash: '#eeffc8', sts: [{ id: 'st_poison_ring', t0: hit + .05, t1: dur - .05 }], tint: t => t > hit ? ['#76da4e', .16 + .05 * Math.sin(t * 6 + u.i)] : null };
      },
    });
    const C = [R.plain(R.U[first], H), R.U[first].y0];
    function blobs(c, t) {
      for (const s of spits) {
        const q = (t - s.ts) / FLY; if (q < 0 || q > 1) continue;
        const a = R.chest(s.a, s.ts), b = R.chest(s.b, s.tl), hh = 30 + Math.abs(b[0] - a[0]) * .15;
        const pos = v => [lerp(a[0], b[0], v), lerp(a[1], b[1], v) - hh * 4 * v * (1 - v)];
        const [x, y] = pos(q), r = 4.6 * (1 + .1 * Math.sin(t * 30));
        c.save(); c.globalCompositeOperation = 'lighter'; soft(c, circ(x, y, r), PZ.glow, .5, 7); c.restore();
        fillP(c, circ(x, y, r), PZ.mid); fillP(c, circ(x - r * .12, y - r * .14, r * .78), PZ.body); fillP(c, circ(x - r * .24, y - r * .26, r * .5), PZ.light); fillP(c, circ(x - r * .34, y - r * .36, r * .22), PZ.pale);
        for (let i = 1; i <= 3; i++) { const [dx, dy] = pos(Math.max(0, q - i * .08)); fillP(c, circ(dx, dy + i, 2.4 - i * .5), PZ.body, .85 - i * .2); }
      }
    }
    spreadCard({
      id: 'sp_poison', name: 'Lan: Độc (lây lan, đề xuất)', title: 'Độc trúng một quân rồi lây dần từ quân bệnh sang quân lành gần nhất', dur, hit: H, R,
      pal: ['#0f3d24', '#1f7034', '#3aae46', '#76da4e', '#b8f46a', '#eeffc8', '#ffffff'], accent: '#9be24a',
      shape: 'Đề xuất cho độc: độc lây như bệnh, chậm mà chắc, khác hẳn sét nhảy tức thì. "Độc" thu nhỏ nổ dưới chân hình nộm đầu hàng phải. Quân bệnh, sau ' + fmt(WAIT) + ' s, khạc một bọt độc ba tông (kéo giọt nhỏ) bay vòng cung sang quân lành gần nhất; bọt chạm là "Độc" tí hon té dưới chân quân đó, quân đó bệnh và lại khạc tiếp, nên độc lan dần qua cả nhóm như cây chia nhánh. Quân bệnh mang "Nhiễm độc (vòng quay)", thân ngả xanh.',
      colour: 'Màu "Độc": #3aae46, #76da4e, #b8f46a, chấm #eeffc8, quầng #7dff52; thân quân bệnh ngả xanh #76da4e nhấp nhô.',
      timing: 'Độc nổ ở ' + fmt(H) + ' s; mỗi quân bệnh chờ ' + fmt(WAIT) + ' s rồi khạc, bọt bay ' + fmt(FLY) + ' s; quân đầu khạc hai lần. Cả nhóm bệnh trong khoảng 2,5 s.',
      props: t => [{ y: C[1] + .5, draw: c => { playAt(c, PZN, t, C[0], C[1], .55, true); playAt(c, PZN, t, C[0], C[1], .55, false); } },
        ...spits.map(s => ({ y: s.b.y0 + .5, draw: c => { const p = R.pose(s.b, s.tl); playAt(c, PZN, t - s.tl + H, p.x, p.y, .28, true); playAt(c, PZN, t - s.tl + H, p.x, p.y, .28, false); } }))],
      unitsDesc: '"Độc" và các "Độc" tí hon dưới chân quân mới lây đứng chung hàng với hình nộm theo độ xa.',
      over: (c, t) => blobs(c, t), overName: 'Bọt độc lây', overDesc: 'Bọt độc ba tông bay vòng cung từ quân bệnh sang quân lành gần nhất.',
    });
  }

  /* ============ 9. Bóng tối: bùng tối giữa nhóm, tua tối bò trên đất tới từng quân, quân bị suy yếu ============ */
  {
    const dur = 5.4, SH = find('shadow2'), H = .92, RAD = 220, GROW = 380;
    const DK = { outer: '#3a2650', mid: '#6a2cc0', core: '#c79cff', glow: '#7a2cff', far: '#3a0c78' };
    let C = [0, 0];
    const vines = [];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        C = [U.reduce((s, x) => s + plain(x, H), 0) / U.length + 6, 360];
        const d = gdist(C[0], C[1], plain(u, H), u.y0); if (d > RAD) return {};
        const t0 = H + .05, hit = t0 + .12 + d / GROW; vines.push({ u, t0, hit, side: u.i % 2 ? 1 : -1 });
        return { hit, flash: '#ecdcff', sts: [{ id: 'st_weak_dark', t0: hit + .05, t1: dur - .05 }], off: t => [0, 2.5 * Math.sin(Math.PI * clamp(inv(hit, hit + .25, t), 0, 1))] };
      },
    });
    // a dark vine crawling over the ground from the blast to a dummy's feet, waving sideways, then sinking back
    function vine(c, v, t) {
      if (t < v.t0 || t > v.hit + .7) return;
      const grow = ease.outQ(inv(v.t0, v.hit, t)), back = ease.inQ(inv(v.hit + .2, v.hit + .7, t));
      const end = R.pose(v.u, Math.min(t, v.hit)), b = [end.x, end.y - 1], n = 26, cl = [], ws = [];
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1); if (s > grow || s < back) continue;
        const dx = b[0] - C[0], dy = b[1] - C[1], L = Math.hypot(dx, dy) || 1, wv = v.side * 9 * Math.sin(s * 5.5 + t * 6) * Math.sin(Math.PI * s);
        cl.push([lerp(C[0], b[0], s) - dy / L * wv, lerp(C[1], b[1], s) + dx / L * wv * KS]); ws.push(lerp(7, 2.4, s));
      }
      if (cl.length < 3) return;
      const p = ribbon(cl, ws), core = ribbon(cl, ws.map(w => w * .38));
      c.save(); c.globalCompositeOperation = 'lighter'; soft(c, p, DK.glow, .55, 8); c.restore();
      fillP(c, p, DK.outer, .95); fillP(c, ribbon(cl, ws.map(w => w * .7)), DK.mid, .9); fillP(c, core, DK.core, .9);
    }
    spreadCard({
      id: 'sp_dark', name: 'Lan: Bóng tối (suy yếu)', title: 'Bóng tối bùng giữa nhóm, tua tối bò trên đất tới từng quân, quân bị suy yếu', dur, hit: H, R,
      pal: ['#1c1128', '#3a2650', '#4b1a8a', '#6a2cc0', '#8f4ae8', '#c79cff', '#ecdcff'], accent: '#8f4ae8',
      shape: '"Bóng tối 2" thu nhỏ bùng lên giữa nhóm. Từ chân đám lửa tối, mỗi quân trong tầm có một tua tối (ba tông tím than chứa tím chứa tím nhạt, quầng tím, thon dần, lượn sang hai bên) bò trên mặt đất tới chân quân đó; tua chạm thì quân chớp, khuỵu nhẹ, mang "Suy yếu bóng tối (vòng quay)": lửa tím chúc ngọn quay quanh eo, khiên vỡ đôi trên đầu (chịu thêm sát thương), thân sẫm tím. Tua rút xuống đất sau đó.',
      colour: 'Màu "Bóng tối 2": #3a2650, #6a2cc0, #c79cff, quầng #7a2cff; thân quân suy yếu phủ #2a1040.',
      timing: 'Bùng tối ở khoảng ' + fmt(H) + ' s, tua bò ' + GROW + ' px/s nên quân gần dính trước, tua rút trong 0,5 s sau khi chạm.',
      ground: (c, t) => { for (const v of vines) vine(c, v, t); }, groundName: 'Tua tối bò trên đất', groundDesc: 'Mỗi quân trong tầm một tua tối ba tông lượn trên đất từ chỗ bùng tới chân quân, chạm rồi rút.',
      props: t => [{ y: C[1], draw: c => { playAt(c, SH, t, C[0], C[1], .5, true); playAt(c, SH, t, C[0], C[1], .5, false); } }],
      unitsDesc: '"Bóng tối 2" thu nhỏ đứng chung hàng với hình nộm theo độ xa.',
    });
  }

  /* ============ 10. Ánh sáng: cột sáng đánh một quân, ánh sáng tách tia sang các quân khác, quân bị lộ điểm yếu ============ */
  {
    const dur = 5.0, LI = find('light'), H = LI.hit, tgt = 1, D0 = .14, RAD = 260;
    const LC = { outer: '#f2b632', core: '#fff8dc', glow: '#ffe08a', spark: '#fffbe8' };
    let C = [0, 0];
    const R = group({
      dur, v: 14, spec(u, plain, U) {
        const T0 = U[tgt]; C = [plain(T0, H), T0.y0];
        const d = gdist(C[0], C[1], plain(u, H), u.y0); if (d > RAD) return {};
        const hit = u === T0 ? H : H + D0 + .1 + d / 1600;
        return { hit, flash: '#fffbe8', sts: [{ id: 'st_weak_light', t0: hit + .05, t1: dur - .05 }], mult: stopM(hit, hit + .25) };
      },
    });
    function rays(c, t) {
      const src = R.chest(R.U[tgt], t);
      for (const u of R.U) {
        if (u.i === tgt || u.hit == null) continue;
        const t0 = H + D0, hit = u.hit; if (t < t0 || t > hit + .4) continue;
        const grow = ease.outQ(inv(t0, hit, t)), fade = 1 - inv(hit + .1, hit + .4, t), b = R.chest(u, t);
        const cl = arr(12, i => { const s = i / 11 * grow; return [lerp(src[0], b[0], s), lerp(src[1], b[1], s)]; }), ws = cl.map((q, i) => lerp(7, 2.6, i / 11) * fade);
        const p = ribbon(cl, ws);
        c.save(); c.globalCompositeOperation = 'lighter'; soft(c, p, LC.glow, .8 * fade, 10); c.restore();
        fillP(c, p, LC.outer, .9 * fade); fillP(c, ribbon(cl, ws.map(w => w * .42)), LC.core, fade);
        const f = flashA(t, hit, .2); if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(LC.glow, .9 * f); star(c, b[0], b[1], 15 * f + 4, .15); c.fillStyle = rgba(LC.spark, f); star(c, b[0], b[1], 8 * f + 2, .14); c.restore(); }
      }
      // the struck dummy shines as the light splits off it
      const f = flashA(t, H + D0 - .02, .3); if (f > 0) { c.save(); c.globalCompositeOperation = 'lighter'; soft(c, circ(src[0], src[1], 9), LC.glow, f, 14); c.fillStyle = rgba(LC.spark, f); star(c, src[0], src[1], 18 * f + 5, .12); c.restore(); }
    }
    spreadCard({
      id: 'sp_light', name: 'Lan: Ánh sáng (suy yếu)', title: 'Cột sáng đánh một quân, ánh sáng tách tia sang các quân khác, quân bị lộ điểm yếu', dur, hit: H, R,
      pal: ['#5a3a08', '#a8680f', '#e0a024', '#f7c84a', '#ffe485', '#fff6cc', '#ffffff'], accent: '#f7c84a',
      shape: '"Ánh sáng" (cột sáng thánh) thu nhỏ đập xuống hình nộm giữa hàng sau. Quân đó lóe sáng như lăng kính rồi ánh sáng tách thành những tia thẳng (vàng kim lõi kem, thon từ quân nguồn tới quân đích, quầng vàng) bắn tới ngực từng quân khác; chỗ chạm có sao lóe. Quân trúng khựng nhẹ và mang "Suy yếu ánh sáng (vòng quay)": mảnh sáng vàng quay quanh eo, khiên vỡ vàng trên đầu (bị lộ điểm yếu, chịu thêm sát thương), thân hắt vàng.',
      colour: 'Màu "Ánh sáng": tia #f2b632 lõi #fff8dc, quầng #ffe08a, sao #fffbe8.',
      timing: 'Cột sáng đập ở ' + fmt(H) + ' s, tia tách ra sau ' + fmt(D0) + ' s, mọc tới đích trong 0,1 đến 0,25 s, tắt trong 0,3 s.',
      ground: (c, t) => playAt(c, LI, t, C[0], C[1], .55, true), groundName: 'Vòng phép của "Ánh sáng"', groundDesc: 'Các lớp sau người của "Ánh sáng" (vòng phép trên đất).',
      over: (c, t) => { playAt(c, LI, t, C[0], C[1], .55, false); rays(c, t); }, overName: 'Cột sáng và tia tách', overDesc: 'Cột sáng thánh thu nhỏ, rồi các tia sáng tách từ quân bị đánh sang từng quân khác.',
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
