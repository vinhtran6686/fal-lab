/* Element VFX Lab: one effect per element, built as layers.
 * Read docs/tools/element_vfx_lab/element-vfx-lab-guide.md for the why of each layer.
 * Layer: { id, name, role, blend, t:[a,b], back, desc, draw(c,t,S) }
 */
(function (G) {
  'use strict';
  const V = G.VFX;
  const { P, K, W, H, env, inv, ease, lerp, clamp, rng, noise, ramp, rgba, glow, puff, ellipse, ring, taper, tongue, bolt, polyline, poly, star, ball, ballVel,
    n2, fbm, ridge, curl, advect, smooth, lut, field, paint, sampleGrid, memo, ribbon, wobbleLoop, lumpy, texture, skew, metaballs, contours, chaikin, vshape, vstack, vlight } = V;
  const TAU = Math.PI * 2;
  const arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const col = (pal, x) => a => ramp(pal, x, a);
  // ground point at angle a, radius r around (cx,cy)
  const gp = (a, r, cx = P.x, cy = P.y) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * K];
  // landing time of a ballistic particle (no drag) on ground y gy
  const land = (p, g) => { const d = p.vy * p.vy + 2 * g * (p.gy - p.y); return d < 0 ? 9 : (-p.vy + Math.sqrt(d)) / g; };
  // local age helpers
  const age = (t, p) => t - p.t0;
  const decay = (t, t0, len) => (t < t0 || t > t0 + len) ? 0 : 1 - (t - t0) / len;
  // tapered angular groove (Earth 2, Earth 3, Lightning 2): wide at the start, pointed at the end, opened to q (0..1)
  function crackPoly(pts, W0, q, d0) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1); if (s > q + 1e-6 && i) break;
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      const w = W0 * (1 - s) ** .85 * clamp((q - s) / .2 + .05, 0, 1) / 2;
      L.push([pts[i][0] + ty / l * w, pts[i][1] - tx / l * w]); R.push([pts[i][0] - ty / l * w, pts[i][1] + tx / l * w]);
    }
    return { L, R };
  }

  const ELEMENTS = [];

  /* ============================ FIRE ============================ */
  {
    const hit = .42, dur = 2.0;
    const pal = ['#4a0c06', '#9a1d0c', '#d63d18', '#f2752a', '#ffad3a', '#ffde74', '#fff8e2'];
    // Hand-drawn cartoon fire, layered after the user's reference sheet (a lavender smoke burst) recoloured
    // to fire: a puff of true circles pops out, a bright pointed core burns inside it with darker drops, a
    // soft glow hugs the core; then an eraser circle opens inside each lobe, so every lobe becomes a crescent
    // with sharp tips curling round the core, floats up and is eaten; the core thins to an S strand and dies.
    // Every edge is a circular arc or a smoothed contour: no grain, every broken piece is a clean shape.
    // smoke: plum-grey, the complement of the orange core, three flat tones (shadow, base, highlight)
    const SM = { shadow: '#5e4655', base: '#7f6372', light: '#a1838d' };
    const CORE = [{ lv: 0, fill: '#ff5a1a' }, { lv: .2, fill: '#ffb347', dx: -1, dy: 2 }, { lv: .45, fill: '#fff0bf', dx: -2, dy: 5, minA: 30 }];
    const LTRAIL = lut([[0, '#6b5460', 0], [.2, '#7a606c', .2], [.45, '#8c7280', .32]], .14);
    const melt = t => ease.inOut(inv(hit + .34, hit + 1.05, t)); // puff dissolves
    // core size over time: grows into a fat oval, thins into a strand, shrinks to a small flame, dies
    const coreH = t => 175 * ease.outBack(inv(hit + .02, hit + .2, t), 1.2) * (1 - .35 * inv(hit + .5, hit + 1.1, t)) * (1 - ease.inQ(inv(hit + 1.05, dur - .12, t)) * .8) * (1 - inv(dur - .3, dur - .05, t));
    const coreW = t => 58 * ease.outBack(inv(hit + .02, hit + .2, t), 1.1) * (1 - .62 * ease.inOut(inv(hit + .4, hit + 1.0, t))) * (1 - .4 * inv(hit + 1.05, dur, t));
    // smoke lobes, true circles (centre offset px, radius, pop delay): a cumulus outline of round bumps
    const LOBES = [[-24, -214, 28, .06], [0, -178, 46, .04], [-90, -104, 34, .05], [92, -108, 34, .05], [-42, -122, 54, .02], [46, -126, 54, .02],
      [-64, -46, 44, .01], [66, -50, 46, .01], [0, -52, 58, 0]];
    // a private full-size scratch canvas with the stage's transform: shapes are cut out of each other there
    // (circle minus circle gives clean crescents with sharp tips), then copied onto the stage
    const SCR = {};
    function scratch(c, key) {
      const W = c.canvas.width, H = c.canvas.height;
      let o = SCR[key]; if (!o) { o = SCR[key] = document.createElement('canvas').getContext('2d'); }
      if (o.canvas.width !== W || o.canvas.height !== H) { o.canvas.width = W; o.canvas.height = H; }
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H);
      o.setTransform(c.getTransform()); return o;
    }
    function blit(c, o) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o.canvas, 0, 0); c.restore(); }
    const circles = (list, dx = 0, dy = 0, k = 1, add = 0) => {
      const p = new Path2D();
      for (const q of list) { const r = q.r * k + add; if (r <= .5) continue; const x = q.x + dx * q.r, y = q.y + dy * q.r; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); }
      return p;
    };
    function smokeState(t, S) {
      const p0 = t - hit; if (p0 < 0) return null;
      const m = melt(t), lobes = [];
      LOBES.forEach(([dx, dy, r, d], i) => {
        const g = ease.outBack(inv(hit + d, hit + d + .16, t), 1.7), up = -dy / 214;
        const rise = p0 * (14 + 22 * up) + m * m * (16 + 34 * up);
        const L = { x: P.x + dx * (1 + .4 * m) + 4 * n2(t * .8, i * 3.1), y: P.y + dy - rise + 3 * n2(t * .8, i * 5.7), r: r * g * (1 + .12 * m) };
        lobes.push(L);
        // each lobe has its own eraser, set toward the core (inward and a little down) and turned a bit:
        // as it grows the lobe becomes a crescent whose pointed tips curl around the core, then it is eaten
        const e = S.erasers[i], u = inv(e.t0, e.t0 + e.life, t); if (u <= 0) return;
        const ax = Math.abs(dx) < 8 ? 0 : -Math.sign(dx), a = Math.atan2(.55, ax || 0.0001) * (ax ? 1 : 0) + (ax ? 0 : Math.PI / 2) + e.turn + e.curl * u;
        const off = L.r * (.62 - .35 * u);
        L.e = ({ x: L.x + Math.cos(a) * off, y: L.y + Math.sin(a) * off, r: L.r * (.15 + 1.08 * ease.inOut(u)) });
      });
      return { lobes };
    }
    function coreField(t) {
      const H = coreH(t), Wd = coreW(t); if (H < 4 || Wd < 2) return null;
      const th = inv(hit + .4, hit + 1.0, t), sw = 22 * th + 10 * inv(hit + 1, dur, t);
      return field(P.x - 110, P.y - H - 20, P.x + 110, P.y + 12, 2, (x, y) => {
        const h = P.y + 4 - y, v = h / H; if (v > 1.08 || h < -10) return -1;
        // S-shaped spine that sways; width: round oval early, a thin strand later
        const sp = P.x + sw * Math.sin(v * 4.2 - t * 3.1) * v + 7 * n2(t * 1.3, v * 1.5);
        const oval = Math.sqrt(Math.max(0, 1 - ((v - .42) / .62) ** 2)) * Math.pow(Math.max(0, Math.min(1, (1.06 - v) / .5)), .75); // tapers to a tip
        const strand = Math.pow(Math.max(1 - v, 0), .7) * (.55 + .45 * Math.sin(v * 7 - t * 5) ** 2);
        const prof = lerp(oval, strand, th) * smooth(-6, 10, h);
        const n = fbm(x * .011 + 2.3, (y + t * 120) * .009, 2);
        return 1 - Math.abs(x - sp) / Math.max(Wd * prof, .5) + .16 * n - .15 * smooth(.85, 1.05, v);
      });
    }
    // a smooth closed outline through polygon points (quadratic curves through the midpoints)
    function smoothFill(c, pts) {
      const m = pts.length; if (m < 3) return;
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let s = mid(pts[m - 1], pts[0]); c.beginPath(); c.moveTo(s[0], s[1]);
      for (let i = 0; i < m; i++) { const e = mid(pts[i], pts[(i + 1) % m]); c.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
      c.closePath(); c.fill();
    }
    // flat tapered whip (a smooth curved stroke that grows out and retracts from its tail)
    function whip(c, pts, w, a0, a1) {
      const n = pts.length, i0 = Math.floor(a0 * (n - 1)), i1 = Math.ceil(a1 * (n - 1));
      const seg = pts.slice(i0, i1 + 1); if (seg.length < 2) return;
      const L = [], R = [];
      seg.forEach((p, k) => {
        const q = seg[Math.min(k + 1, seg.length - 1)], o = seg[Math.max(k - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1;
        const u = k / (seg.length - 1), ww = w * Math.sin(Math.PI * Math.min(u * 1.2, 1)) ** .7;
        L.push([p[0] - dy / d * ww, p[1] + dx / d * ww]); R.push([p[0] + dy / d * ww, p[1] - dx / d * ww]);
      });
      smoothFill(c, L.concat(R.reverse()));
    }
    // a teardrop: round bottom, sharp tip at the top, the tip leaning sideways
    function drop(c, x, yb, h, w, lean) {
      const N = 14, L = [], R = [];
      for (let k = 0; k <= N; k++) {
        const f = k / N, ww = f < .3 ? w * Math.sin(f / .3 * Math.PI / 2) : w * Math.pow((1 - f) / .7, 1.2);
        const cx = x + lean * f * f, cy = yb - f * h;
        L.push([cx - ww, cy]); R.push([cx + ww, cy]);
      }
      smoothFill(c, L.concat(R.reverse()));
    }
    // a flat ember: a small diamond with a lighter centre, pointing along its velocity
    function ember(c, x, y, vx, vy, s, a, hot) {
      const d = Math.hypot(vx, vy) || 1, ux = vx / d, uy = vy / d, Ln = s * (1.4 + Math.min(d * .004, 1.6));
      const pt = (f, g) => [x + ux * f - uy * g, y + uy * f + ux * g];
      const q = [pt(Ln, 0), pt(0, s * .7), pt(-Ln * 1.6, 0), pt(0, -s * .7)];
      c.fillStyle = ramp(pal, .45 + .35 * hot, a); c.beginPath(); q.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
      if (s > 1.6) { c.fillStyle = ramp(pal, .8 + .2 * hot, a); c.beginPath(); q.forEach(p => c.lineTo(x + (p[0] - x) * .45, y + (p[1] - y) * .45)); c.closePath(); c.fill(); }
    }
    ELEMENTS.push({
      id: 'fire', name: 'Lửa', title: 'Cột lửa bùng', dur, hit, pal, accent: '#ff8a2a',
      shape: 'Theo lớp của ảnh tham khảo (một hiệu ứng khói lửa màu lam), đổi sang đỏ cam: chớp hình chữ V, một cụm khói gồm các hình tròn thật bật ra, lõi lửa sáng nhọn đầu cháy trong lòng khói có giọt màu đậm bên trong, quầng mềm ôm lõi, roi lửa cong hình chữ J và vòng bắn sát đất. Khói tan bằng các hình tròn "tẩy" mở trong từng thùy, nên mỗi thùy thành một mảnh trăng khuyết nhọn đầu ôm quanh lõi rồi trôi lên và mất; lõi thắt thành dải chữ S rồi tắt. Mọi mép là cung tròn hoặc đường cong mượt, mẩu nào đứt ra cũng gọn và nhọn.',
      colour: 'Cặp màu bổ túc như ảnh tham khảo: khói tím xám (bổ túc với cam) ba tông phẳng, tối ở dưới phải, sáng ở trên trái từng thùy. Lõi ba tông: đỏ cam ở mép, vàng cam, kem ở giữa; giọt trong màu cam. Quầng cam mềm ôm sát lõi là lớp cộng màu, tỏa đè lên khói như ánh lửa soi vào khói; roi lửa màu kem có quầng cam.',
      timing: 'Báo trước 0,42 s (tàn tụ về), chớp chữ V đúng khung va chạm, các thùy khói bật ra lần lượt trong 0,2 s có nảy, lõi lớn nhất ở 0,2 s sau va chạm, roi lửa và vòng bắn trong 0,5 s đầu. Từ 0,3 s sau va chạm các thùy bị tẩy lần lượt từ giữa ra (mỗi thùy 0,5 đến 0,7 s), mảnh khói trôi lên và tản ra trong lúc lõi thắt lại; khói mềm và tàn đi sau cùng.',
      shake: t => 5 * decay(t, hit, .3) ** 2,
      build(seed) {
        const r = rng(seed);
        return {
          embers: arr(40, () => ({ x: P.x + r.r(-28, 28), y: P.y - r.r(10, 80), vx: r.r(-110, 110), vy: -r.r(120, 330), t0: hit + skew(r, .05, 1.05, 1.4), life: r.r(.5, 1.2), s: skew(r, 1.2, 4, 2.5), seed: r.r(0, 50), fl: r.r(10, 26) })),
          gather: arr(18, () => ({ a: r.r(0, TAU), r0: r.r(70, 160), t0: r.r(0, .18), sp: r.r(1.5, 3.5), s: skew(r, 1.5, 4.5), seed: r.r(0, 40) })),
          // erasers: offset inside the puff, opening one after another from the middle out
          erasers: LOBES.map(([dx, dy]) => ({ t0: hit + .3 + .0018 * Math.hypot(dx, dy + 60) + r.r(0, .1), life: r.r(.5, .7), turn: r.r(-.9, .9), curl: r.r(-.8, .8) })),
          arcs: arr(4, i => {
            const s = i % 2 ? 1 : -1, L = r.r(95, 150), H = r.r(80, 150), kink = r.r(-7, 7), base = r.r(4, 16);
            // a smooth J: leaves the base low along the ground, then sweeps up the side; one soft kink
            return { t0: hit + .03 + r.r(0, .12), life: r.r(.24, .34), w: r.r(1.8, 2.8), pts: arr(24, k => {
              const f = k / 23, x0 = P.x + s * base, y0 = P.y - 2, cx = P.x + s * L * .95, cy = P.y + 4, x1 = P.x + s * L * 1.05, y1 = P.y - H;
              const x = (1 - f) ** 2 * x0 + 2 * f * (1 - f) * cx + f * f * x1, y = (1 - f) ** 2 * y0 + 2 * f * (1 - f) * cy + f * f * y1;
              const b = kink * Math.exp(-(((f - .6) / .08) ** 2));
              return [x + b, y + b * .5 * s];
            }) };
          }),
          drops: arr(3, i => ({ dx: [-12, 14, 0][i], v: [.2, .3, .45][i], h: [.42, .36, .3][i], w: [5, 4.5, 4][i], ph: i * 2.3 })),
        };
      },
      layers: [
        {
          id: 'scorch', name: 'Vết cháy', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vệt đất tối mép mềm dưới chân và một vòng than đỏ mỏng: neo hiệu ứng xuống đất.',
          draw(c, t) {
            const g = ease.outC(inv(hit, hit + .3, t)), a = 1 - inv(dur - .5, dur, t), hot = 1 - inv(hit + .3, dur - .3, t);
            c.fillStyle = `rgba(30,12,8,${(.6 * a).toFixed(3)})`; lumpy(c, P.x, P.y, 92 * g, 4.2, .12, 40, K); c.fill();
            c.fillStyle = rgba('#c2360e', .85 * a * hot); ribbon(c, wobbleLoop(P.x, P.y, 58 * g, 4.6, 0, .1, 70, K), () => 2.6, 3, 0, .6, -.4, 4);
          },
        },
        {
          id: 'smoke', name: 'Khói', role: 'Thân', blend: 'normal', back: true, t: [hit, hit + 1.25],
          desc: 'Cụm khói 15 thùy là hình tròn thật bật ra có nảy, nên viền là các bướu tròn như mây. Ba tông phẳng: tông tối là cả cụm, tông giữa là cụm dịch lên trái, tông sáng là các thùy thu nhỏ dịch xa hơn. Từ 0,3 s sau va chạm, 11 hình tròn "tẩy" mở ra trong lòng khói lần lượt từ giữa ra và lớn dần; phần khói còn lại là các mảnh trăng khuyết nhọn đầu ôm quanh lõi, trôi lên rồi bị tẩy tiếp. Mép tẩy có một viền tối mảnh. Mọi mép là cung tròn thật, nên mẩu nào đứt ra cũng gọn và nhọn.',
          draw(c, t, S) {
            const st = memo(S, 'sm', t, () => smokeState(t, S)); if (!st) return;
            // each lobe is shaded and cut on its own, then stacked: the crescents stay separate pieces
            const o = scratch(c, 'smoke'), w = scratch(c, 'lobe'), T = c.getTransform();
            for (const L of st.lobes) {
              if (L.r < 1 || (L.e && L.e.r > L.r * 1.2)) continue;
              const one = [L], pad = L.r + 10, bx = L.x - pad, by = L.y - pad;
              w.globalCompositeOperation = 'source-over'; w.clearRect(bx, by, 2 * pad, 2 * pad);
              w.fillStyle = SM.shadow; w.fill(circles(one));
              w.globalCompositeOperation = 'source-atop';
              w.fillStyle = SM.base; w.fill(circles(one, -.07, -.11));
              w.fillStyle = SM.light; w.fill(circles(one, -.24, -.36, .62));
              if (L.e) {
                w.fillStyle = SM.shadow; w.fill(circles([L.e], .03, .05, 1, 3));
                w.globalCompositeOperation = 'destination-out'; w.fillStyle = '#000'; w.fill(circles([L.e]));
              }
              const sx = Math.floor(T.a * bx + T.e), sy = Math.floor(T.d * by + T.f), sw = Math.ceil(T.a * 2 * pad) + 2, sh = Math.ceil(T.d * 2 * pad) + 2;
              const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(w.canvas.width, sx + sw), y1 = Math.min(w.canvas.height, sy + sh);
              if (x1 <= x0 || y1 <= y0) continue;
              o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.drawImage(w.canvas, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); o.restore();
            }
            blit(c, o);
          },
        },
        {
          id: 'gather', name: 'Tàn tụ về', role: 'Báo trước', blend: 'normal', t: [0, hit + .05],
          desc: 'Tàn hình thoi phẳng (cam, tâm vàng) xoáy vào điểm nổ; một vệt ấm lớn dần dưới chân.',
          draw(c, t, S) {
            const u0 = inv(0, hit, t);
            c.fillStyle = rgba('#ff8c22', .45 * u0 * (1 - inv(hit, hit + .05, t))); ellipse(c, P.x, P.y, 14 + 26 * u0, (14 + 26 * u0) * K); c.fill();
            for (const p of S.gather) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const rr = p.r0 * (1 - ease.inQ(u)) * (1 + .18 * n2(u * 3, p.seed)), a = p.a + u * p.sp + .4 * n2(u * 2, p.seed + 9);
              ember(c, P.x + Math.cos(a) * rr, P.y - 30 + Math.sin(a) * rr * .55, -Math.sin(a) * 100, Math.cos(a) * 55, p.s * .8, Math.min(u * 3, 1), .5 + .5 * u);
            }
          },
        },
        {
          id: 'glow', name: 'Quầng sáng', role: 'Quầng sáng', blend: 'add', t: [hit - .05, dur - .1],
          desc: 'Quầng mềm ôm sát hình lõi (chính hình lõi, làm nhòe) cộng một vùng sáng lớn: lớp mềm duy nhất, tỏa đè lên khói như ánh lửa soi vào khói.',
          draw(c, t, S) {
            const a = env(t, hit - .05, dur - .1, .08, .5), f = .85 + .1 * n2(t * 9, 2) + .05 * n2(t * 23, 5);
            glow(c, P.x, P.y - coreH(t) * .45, 70 + coreH(t) * .6, col(pal, .5), .55 * a * f);
            const G = memo(S, 'core', t, () => coreField(t)); if (!G) return;
            const p = memo(S, 'cclip', t, () => vshape(G, 0, { minA: 30, relax: 4 }));
            c.save(); c.shadowColor = rgba('#ff6a10', .9 * a); c.shadowBlur = 26; c.fillStyle = rgba('#ff5a14', .35 * a); c.fill(p, 'evenodd'); c.restore();
          },
        },
        {
          id: 'body', name: 'Thân lửa', role: 'Lõi', blend: 'normal', t: [hit, dur - .05],
          desc: 'Lõi lửa ba tông phẳng (đỏ cam ở mép, vàng cam, kem ở giữa), mép mượt. Lúc đầu là khối tròn to trong lòng khói, sau thắt lại thành dải chữ S đung đưa rồi thu nhỏ thành ngọn lửa nhỏ dưới chân và tắt.',
          draw(c, t, S) { const G = memo(S, 'core', t, () => coreField(t)); if (G) vstack(c, G, CORE, { relax: 4 }); },
        },
        {
          id: 'core', name: 'Giọt lửa trong', role: 'Lõi', blend: 'normal', t: [hit + .02, dur - .2],
          desc: 'Ba giọt lửa cam mảnh (đáy tròn, đầu nhọn, hơi nghiêng) trôi lên bên trong lõi và nhỏ dần, nằm gọn trong hình lõi: chỗ tối cắt vào chỗ sáng cho lõi có khối, như các mảng màu đậm trong lõi của ảnh tham khảo.',
          draw(c, t, S) {
            const G = memo(S, 'core', t, () => coreField(t)); if (!G) return;
            const p = memo(S, 'cclip', t, () => vshape(G, 0, { minA: 30, relax: 4 })), H = coreH(t), Wk = coreW(t) / 58;
            c.save(); c.clip(p, 'evenodd'); c.fillStyle = '#ffa64a';
            for (const g of S.drops) {
              const cyc = ((t - hit) * .55 + g.ph * .13) % 1, h = H * g.h * (1 - cyc * .6), w = g.w * (Wk + .25) * (1 - cyc * .5);
              if (h < 6) continue;
              const yb = P.y - H * (g.v * .6 + cyc * .5), x = P.x + g.dx * Wk + 8 * Math.sin(t * 2.5 + g.ph) * Wk, lean = 9 * Math.sin(t * 3 + g.ph);
              drop(c, x, yb, h, w, lean);
            }
            c.restore();
          },
        },
        {
          id: 'ring', name: 'Vòng bắn', role: 'Phụ', blend: 'normal', t: [hit, hit + .5],
          desc: 'Hai vòng bắn sát mặt đất, mỗi vòng là vài cung elip thon hai đầu (không phải nét đứt lởm chởm), nở ra và mảnh dần ngay lúc bùng.',
          draw(c, t, S) {
            for (let k = 0; k < 2; k++) {
              const u = inv(hit + k * .06, hit + k * .06 + .42, t); if (u <= 0 || u >= 1) continue;
              const R = 26 + (70 + k * 30) * ease.outC(u), w = 2.8 * (1 - u) + .6;
              c.fillStyle = rgba(k ? '#ffd27a' : '#fff1c4', 1 - u * u);
              for (let s = 0; s < 3; s++) {
                const a0 = s * TAU / 3 + k * .9 + .5, a1 = a0 + TAU / 3 * (.78 - .3 * u);
                whip(c, arr(22, j => { const a = a0 + (a1 - a0) * j / 21; return [P.x + Math.cos(a) * R, P.y + 2 + Math.sin(a) * R * K]; }), w, 0, 1);
              }
            }
          },
        },
        {
          id: 'arcs', name: 'Roi lửa', role: 'Phụ', blend: 'add', t: [hit, hit + .5],
          desc: 'Năm roi lửa mảnh cong vút văng ra hai bên từ chân lửa, mọc ra rồi rút từ đuôi, có quầng mềm: giống các tia điện cong trong ảnh tham khảo, đổi sang màu lửa.',
          draw(c, t, S) {
            for (const A of S.arcs) {
              const u = inv(A.t0, A.t0 + A.life, t); if (u <= 0 || u >= 1) continue;
              c.save(); c.shadowColor = '#ff7a1a'; c.shadowBlur = 10; c.fillStyle = '#fff1c4';
              whip(c, A.pts, A.w, ease.inQ(u) * .9, Math.min(1, ease.outC(u * 1.8)));
              c.restore();
            }
          },
        },
        {
          id: 'embers', name: 'Tàn lửa', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Tàn hình thoi phẳng hai tông bay lên trong dòng nhiễu cuộn; cỡ lệch, nguội từ vàng sang đỏ rồi tắt.',
          draw(c, t, S) {
            for (const p of S.embers) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, q = advect(p, a, { drag: 1.6, lift: 70, turb: 95, sc: .02 });
              ember(c, q.x, q.y, q.vx, q.vy, p.s * (1 - .5 * u), (1 - u * u) * (.7 + .3 * n2(a * p.fl, p.seed)), 1 - u);
            }
          },
        },
        {
          id: 'trail', name: 'Khói mềm', role: 'Tan biến', blend: 'normal', back: true, t: [hit + .7, dur],
          desc: 'Cuối hiệu ứng, khói mềm (mép nhòe, không cắt tông) bốc lên mảnh và tan: kết thúc êm như ảnh tham khảo.',
          draw(c, t) {
            const a = env(t, hit + .7, dur, .3, .6);
            const G = field(P.x - 90, P.y - 300, P.x + 90, P.y - 10, 4, (x, y) => {
              const h = P.y - y, v = h / 280, cx = P.x + 26 * Math.sin(v * 5 - t * 1.6) * v;
              return (1 - Math.abs(x - cx) / (14 + 30 * v) + .5 * fbm(x * .02, (y + t * 60) * .02, 2) - v * .7) * a;
            });
            paint(c, G, LTRAIL);
          },
        },
        {
          id: 'flash', name: 'Chớp bùng', role: 'Chớp', blend: 'normal', t: [hit - .06, hit + .1],
          desc: 'Chớp hình chữ V: hai mũi nhọn kem bắn chéo lên từ chân, có quầng cam, rồi co lại; đúng khung va chạm.',
          draw(c, t) {
            const u = inv(hit - .06, hit + .1, t), g = Math.sin(Math.PI * u);
            c.save(); c.shadowColor = '#ff7a1a'; c.shadowBlur = 18; c.fillStyle = rgba('#fff3d0', g);
            for (const s of [-1, 1]) {
              const L = (60 + 30 * u) * g;
              c.beginPath(); c.moveTo(P.x - 14 * s, P.y - 2); c.quadraticCurveTo(P.x + s * L * .4, P.y - L * .5, P.x + s * L * .75, P.y - L); c.quadraticCurveTo(P.x + s * L * .35, P.y - L * .35, P.x + 18 * s, P.y + 2); c.closePath(); c.fill();
            }
            c.fillStyle = rgba('#ffd27a', g); ellipse(c, P.x, P.y, 40 * g, 9 * g); c.fill();
            c.restore();
          },
        },
        {
          id: 'haze', name: 'Hơi nóng', role: 'Méo', blend: 'distort', t: [hit, dur - .2],
          desc: 'Chỉ phần không khí phía trên đỉnh lửa gợn theo nhiễu cuộn lên (không cắt qua mép lõi, để mép vector không bị răng cưa): làm lửa có nhiệt.',
          draw(c, t) {
            const a = env(t, hit, dur - .2, .1, .5);
            // only the air above the flame tip ripples: rows cut through a flat vector edge would step it
            const top = P.y - coreH(t) - 14;
            if (top - 30 > P.y - 300) V.distortRows(c, P.y - 300, top, P.x - 110, P.x + 110,
              y => a * 2.5 * fbm(y * .03 + t * 5.5, t * .7, 2) * inv(top, top - 40, y) * (1 - inv(P.y - 250, P.y - 300, y)));
          },
        },
      ],
    });
  }

  /* ============================ BURST ============================ */
  {
    // Fire rebuilt from the user's reference GIF (a lavender smoke-and-flame burst) with the repo's vector rebuild
    // kit: lib-fx/_tools/vectorfx.py on profile smoke-burst (trace mode, 5 colour layers, measured blur glow and
    // per-frame glow gain), exported by export_burst.py into vfx_burst_data.js (one path string per layer per
    // drawing, 25 drawings per second, in lab px x2). Here each layer only gets a fire colour.
    const B = G.VFX_BURST;
    if (B) {
      const fps = B.fps, N = B.n, dur = N / fps, hit = 22 / fps;
      // reference colour -> fire colour (same value order: dark smoke, light smoke, core band, core, hottest)
      const FIRE = { smoke_dark: '#664a58', smoke_light: '#86666f', blue: '#f0561c', pale: '#ffad3a', white: '#fff1c6' };
      const REF = { smoke_dark: '#6a629b', smoke_light: '#8179b4', blue: '#7574da', pale: '#a4c6fa', white: '#bedbfc' };
      const LS = lut([[0, '#5a4650', 0], [.2, '#6a535d', .18], [.45, '#7a636c', .3]], .14);
      const cache = {};
      const fi = t => Math.max(0, Math.min(N - 1, Math.floor(t * fps)));
      const pathOf = (i, l) => {
        const k = i + ':' + l; if (k in cache) return cache[k];
        const d = B.frames[i][l]; return (cache[k] = d ? new Path2D(d) : null);
      };
      const drawLayers = (c, t, ids, colours) => {
        const i = fi(t); c.save(); c.scale(.5, .5);
        for (const l of ids) { const p = pathOf(i, l); if (!p) continue; c.fillStyle = colours[B.layers[l]]; c.fill(p, 'evenodd'); }
        c.restore();
      };
      ELEMENTS.push({
        id: 'burst', name: 'Lửa tái tạo', title: 'Khói lửa bùng (dựng lại từ ảnh tham khảo)', dur, hit,
        pal: ['#4a0c06', '#9a1d0c', '#e2461c', '#ff9a2e', '#ffc46a', '#ffe9ad', '#fff8e2'], accent: '#ff8a2a',
        shape: 'Dựng lại bằng bộ tái tạo vector của repo (`vectorfx.py`, profile `smoke-burst`, chế độ trace): mỗi khung của ảnh gif được tách thành 5 lớp màu, mỗi lớp lấy viền rồi làm mượt kiểu Illustrator (Smooth & Simplify, không điểm gãy), nên hình và nhịp đúng như bản vẽ tay gốc: chớp chữ V, cụm khói thùy tròn, lõi sáng có lưỡi đậm, tia cong, rồi khói tan thành mảnh trăng khuyết nhọn đầu và lõi thắt thành dải chữ S. Mẩu nhỏ hơn vài px (hạt nhiễu của ảnh gif) bị bỏ khi xuất.',
        colour: 'Giữ đúng thứ bậc sáng tối của bản gốc, chỉ đổi màu: khói tối và khói sáng tím lam sang nâu tím (bổ túc với cam), dải lõi lam sang đỏ cam, lõi lam nhạt sang cam, phần trắng xanh nóng nhất sang kem vàng. Quầng sáng là ba vòng nét dày trong suốt bám theo hình lõi (đỏ rộng, cam vừa, vàng hẹp) cộng sáng lên khói.',
        timing: 'Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, ' + N + ' hình (' + dur.toFixed(2).replace('.', ',') + ' s). Tia nhỏ báo trước, chớp chữ V ở hình 22 (khung va chạm), khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60; khói mềm thêm ở cuối.',
        shake: t => 5 * decay(t, hit, .3) ** 2,
        build() { return {}; },
        layers: [
          {
            id: 'smoke', name: 'Khói', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
            desc: 'Hai lớp khói dựng lại (tối dưới, sáng trên), tô phẳng; mép là đường cong Bezier đã làm mượt từ viền của bản gốc.',
            draw(c, t) { drawLayers(c, t, [0, 1], FIRE); },
          },
          {
            id: 'trail', name: 'Khói mềm', role: 'Tan biến', blend: 'normal', back: true, t: [hit + 1.2, dur],
            desc: 'Khói mềm mép nhòe bốc lên lúc cuối, như phần khói mờ cuối ảnh gốc (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm).',
            draw(c, t) {
              const a = env(t, hit + 1.2, dur, .35, .6);
              const F = field(P.x - 80, P.y - 260, P.x + 80, P.y - 10, 4, (x, y) => {
                const h = P.y - y, v = h / 240, cx = P.x + 22 * Math.sin(v * 5 - t * 1.6) * v;
                return (1 - Math.abs(x - cx) / (12 + 26 * v) + .5 * fbm(x * .02, (y + t * 60) * .02, 2) - v * .7) * a;
              });
              paint(c, F, LS);
            },
          },
          {
            id: 'glow', name: 'Quầng sáng', role: 'Quầng sáng', blend: 'add', t: [0, dur],
            desc: 'Quầng sáng theo đúng hình lõi: ba lớp lõi tô thêm ba vòng nét dày trong suốt (rộng đỏ, vừa cam, hẹp vàng), cộng sáng lên khói và nền như vùng nhòe quanh lõi của bản gốc, tắt dần theo lõi.',
            draw(c, t) {
              const i = fi(t), g = 1 - smooth(dur - .5, dur - .1, t);
              c.save(); c.scale(.5, .5); c.lineJoin = 'round';
              for (const [col, w, al] of [['#b02a0c', 56, .1], ['#ff5a14', 32, .14], ['#ffb040', 14, .2]]) {
                c.strokeStyle = rgba(col, al * g); c.lineWidth = w;
                for (const l of [2, 3, 4]) { const p = pathOf(i, l); if (p) c.stroke(p); }
              }
              c.restore();
            },
          },
          {
            id: 'core', name: 'Lõi lửa', role: 'Lõi', blend: 'normal', t: [0, dur],
            desc: 'Ba lớp lõi dựng lại: dải đỏ cam, lõi cam, phần kem vàng nóng nhất; gồm cả tia nhỏ báo trước, chớp chữ V, tia cong và vòng bắn của bản gốc.',
            draw(c, t) { drawLayers(c, t, [2, 3, 4], FIRE); },
          },
        ],
      });
    }
  }

  /* ============================ BURST 2 ============================ */
  {
    // Version 2 of the rebuilt reference burst (rebuild_burst2.py, data in vfx_burst2_data.js): the lightning of the
    // reference (sparks, V flash, streak, side bolts, ground ring) is cut out into its own effect, the fire and smoke
    // layers are nested and smoothed over neighbouring drawings, and the red fire fades into its surroundings with a
    // true blur (canvas shadow) instead of stepped rings.
    const B = G.VFX_BURST2;
    if (B) {
      const fps = B.fps, N = B.n, dur = N / fps, hit = 22 / fps;
      const FIRE = ['#664a58', '#86666f', '#f0561c', '#ffad3a', '#fff1c6'];
      const LIGHT = ['#ff9a3c', '#fff6dc'];
      const LS = lut([[0, '#5a4650', 0], [.2, '#6a535d', .18], [.45, '#7a636c', .3]], .14);
      const cache = {};
      const fi = t => Math.max(0, Math.min(N - 1, Math.floor(t * fps)));
      const pathOf = (set, i, l) => {
        const k = set + i + ':' + l; if (k in cache) return cache[k];
        const d = B[set][i][l]; return (cache[k] = d ? new Path2D(d) : null);
      };
      const fillSet = (c, t, set, ids, cols) => {
        const i = fi(t); c.save(); c.scale(.5, .5);
        for (const l of ids) { const p = pathOf(set, i, l); if (p) { c.fillStyle = cols[l]; c.fill(p, 'evenodd'); } }
        c.restore();
      };
      // soft fade around a set of shapes: the shapes are drawn far off the canvas and only their blurred shadow lands
      // here, so the glow is a smooth gradient (no rings) that follows the outline; blur is in lab px
      const OFF = 6000;
      const soft = (c, t, set, ids, passes) => {
        const i = fi(t), ps = ids.map(l => pathOf(set, i, l)).filter(Boolean); if (!ps.length) return;
        const m = c.getTransform(), sc = Math.hypot(m.a, m.b);
        c.save(); c.scale(.5, .5); c.translate(-OFF, 0); c.fillStyle = '#000';
        for (const [col, a, blur] of passes) {
          c.shadowColor = rgba(col, a); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * .5 * m.a; c.shadowOffsetY = OFF * .5 * m.b;
          for (const p of ps) c.fill(p, 'evenodd');
        }
        c.restore();
      };
      const fadeEnd = t => 1 - smooth(dur - .5, dur - .1, t);

      const smokeLayers = (tag) => [
        {
          id: 'smoke', name: 'Khói', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
          desc: 'Hai lớp khói (tối dưới, sáng trên) dựng lại từ ảnh gốc; mỗi lớp được làm mượt cùng hai hình kề trước sau nên mép không giật.',
          draw(c, t) { fillSet(c, t, 'frames', [0, 1], FIRE); },
        },
        {
          id: 'trail' + tag, name: 'Khói mềm', role: 'Tan biến', blend: 'normal', back: true, t: [hit + 1.2, dur],
          desc: 'Khói mềm mép nhòe bốc lên lúc cuối (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm).',
          draw(c, t) {
            const a = env(t, hit + 1.2, dur, .35, .6);
            const F = field(P.x - 80, P.y - 260, P.x + 80, P.y - 10, 4, (x, y) => {
              const h = P.y - y, v = h / 240, cx = P.x + 22 * Math.sin(v * 5 - t * 1.6) * v;
              return (1 - Math.abs(x - cx) / (12 + 26 * v) + .5 * fbm(x * .02, (y + t * 60) * .02, 2) - v * .7) * a;
            });
            paint(c, F, LS);
          },
        },
      ];
      const fireLayers = () => [
        {
          id: 'fade', name: 'Viền nhạt dần', role: 'Quầng sáng', blend: 'add', t: [0, dur],
          desc: 'Viền ngoài của lửa đỏ nhạt dần ra nền: chính hình lửa làm nhòe thật (một dải chuyển màu liền, không chia vòng), đỏ cam sát mép, đỏ sẫm loang xa hơn.',
          draw(c, t) { const g = fadeEnd(t); soft(c, t, 'frames', [2], [['#ff5a14', .7 * g, 14], ['#b8300c', .5 * g, 40]]); },
        },
        {
          id: 'core', name: 'Lõi lửa', role: 'Lõi', blend: 'normal', t: [0, dur],
          desc: 'Ba lớp lõi lồng nhau (dải đỏ cam chứa lõi cam chứa phần kem vàng), nên giữa hai tông chỉ có một đường mép mượt, không còn vụn răng cưa.',
          draw(c, t) { fillSet(c, t, 'frames', [2, 3, 4], FIRE); },
        },
        {
          id: 'heat', name: 'Lõi sáng', role: 'Quầng sáng', blend: 'add', t: [0, dur],
          desc: 'Phần kem vàng phát sáng nhẹ vào lớp cam quanh nó, cũng là nhòe liền một dải.',
          draw(c, t) { soft(c, t, 'frames', [4], [['#ffc060', .45 * fadeEnd(t), 10]]); },
        },
      ];
      const lightLayers = () => [
        {
          id: 'lglow', name: 'Quầng sét', role: 'Quầng sáng', blend: 'add', t: [0, dur],
          desc: 'Quầng của sét: hình sét làm nhòe hai tầng (cam gần, đỏ cam xa), sáng mạnh như ảnh gốc.',
          draw(c, t) { soft(c, t, 'lframes', [0], [['#ff8a2a', .95, 9], ['#ff4a12', .6, 26]]); },
        },
        {
          id: 'bolt', name: 'Sét', role: 'Chớp', blend: 'normal', t: [0, dur],
          desc: 'Tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên chân lửa và vòng sét sát đất, dựng lại từ ảnh gốc: viền cam, lõi trắng kem.',
          draw(c, t) { fillSet(c, t, 'lframes', [0, 1], LIGHT); },
        },
      ];
      const common = {
        dur, hit, pal: ['#4a0c06', '#9a1d0c', '#f0561c', '#ffad3a', '#ffc46a', '#fff1c6', '#fff8e2'], accent: '#ff8a2a',
        build() { return {}; },
      };
      const timing = 'Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, ' + N + ' hình (' + dur.toFixed(2).replace('.', ',') + ' s).';
      ELEMENTS.push(Object.assign({}, common, {
        id: 'burst2', name: 'Lửa tái tạo 2', title: 'Lửa và khói (dựng lại, đã tách sét)',
        shape: 'Dựng lại từ ảnh tham khảo bằng bộ tái tạo vector của repo, bỏ phần sét ra hiệu ứng riêng. Ba lớp lõi lồng nhau (lớp dưới chứa lớp trên) và mỗi lớp được làm mượt cùng hai hình kề trước sau, rồi nhòe và lấy viền Bezier: mép giữa các tông là một đường cong liền, không đứt gãy hay gấp khúc.',
        colour: 'Khói nâu tím, lõi đỏ cam, cam, kem vàng như bản 1. Viền ngoài của lửa đỏ nhạt dần ra nền bằng một dải nhòe liền (đỏ cam gần mép, đỏ sẫm xa hơn) thay cho ba vòng nét phân tầng.',
        timing: timing + ' Lửa bắt đầu từ hình 24 (ngay sau chớp sét), khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60.',
        shake: t => 4 * decay(t, 24 / fps, .3) ** 2,
        layers: [...smokeLayers(''), ...fireLayers()],
      }));
      ELEMENTS.push(Object.assign({}, common, {
        id: 'burst_bolt', name: 'Sét tái tạo', title: 'Sét đi kèm lửa (tách từ ảnh tham khảo)',
        pal: ['#7a1e08', '#c2360e', '#ff4a12', '#ff8a2a', '#ff9a3c', '#ffe2b0', '#fff6dc'],
        shape: 'Phần sét tách ra từ cùng ảnh tham khảo: tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên và vòng sét sát đất. Sét giữ mũi nhọn (làm mượt nhẹ hơn lửa) và không làm mượt theo thời gian vì sét chỉ sống một hai hình.',
        colour: 'Lõi trắng kem, viền cam, quầng cam và đỏ cam nhòe liền; sáng hơn lửa để làm điểm nhấn.',
        timing: timing + ' Tia nhỏ báo trước, chớp chữ V ở hình 22 (khung va chạm), tia cong hai bên ở hình 25 đến 29.',
        shake: t => 6 * decay(t, hit, .2) ** 2,
        layers: lightLayers(),
      }));
      ELEMENTS.push(Object.assign({}, common, {
        id: 'burst2_full', name: 'Lửa 2 + sét', title: 'Lửa tái tạo 2 chơi cùng sét tái tạo',
        shape: 'Hai hiệu ứng tách rời chơi cùng lúc: sét mở màn và quất quanh chân, lửa và khói bùng sau đó. Tắt lớp "Sét" và "Quầng sét" thì còn lửa riêng.',
        colour: 'Như hai thẻ riêng: sét trắng cam sáng hơn lửa đỏ cam.',
        timing: timing + ' Sét chớp ở hình 22, lửa bùng ngay sau.',
        shake: t => 6 * decay(t, hit, .3) ** 2,
        layers: [...smokeLayers('f'), ...fireLayers(), ...lightLayers()],
      }));
    }
  }

  /* ============================ WATER SHOT ============================ */
  {
    // Water shot rebuilt from a reference GIF (rebuild_water_shot.py, data in vfx_water_shot_data.js): the splash on
    // impact is traced from the reference into four nested smooth layers; the bullet and the launch ring are drawn by
    // code so they can be reused at any size, on any path, many times in a row.
    const D = G.VFX_WATERSHOT;
    if (D) {
      const fps = D.fps, NS = D.n, U = D.unit, OFF = 6000;
      const C = { deep: '#1c3d8a', blue: '#2f78dc', light: '#86d4f4', white: '#effcff' };
      const B = { strand: '#2448a0', mid: '#2c6fd8', body: '#3592ea', front: '#45c4f6', cap: '#6ff2ff', rim: '#e8fdff' };
      const cache = {};
      const pathOf = (i, l) => {
        const k = i + ':' + l; if (k in cache) return cache[k];
        const d = D.frames[i] && D.frames[i][l]; return (cache[k] = d ? new Path2D(d) : null);
      };
      // closed outline through points, rounded with Chaikin so every edge is a smooth curve
      const blob = (c, pts, it = 2) => {
        const q = chaikin(pts, it); c.beginPath(); c.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]); c.closePath(); c.fill();
      };
      // soft fill: the shapes are drawn far off the canvas and only their blurred shadow lands here (blur in lab px)
      const softFill = (c, paths, k, passes) => {
        const m0 = c.getTransform(), sc = Math.hypot(m0.a, m0.b);
        c.save(); c.scale(k, k); const m = c.getTransform(); c.translate(-OFF, 0); c.fillStyle = '#000';
        for (const [col, a, blur] of passes) {
          if (a <= 0) continue;
          c.shadowColor = rgba(col, a); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * m.a; c.shadowOffsetY = OFF * m.b;
          for (const p of paths) c.fill(p, 'evenodd');
        }
        c.restore();
      };

      /* ---- splash: traced drawings, 30 ms apart, placed at (x,y) with s lab px per reference px ---- */
      const splashIdx = (t) => Math.floor(t * fps);
      const splashFade = i => i < 4 ? 1 : 1 - .62 * smooth(4, NS - 1, i);
      function splashHaze(c, x, y, s, t, a = 1) {
        const i = splashIdx(t); if (i < 2 || i >= NS) return;
        const p = pathOf(i, 0); if (!p) return;
        c.save(); c.translate(x, y);
        softFill(c, [p], s / U, [[C.deep, .5 * a * (1 - smooth(6, NS, i)), 7 * s / 1.4]]);
        c.restore();
      }
      function splashBody(c, x, y, s, t, a = 1) {
        const i = splashIdx(t); if (i < 0 || i >= NS) return;
        c.save(); c.translate(x, y); c.scale(s / U, s / U); c.globalAlpha = a * splashFade(i);
        [['blue', 1], ['light', 2], ['white', 3]].forEach(([n, l]) => { const p = pathOf(i, l); if (p) { c.fillStyle = C[n]; c.fill(p, 'evenodd'); } });
        c.restore();
      }
      function splashGlow(c, x, y, s, t, a = 1) {
        const i = splashIdx(t); if (i < 0 || i > 5) return;
        const ps = [2, 3].map(l => pathOf(i, l)).filter(Boolean); if (!ps.length) return;
        const g = a * (1 - i / 6);
        c.save(); c.translate(x, y);
        softFill(c, ps, s / U, [['#46c8ff', .42 * g, 8 * s / 1.4], ['#1e6fd0', .38 * g, 24 * s / 1.4]]);
        c.restore();
      }
      // flung drops: seeded per splash, ballistic, a light drop with a white dot, then a thin bubble ring
      const DROPS = arr(4, k => { const r = rng(91 + k * 17); return arr(13, () => {
        const ang = -r.r(.15, 1.35) * (r() < .8 ? 1 : -1) + (r() < .25 ? Math.PI : 0);
        return { ang, v: r.r(60, 200), r0: r.r(10, 30), rad: r.r(1.2, 3.2), life: r.r(.28, .6), t0: r.r(.02, .1), bub: r() < .3 };
      }); });
      function splashDrops(c, x, y, s, t, set = 0, a = 1) {
        if (t < 0) return;
        for (const d of DROPS[set % DROPS.length]) {
          const u = t - d.t0; if (u < 0 || u > d.life) continue;
          const dd = d.r0 + d.v * u, px = x + Math.cos(d.ang) * dd * s, py = y + Math.sin(d.ang) * dd * s * .8 + 260 * u * u * s;
          const f = (1 - smooth(d.life * .55, d.life, u)) * a, r = d.rad * s * (1 - .3 * u / d.life);
          if (d.bub) { c.strokeStyle = rgba(C.light, .9 * f); c.lineWidth = Math.max(.8, .45 * r); ellipse(c, px, py, r * 1.3, r * 1.3); c.stroke(); }
          else { c.fillStyle = rgba(C.light, f); ellipse(c, px, py, r, r); c.fill(); c.fillStyle = rgba(C.white, f); ellipse(c, px - r * .3, py - r * .3, r * .38, r * .38); c.fill(); }
        }
      }

      /* ---- bullet: drawn along +x with the tip at the origin, in reference px, scaled by s ---- */
      function bullet(c, x, y, ang, len, s, t, seed = 0, a = 1) {
        if (a <= 0 || len <= 1) return;
        c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); c.globalAlpha = a;
        const L = len, ph = seed * 2.3, Hh = 13;
        const strand = (k, amp, sign, w0, f) => {
          const n = 16, top = [], bot = [], end = -Math.max(8, k * L);
          for (let i = 0; i < n; i++) {
            const u = i / (n - 1), xx = lerp(-6, end, u);
            const yy = sign * amp * Math.sin(xx / 19 + ph + t * f) * Math.min(1, u * 3);
            const hw = w0 * Math.pow(1 - u, .85) + .4;
            top.push([xx, yy - hw]); bot.push([xx, yy + hw]);
          }
          blob(c, top.concat(bot.reverse()), 2);
        };
        c.fillStyle = B.strand; strand(1, 6, 1, 7, 11); strand(.9, 6, -1, 6.5, 11); strand(.75, 3, 1, 8, 7);
        c.fillStyle = B.mid; strand(.55, 4, -1, 7, 9); strand(.42, 3, 1, 8, 13);
        const bl = Math.min(.5 * L, 62), body = [];
        for (let i = 0; i <= 10; i++) { const u = i / 10, xx = -Hh - u * (bl - Hh), hw = Hh * Math.pow(1 - u, 1.3) + .3; body.push([xx, -hw]); }
        for (let i = 10; i >= 0; i--) { const u = i / 10, xx = -Hh - u * (bl - Hh), hw = Hh * Math.pow(1 - u, 1.1) + .3; body.push([xx, hw * (1 + .08 * Math.sin(t * 20 + u * 6 + ph))]); }
        for (let k = 1; k < 8; k++) { const q = Math.PI / 2 - k * Math.PI / 8; body.push([-Hh + Math.cos(q) * Hh, Math.sin(q) * Hh]); }
        c.fillStyle = B.body; blob(c, body, 2);
        c.fillStyle = B.front; ellipse(c, -13, 0, 13, 11); c.fill();
        const crescent = (cx, rx, ry, ix, irx, iry) => {
          c.beginPath(); c.ellipse(cx, 0, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
          c.ellipse(ix, 0, irx, iry, 0, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
        };
        c.fillStyle = B.cap; crescent(-10, 10, 12.5, -13, 6, 9.5);
        c.fillStyle = B.rim; crescent(-10, 10, 12.5, -11.3, 8.4, 11.2);
        c.restore();
      }
      function bulletGlow(c, x, y, ang, s, a = 1) {
        if (a <= 0) return;
        const hx = x - Math.cos(ang) * 8 * s, hy = y - Math.sin(ang) * 8 * s;
        glow(c, hx, hy, 30 * s, q => rgba('#3fc8ff', q), .55 * a);
      }
      // bits shed behind the bullet: they stay where they were dropped, sink a little and fade
      function trailDrops(c, path, t0, fl, s, t, seed = 0, a = 1) {
        const r = rng(300 + seed);
        for (let k = 0; k < 9; k++) {
          const u = r.r(.08, .9), tb = t0 + u * fl, life = r.r(.18, .32), dy = r.r(4, 14), rad = r.r(1, 2.2), side = r.s();
          const v = t - tb; if (v < 0 || v > life) continue;
          const p = path(u), f = (1 - v / life) * a;
          c.fillStyle = rgba(k % 3 ? C.light : C.white, .85 * f);
          ellipse(c, p.x - Math.cos(p.ang) * 30 * s, p.y + side * 6 * s + dy * s * v / life, rad * s, rad * s); c.fill();
        }
      }
      // launch: a thin ring standing across the path, opening and fading, and a short flash
      function launch(c, x, y, ang, s, t, a = 1) {
        if (t < 0 || t > .3) return;
        const u = t / .3, f = (1 - u) * a;
        glow(c, x, y, 26 * s, q => rgba('#5fd6ff', q), .6 * (1 - smooth(0, .4, u)) * a);
        c.save(); c.translate(x + Math.cos(ang) * 10 * s * u, y + Math.sin(ang) * 10 * s * u); c.rotate(ang);
        c.strokeStyle = rgba('#c8f6ff', .95 * f); c.lineWidth = 2 * s * (1 - .5 * u);
        ellipse(c, 0, 0, (3 + 3 * u) * s, (13 + 6 * u) * s); c.stroke();
        c.restore();
      }

      // a shot from A to B: flight fl seconds starting at t0, optional arc height h (lab px, up), bullet scale s
      function shot(A, B, t0, fl, s, h = 0, seed = 0) {
        const path = u => {
          const x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u) - h * 4 * u * (1 - u);
          const dx = B[0] - A[0], dy = B[1] - A[1] - h * 4 * (1 - 2 * u);
          return { x, y, ang: Math.atan2(dy, dx) };
        };
        const dist = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const state = t => {
          const v = t - t0; if (v < 0) return null;
          const hit = t0 + fl;
          if (t < hit) {
            const u = v / fl, p = path(u);
            const len = Math.min(lerp(30, 140, smooth(0, .55, v / Math.max(fl, .35))), u * dist / s + 20);
            return Object.assign(p, { len, a: smooth(0, .03, v) });
          }
          const w = t - hit; if (w > .09) return null;
          const p = path(1);
          return Object.assign(p, { len: lerp(Math.min(140, dist / s), 0, w / .09) * .9, a: 1 - w / .09 });
        };
        return { A, B, t0, fl, s, hit: t0 + fl, path, state, seed };
      }
      const drawBullet = (c, sh, t) => { const b = sh.state(t); if (b) bullet(c, b.x, b.y, b.ang, b.len, sh.s, t, sh.seed, b.a); };
      const drawBulletGlow = (c, sh, t) => { const b = sh.state(t); if (b) bulletGlow(c, b.x, b.y, b.ang, sh.s, b.a); };

      const mkLayers = (shots, ss, opt = {}) => [
        ...(opt.noSplash ? [] : [{ id: 'haze', name: 'Hơi nước tối', role: 'Thân', blend: 'normal', back: true, t: [0, 9],
          desc: 'Mảng xanh đậm trong mờ quanh chỗ trúng (lớp "deep" của ảnh gốc), làm nhòe mép thật nên không có viền cứng; tan dần.',
          draw(c, t) { shots.forEach((sh, k) => splashHaze(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } }]),
        ...(opt.noLaunch ? [] : [{ id: 'launch', name: 'Vòng bắn', role: 'Báo trước', blend: 'add', t: [0, 9],
          desc: 'Vòng nước mỏng dựng ngang đường đạn ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh.',
          draw(c, t) { shots.forEach(sh => { const p = sh.path(0); launch(c, sh.A[0], sh.A[1], p.ang, sh.s, t - sh.t0); }); } }]),
        { id: 'bglow', name: 'Quầng đạn', role: 'Quầng sáng', blend: 'add', t: [0, 9],
          desc: 'Quầng xanh mềm quanh đầu đạn.',
          draw(c, t) { shots.forEach(sh => drawBulletGlow(c, sh, t)); } },
        { id: 'bullet', name: 'Đạn nước', role: 'Lõi', blend: 'normal', t: [0, 9],
          desc: 'Đầu đạn hình liềm xanh ngọc có viền trắng, thân xanh, đuôi là các dải xanh đậm thon dần đan chéo nhau như ảnh gốc; đuôi dài ra khi bay và co lại vào chỗ trúng. Vẽ bằng code nên đổi cỡ, đổi đường bay được.',
          draw(c, t) { shots.forEach(sh => drawBullet(c, sh, t)); } },
        { id: 'trail', name: 'Giọt rơi sau đạn', role: 'Hạt', blend: 'normal', t: [0, 9],
          desc: 'Vài giọt nhỏ rơi lại phía sau đạn, chìm xuống một chút rồi tắt.',
          draw(c, t) { shots.forEach(sh => trailDrops(c, sh.path, sh.t0, sh.fl, sh.s, t, sh.seed)); } },
        ...(opt.noSplash ? [] : [
          { id: 'splash', name: 'Nước té', role: 'Va chạm', blend: 'normal', t: [0, 9],
            desc: 'Ba lớp lồng nhau dựng lại từ ảnh gốc (xanh chứa xanh nhạt chứa trắng): chớp sao trắng, rồi các mảng nước hình liềm và răng cưa bắn ra phía trước, mép là đường cong mịn; nhạt dần như ảnh gốc.',
            draw(c, t) { shots.forEach((sh, k) => splashBody(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } },
          { id: 'sglow', name: 'Quầng té', role: 'Quầng sáng', blend: 'add', t: [0, 9],
            desc: 'Các mảng sáng của nước té làm nhòe thật thành quầng xanh liền một dải trong 6 hình đầu.',
            draw(c, t) { shots.forEach((sh, k) => splashGlow(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } },
          { id: 'drops', name: 'Giọt bắn', role: 'Hạt', blend: 'normal', t: [0, 9],
            desc: 'Giọt nước tròn có chấm sáng và vài bọt vòng bay ra theo đường cong rơi, phần lớn hướng về phía trước.',
            draw(c, t) { shots.forEach((sh, k) => splashDrops(c, sh.B[0], sh.B[1], ss[k] * 1.1, t - sh.hit, k)); } },
        ]),
      ];
      const pal = ['#0e2456', '#1c3d8a', '#2448a0', '#2f78dc', '#45c4f6', '#86d4f4', '#effcff'];
      const timing = 'Đạn bay khoảng 0,6 s ở ảnh gốc, nước té ' + NS + ' hình cách nhau 30 ms (' + (NS / fps).toFixed(2).replace('.', ',') + ' s), giọt bắn còn thêm khoảng 0,3 s.';
      const T = [240, 300];
      {
        const s1 = shot([-40, 290], [520, 290], .05, .9, 1.25, 0, 1);
        ELEMENTS.push({ id: 'water_bullet', name: 'Đạn nước', title: 'Đạn nước bay (vẽ bằng code, dùng lại được)',
          dur: 1.1, hit: .95, pal, accent: '#45c4f6', build() { return {}; },
          shape: 'Phần đạn của đòn bắn nước: đầu hình liềm xanh ngọc viền trắng, thân xanh thon về sau, đuôi gồm các dải xanh đậm thon dần đan chéo thành hình chữ X như ảnh gốc. Mọi nét là đường cong khép kín đã làm tròn, không có góc gãy.',
          colour: 'Năm tông xanh từ đậm ở đuôi tới xanh ngọc ở đầu, viền trắng ở mũi, quầng xanh mềm quanh đầu.',
          timing: 'Đuôi dài ra trong khoảng 0,5 s đầu (30 lên 140 đơn vị ảnh gốc), các dải đuôi lượn liên tục. Cỡ, đường bay (thẳng hoặc vòng cung) và số viên là tham số nên dùng lại cho loạt đạn nhỏ.',
          shake: () => 0, layers: mkLayers([s1], [1], { noSplash: true, noLaunch: true }) });
      }
      {
        const s2 = Object.assign(shot([T[0] - 60, T[1]], T, 0, .05, 1.2), { hit: .1 });
        ELEMENTS.push({ id: 'water_splash', name: 'Nước té', title: 'Nước té khi trúng (dựng lại từ ảnh tham khảo)',
          dur: 1.0, hit: .1, pal, accent: '#86d4f4', build() { return {}; },
          shape: 'Dựng lại từ ảnh tham khảo bằng bộ tái tạo vector theo đúng công thức của lửa: tách khỏi nền cỏ, lấy trung bình ba lần lặp của ảnh, chia bốn tông, lồng lớp, làm nhòe rồi lấy viền Bezier. Chớp hình sao trắng, sau đó các mảng nước hình liềm, răng cưa bắn ra phía trước và một vệt nước sát đất.',
          colour: 'Trắng, xanh nhạt, xanh dương lồng nhau; quầng xanh nhòe liền quanh phần sáng; hơi nước xanh đậm trong mờ phía sau.',
          timing,
          shake: t => 2.5 * decay(t, .1, .2) ** 2, layers: mkLayers([s2], [1.6], { noLaunch: true }).filter(L => L.id !== 'bullet' && L.id !== 'bglow' && L.id !== 'trail') });
      }
      {
        const s3 = shot([30, 300], T, .08, .42, 1.05, 0, 2);
        ELEMENTS.push({ id: 'water_shot', name: 'Đòn bắn nước', title: 'Bắn, bay, trúng và té nước',
          dur: 1.4, hit: s3.hit, pal, accent: '#45c4f6', build() { return {}; },
          shape: 'Ghép hai phần: vòng nước mỏng ở chỗ bắn, đạn nước bay thẳng tới mục tiêu (đuôi co lại vào chỗ trúng), rồi nước té dựng lại từ ảnh gốc kèm giọt bắn.',
          colour: 'Như hai thẻ "Đạn nước" và "Nước té".',
          timing: 'Vòng bắn 0,3 s, đạn bay ' + (s3.fl).toFixed(2).replace('.', ',') + ' s (quãng ngắn hơn ảnh gốc), trúng ở ' + s3.hit.toFixed(2).replace('.', ',') + ' s. ' + timing,
          shake: t => 3 * decay(t, s3.hit, .2) ** 2, layers: mkLayers([s3], [1.4]) });
      }
      {
        const v = [[30, 290, .00, 35], [36, 312, .12, -12], [26, 300, .24, 60], [34, 296, .36, 18]];
        const shots = v.map(([x, y, t0, h], k) => shot([x, y], [T[0] + (k % 2 ? 6 : -8), T[1] + (k - 1.5) * 8], .05 + t0, .38, .55, h, 10 + k));
        ELEMENTS.push({ id: 'water_volley', name: 'Loạt đạn nước', title: 'Loạt đạn nước nhỏ (cùng đạn và nước té, thu nhỏ)',
          dur: 1.7, hit: shots[0].hit, pal, accent: '#45c4f6', build() { return {}; },
          shape: 'Ví dụ dùng lại: bốn viên đạn nước cỡ một nửa, bay theo vòng cung khác nhau, cách nhau 0,12 s, mỗi viên té nước thu nhỏ ở chỗ trúng. Không vẽ thêm gì mới.',
          colour: 'Như "Đòn bắn nước".',
          timing: 'Bốn viên bắn cách nhau 0,12 s, mỗi viên bay 0,38 s; nước té mỗi viên dài như ảnh gốc.',
          shake: t => shots.reduce((m, sh) => Math.max(m, 1.6 * decay(t, sh.hit, .15) ** 2), 0), layers: mkLayers(shots, shots.map(() => .75)) });
      }

      /* ======== version 2 (after review): a liquid water ball, and a splash with clearer details ======== */
      const BALL = { dark: '#134a98', mid: '#2486d8', light: '#5cc0f6', core: '#bff0ff', spec: '#f4fdff' };
      // the ball is a metaball field: the head, a chain of blobs that lag behind on the path (the water dragged by
      // inertia, so the tail bends with the path and sloshes), and drops that pinch off the tail end and fall
      const LAG = .019, NT = 7;
      function ballBlobs(sh, t) {
        const v = t - sh.t0; if (v < 0) return null;
        const fade = t > sh.hit ? 1 - (t - sh.hit) / .12 : 1; if (fade <= 0) return null;
        const s = sh.s, R = 15 * s * (.35 + .65 * smooth(0, .1, v));
        const uAt = tt => clamp((tt - sh.t0) / sh.fl, 0, 1);
        const speed = Math.hypot(sh.B[0] - sh.A[0], sh.B[1] - sh.A[1]) / sh.fl;
        const p0 = sh.path(uAt(t)), dx = Math.cos(p0.ang), dy = Math.sin(p0.ang), sd = sh.seed * 1.7;
        const fly = t < sh.hit ? 1 : 0, lag = LAG * clamp(sh.s / 1.1, .45, 1.15);
        const blobs = [{ x: p0.x, y: p0.y, r: R * (1 + .05 * Math.sin(t * 31 + sd)), vx: dx, vy: dy, st: 1 + .16 * fly + .05 * Math.sin(t * 23 + sd) }];
        // two lagging strands: the main one bends with the path and sloshes, a thinner one peels off the
        // lower side; both are chains of round blobs, so the tail reads as beads of water joined by necks
        const strands = [[1, .0, 1, NT], [.55, 1, -1, NT - 2]];
        let tail = blobs[0];
        for (const [sz, off, sgn, n] of strands) for (let k = 1; k <= n; k++) {
          const tk = t - k * lag * (off ? 1.15 : 1); if (tk < sh.t0) break;
          const p = sh.path(uAt(tk)), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), q = k / NT;
          const wob = Math.sin(t * 14 + k * 1.3 + sd + off * 2) * R * .42 * q + sgn * off * R * (.35 + .9 * q);
          const r = R * sz * (.8 - .1 * k) * (1 + .16 * Math.sin(t * 19 + k * 2.3 + sd + off));
          if (r <= R * .08) continue;
          blobs.push({ x: p.x + nx * wob, y: p.y + ny * wob, r, vx: Math.cos(p.ang), vy: Math.sin(p.ang), st: 1.25 });
          if (!off) tail = blobs[blobs.length - 1];
        }
        // drops pinched off the tail end: they keep a little of the ball's speed, fall and shrink
        const r = rng(500 + sh.seed);
        for (let te = sh.t0 + .09; te < sh.hit; te += r.r(.04, .085)) {
          const age = t - te, life = r.r(.2, .32), side = r.s(), up = r.r(.1, .45);
          if (age < 0 || age > life) continue;
          const p = sh.path(uAt(te - NT * lag * .8)), nx = -Math.sin(p.ang), ny = Math.cos(p.ang);
          const vx = Math.cos(p.ang) * speed * .28 + nx * side * 30 * s, vy = Math.sin(p.ang) * speed * .28 + ny * side * 30 * s - up * 60 * s;
          const rr = R * r.r(.22, .34) * (1 - .55 * age / life);
          blobs.push({ x: p.x + nx * side * R * .3 + vx * age, y: p.y + ny * side * R * .3 + vy * age + 300 * s * age * age, r: rr, vx, vy, st: 1.2 });
        }
        return { blobs, fade, R, head: p0, tail };
      }
      // soft shading (after the second review: flat stacked tones read as a heavy solid lump): one silhouette
      // filled with a linear gradient across the flight (light on top, deeper blue below), the tail darkened
      // toward its end by a second gradient along the flight, a blurred light core inside (the fire recipe's
      // soft glow, clipped to the water) and a soft white highlight; the outer glow is the silhouette blurred
      function ballShape(sh, t) {
        const B = ballBlobs(sh, t); if (!B) return null;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const b of B.blobs) { x0 = Math.min(x0, b.x - b.r * 2.2); y0 = Math.min(y0, b.y - b.r * 2.2); x1 = Math.max(x1, b.x + b.r * 2.2); y1 = Math.max(y1, b.y + b.r * 2.2); }
        const G2 = metaballs(x0, y0, x1, y1, Math.max(1.1, 1.5 * sh.s), B.blobs, 2.2);
        B.sil = vshape(G2, .7, { smooth: 2 }); B.core = vshape(G2, 2.4, { smooth: 2, dx: -1.4 * sh.s, dy: -2.2 * sh.s });
        return B;
      }
      const BS = { top: '#a8ecff', mid: '#43aef2', low: '#2672d4', tail: '#2a68c4', core: '#d8f8ff', glow: '#4cc8ff' };
      function waterBall(c, sh, t) {
        const B = ballShape(sh, t); if (!B) return;
        const s = sh.s, R = B.R, { x, y, ang } = B.head, ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
        c.save(); c.globalAlpha *= B.fade;
        c.save(); c.clip(B.sil, 'evenodd');
        let g = c.createLinearGradient(x - nx * R * 1.15, y - ny * R * 1.15, x + nx * R * 1.15, y + ny * R * 1.15);
        g.addColorStop(0, rgba(BS.top, .5)); g.addColorStop(.42, rgba(BS.mid, .56)); g.addColorStop(1, rgba(BS.low, .74));
        c.fillStyle = g; c.fill(B.sil, 'evenodd');
        // the water is clear in the middle and denser at its edge (we look through more of it there)
        c.lineJoin = 'round';
        c.strokeStyle = rgba(BS.low, .2); c.lineWidth = R * .55; c.stroke(B.sil);
        c.strokeStyle = rgba(BS.low, .28); c.lineWidth = R * .22; c.stroke(B.sil);
        const tx = B.tail.x, ty = B.tail.y;
        g = c.createLinearGradient(x - ca * R * .3, y - sa * R * .3, tx, ty);
        g.addColorStop(0, rgba(BS.tail, 0)); g.addColorStop(1, rgba(BS.tail, .3));
        c.fillStyle = g; c.fill(B.sil, 'evenodd');
        softFill(c, [B.core], 1, [[BS.core, .5, 5 * s], [BS.top, .3, 9 * s]]);
        g = c.createRadialGradient(x + ca * R * .15 - nx * R * .35, y + sa * R * .15 - ny * R * .35, 0, x, y, R * 1.1);
        g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.45, 'rgba(220,250,255,.18)'); g.addColorStop(1, 'rgba(220,250,255,0)');
        c.fillStyle = g; c.fill(B.sil, 'evenodd');
        c.restore();
        // a soft white highlight and a faint lit edge on the front
        c.save(); c.shadowColor = 'rgba(255,255,255,.9)'; const m = c.getTransform(); c.shadowBlur = 2.5 * s * Math.hypot(m.a, m.b);
        c.fillStyle = 'rgba(255,255,255,.85)';
        c.translate(x - nx * R * .45 + ca * R * .1, y - ny * R * .45 + sa * R * .1); c.rotate(ang); ellipse(c, 0, 0, R * .32, R * .14); c.fill();
        c.restore();
        c.strokeStyle = 'rgba(230,252,255,.45)'; c.lineWidth = R * .09; c.lineCap = 'round';
        c.beginPath(); c.arc(x, y, R * .8, ang - 1.4, ang - .3); c.stroke();
        c.restore();
      }
      function waterBallGlow(c, sh, t) {
        const B = ballShape(sh, t); if (!B) return;
        softFill(c, [B.sil], 1, [[BS.glow, .5 * B.fade, 9 * sh.s], [BS.low, .3 * B.fade, 22 * sh.s]]);
      }

      // splash v2: slower (22 drawings a second), every shape outlined in deep blue, a lit band on the upper left of
      // each tone (the shape moved against itself), weaker glow so the shapes read on any ground
      const fps2 = 22, idx2 = t => Math.floor(t * fps2 + 1e-6);
      const S2C = { line: '#173f96', blue: '#2f78dc', blueLit: '#5aa6f2', light: '#7fcdf2', lightLit: '#d4f4ff', white: '#ffffff', whiteShade: '#c4eeff', edge: '#3a8fe0' };
      function litFill(c, p, base, lit, d) {
        c.save(); c.clip(p, 'evenodd'); c.fillStyle = lit; c.fill(p, 'evenodd');
        c.translate(d, d * 1.15); c.fillStyle = base; c.fill(p, 'evenodd'); c.restore();
      }
      function splash2Body(c, x, y, s, t, a = 1) {
        const i = idx2(t); if (i < 0 || i >= NS) return;
        const k = s / U, pb = pathOf(i, 1), pl = pathOf(i, 2), pw = pathOf(i, 3);
        c.save(); c.translate(x, y); c.scale(k, k); c.globalAlpha = a * splashFade(i); c.lineJoin = 'round';
        if (pb) { c.strokeStyle = S2C.line; c.lineWidth = 4 / k; c.stroke(pb); litFill(c, pb, S2C.blue, S2C.blueLit, 2.2 / k); }
        // a thin line on each inner tone edge keeps the pieces apart where the light parts merge
        if (pl) { litFill(c, pl, S2C.light, S2C.lightLit, 2 / k); c.strokeStyle = S2C.edge; c.lineWidth = 1.4 / k; c.stroke(pl); }
        if (pw) { c.save(); c.clip(pw, 'evenodd'); c.fillStyle = S2C.white; c.fill(pw, 'evenodd'); c.translate(1.6 / k, 1.8 / k); c.fillStyle = S2C.whiteShade; c.fill(pw, 'evenodd'); c.restore(); }
        c.restore();
      }
      function splash2Glow(c, x, y, s, t, a = 1) {
        const i = idx2(t); if (i < 0 || i > 4) return;
        const ps = [2, 3].map(l => pathOf(i, l)).filter(Boolean); if (!ps.length) return;
        const g = a * (1 - i / 5);
        c.save(); c.translate(x, y);
        softFill(c, ps, s / U, [['#46c8ff', .16 * g, 8 * s / 1.4], ['#1e6fd0', .2 * g, 24 * s / 1.4]]);
        c.restore();
      }
      function splash2Haze(c, x, y, s, t, a = 1) {
        const i = idx2(t); if (i < 2 || i >= NS) return;
        const p = pathOf(i, 0); if (!p) return;
        c.save(); c.translate(x, y);
        softFill(c, [p], s / U, [[C.deep, .55 * a * (1 - smooth(6, NS, i)), 7 * s / 1.4]]);
        c.restore();
      }
      // flung drops as small water drops: round front, tail pulled back along the flight, outline and a light dot
      function drop(c, x, y, r, ang, len) {
        const ca = Math.cos(ang), sa = Math.sin(ang), tx = x - ca * len, ty = y - sa * len;
        c.beginPath(); c.moveTo(tx, ty);
        c.quadraticCurveTo(x - ca * r * .6 - sa * r * 1.05, y - sa * r * .6 + ca * r * 1.05, x - sa * r, y + ca * r);
        c.arc(x, y, r, ang + Math.PI / 2, ang - Math.PI / 2, true);
        c.quadraticCurveTo(x - ca * r * .6 + sa * r * 1.05, y - sa * r * .6 - ca * r * 1.05, tx, ty);
        c.closePath();
      }
      function splash2Drops(c, x, y, s, t, set = 0, a = 1) {
        if (t < 0) return;
        for (const d of DROPS[set % DROPS.length]) {
          const u = t - d.t0 * 1.4; if (u < 0 || u > d.life * 1.3) continue;
          const L = d.life * 1.3, g = 260 * s;
          const dd = d.r0 + d.v * u, px = x + Math.cos(d.ang) * dd * s, py = y + Math.sin(d.ang) * dd * s * .8 + .5 * g * u * u;
          const vx = Math.cos(d.ang) * d.v * s, vy = Math.sin(d.ang) * d.v * s * .8 + g * u, sp = Math.hypot(vx, vy);
          const f = (1 - smooth(L * .6, L, u)) * a, r = d.rad * 1.15 * s * (1 - .35 * u / L);
          if (d.bub) { c.strokeStyle = rgba(S2C.light, .85 * f); c.lineWidth = Math.max(.8, .4 * r); ellipse(c, px, py, r * 1.2, r * 1.2); c.stroke(); continue; }
          drop(c, px, py, r, Math.atan2(vy, vx), r + Math.min(r * 3.2, sp * .03));
          c.fillStyle = rgba(S2C.line, f); c.fill();
          c.save(); c.translate(-.5 * s, -.5 * s); drop(c, px, py, r * .78, Math.atan2(vy, vx), r * .78 + Math.min(r * 2.6, sp * .025)); c.fillStyle = rgba(S2C.light, f); c.fill(); c.restore();
          c.fillStyle = rgba(S2C.white, f); ellipse(c, px - r * .3, py - r * .35, r * .3, r * .3); c.fill();
        }
      }

      const mkLayers2 = (shots, ss, opt = {}) => [
        ...(opt.noSplash ? [] : [{ id: 'haze', name: 'Hơi nước tối', role: 'Thân', blend: 'normal', back: true, t: [0, 9],
          desc: 'Mảng xanh đậm trong mờ quanh chỗ trúng, mép nhòe thật, tan dần.',
          draw(c, t) { shots.forEach((sh, k) => splash2Haze(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } }]),
        ...(opt.noLaunch ? [] : [{ id: 'launch', name: 'Vòng bắn', role: 'Báo trước', blend: 'add', t: [0, 9],
          desc: 'Vòng nước mỏng dựng ngang đường bay ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh.',
          draw(c, t) { shots.forEach(sh => { const p = sh.path(0); launch(c, sh.A[0], sh.A[1], p.ang, sh.s, t - sh.t0); }); } }]),
        { id: 'bglow', name: 'Quầng cầu nước', role: 'Quầng sáng', blend: 'add', t: [0, 9],
          desc: 'Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi.',
          draw(c, t) { shots.forEach(sh => waterBallGlow(c, sh, t)); } },
        { id: 'ball', name: 'Quả cầu nước', role: 'Lõi', blend: 'normal', t: [0, 9],
          desc: 'Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu.',
          draw(c, t) { shots.forEach(sh => waterBall(c, sh, t)); } },
        ...(opt.noSplash ? [] : [
          { id: 'splash', name: 'Nước té', role: 'Va chạm', blend: 'normal', t: [0, 9],
            desc: 'Các mảng nước dựng lại từ ảnh gốc, chơi chậm hơn (22 hình mỗi giây) cho dễ đọc; mỗi mảng có viền xanh đậm, dải sáng ở mép trên trái của từng tông, nên từng tia, từng mảnh hình liềm tách rõ trên mọi nền.',
            draw(c, t) { shots.forEach((sh, k) => splash2Body(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } },
          { id: 'sglow', name: 'Quầng té', role: 'Quầng sáng', blend: 'add', t: [0, 9],
            desc: 'Quầng xanh nhòe liền quanh phần sáng trong 5 hình đầu, nhẹ hơn bản 1 để không che hình nước.',
            draw(c, t) { shots.forEach((sh, k) => splash2Glow(c, sh.B[0], sh.B[1], ss[k], t - sh.hit)); } },
          { id: 'drops', name: 'Giọt bắn', role: 'Hạt', blend: 'normal', t: [0, 9],
            desc: 'Giọt nước hình hạt lệ (đầu tròn, đuôi kéo ngược hướng bay, dài hơn khi bay nhanh), viền xanh đậm và chấm sáng, cùng vài bọt vòng.',
            draw(c, t) { shots.forEach((sh, k) => splash2Drops(c, sh.B[0], sh.B[1], ss[k] * 1.1, t - sh.hit, k)); } },
        ]),
      ];
      const timing2 = 'Nước té ' + NS + ' hình dựng lại, chơi 22 hình mỗi giây (' + (NS / fps2).toFixed(2).replace('.', ',') + ' s, chậm hơn ảnh gốc 30 ms một hình để đọc rõ chi tiết), giọt bắn còn thêm khoảng 0,4 s.';
      {
        const s1 = shot([-40, 300], [520, 300], .05, .9, 1.25, 40, 1);
        ELEMENTS.push({ id: 'water_ball', name: 'Quả cầu nước', title: 'Quả cầu nước bay (bản 2)',
          dur: 1.1, hit: .95, pal, accent: '#5cc0f6', build() { return {}; },
          shape: 'Đạn nước làm lại thành một khối chất lỏng: quả cầu ở đầu, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền nhau (không còn dải thẳng nhọn), nhỏ dần về sau, lắc qua lại và uốn theo đường bay vòng cung; cuối đuôi thắt lại và rớt ra từng giọt.',
          colour: 'Không chia tông cứng: dải chuyển màu ngang hướng bay từ xanh sáng #a8ecff (trên) qua #43aef2 tới #2672d4 (dưới), dải thứ hai làm đuôi sẫm dần về cuối, lõi sáng #d8f8ff nhòe bên trong (cách làm quầng của lửa, cắt trong khối nước), vệt bóng trắng mép mờ; quầng ngoài là chính khối nước làm nhòe.',
          timing: 'Mỗi khối đuôi đi sau khối trước 0,022 s trên cùng đường bay; giọt rớt ra mỗi 0,045 s, sống 0,2 đến 0,32 s. Cỡ, đường bay và số quả là tham số như bản 1.',
          shake: () => 0, layers: mkLayers2([s1], [1], { noSplash: true, noLaunch: true }) });
      }
      {
        const s2 = Object.assign(shot([T[0] - 60, T[1]], T, 0, .05, 1.2), { hit: .1 });
        ELEMENTS.push({ id: 'water_splash2', name: 'Nước té 2', title: 'Nước té khi trúng, rõ chi tiết hơn (bản 2)',
          dur: 1.2, hit: .1, pal, accent: '#86d4f4', build() { return {}; },
          shape: 'Cùng các hình dựng lại của "Nước té" nhưng từng mảng nước được tách rõ: viền xanh đậm quanh mỗi mảng, dải sáng ở mép trên trái của mỗi tông, chơi chậm hơn; giọt bắn thành hạt lệ có viền.',
          colour: 'Viền xanh đậm, xanh dương, xanh nhạt, trắng; dải sáng xanh nhạt trên mảng xanh và trắng xanh trên mảng nhạt; quầng nhẹ hơn bản 1.',
          timing: timing2,
          shake: t => 2.5 * decay(t, .1, .2) ** 2, layers: mkLayers2([s2], [1.7], { noLaunch: true }).filter(L => L.id !== 'ball' && L.id !== 'bglow') });
      }
      {
        const s3 = shot([30, 300], T, .08, .42, 1.05, 0, 2);
        ELEMENTS.push({ id: 'water_shot2', name: 'Đòn bắn nước 2', title: 'Quả cầu nước bắn tới và té nước (bản 2)',
          dur: 1.5, hit: s3.hit, pal, accent: '#5cc0f6', build() { return {}; },
          shape: 'Vòng bắn, quả cầu nước bay tới (đuôi chất lỏng dồn vào chỗ trúng), rồi nước té bản 2 kèm giọt hạt lệ.',
          colour: 'Như hai thẻ "Quả cầu nước" và "Nước té 2".',
          timing: 'Vòng bắn 0,3 s, cầu bay ' + s3.fl.toFixed(2).replace('.', ',') + ' s, trúng ở ' + s3.hit.toFixed(2).replace('.', ',') + ' s. ' + timing2,
          shake: t => 3 * decay(t, s3.hit, .2) ** 2, layers: mkLayers2([s3], [1.6]) });
      }
      {
        const v = [[30, 290, .00, 35], [36, 312, .12, -12], [26, 300, .24, 60], [34, 296, .36, 18]];
        const shots = v.map(([x, y, t0, h], k) => shot([x, y], [T[0] + (k % 2 ? 6 : -8), T[1] + (k - 1.5) * 8], .05 + t0, .38, .55, h, 10 + k));
        ELEMENTS.push({ id: 'water_volley2', name: 'Loạt cầu nước', title: 'Loạt cầu nước nhỏ (bản 2)',
          dur: 1.8, hit: shots[0].hit, pal, accent: '#5cc0f6', build() { return {}; },
          shape: 'Bốn quả cầu nước cỡ một nửa bay theo vòng cung khác nhau, đuôi chất lỏng uốn theo từng đường bay; mỗi quả té nước bản 2 thu nhỏ.',
          colour: 'Như "Đòn bắn nước 2".',
          timing: 'Bốn quả bắn cách nhau 0,12 s, mỗi quả bay 0,38 s.',
          shake: t => shots.reduce((m, sh) => Math.max(m, 1.6 * decay(t, sh.hit, .15) ** 2), 0), layers: mkLayers2(shots, shots.map(() => .8)) });
      }
      /* ---- splash for the big ball (fourth review): not the same splash scaled up, but MORE water: the traced
         splash at its usual size plus two smaller copies turned up and down and a little later, so more pieces
         fly out; all four drop sets; and the soft shading of the ball (gradient, denser edge, blurred light
         inside) instead of flat tones with an outline ---- */
      const MANY = [
        { rot: 0, sc: 1, dt: 0, dx: 0, dy: 0, a: 1 },
        { rot: -.55, sc: .72, dt: .035, dx: -6, dy: -10, a: .9 },
        { rot: .3, sc: .66, dt: .06, dx: -4, dy: 2, a: .85 },
      ];
      const SS = { top: '#b4efff', mid: '#4ab2f2', low: '#2470d2', light: '#c4f2ff', white: '#ffffff' };
      function splashSoft(c, s, t, a) {
        const i = idx2(t); if (i < 0 || i >= NS) return;
        const k = s / U, pb = pathOf(i, 1), pl = pathOf(i, 2), pw = pathOf(i, 3); if (!pb) return;
        c.save(); c.scale(k, k); c.globalAlpha *= a * splashFade(i); c.lineJoin = 'round';
        c.save(); c.clip(pb, 'evenodd');
        const g = c.createLinearGradient(0, -150, 0, 110);
        g.addColorStop(0, rgba(SS.top, .6)); g.addColorStop(.5, rgba(SS.mid, .64)); g.addColorStop(1, rgba(SS.low, .8));
        c.fillStyle = g; c.fill(pb, 'evenodd');
        c.strokeStyle = rgba(SS.low, .32); c.lineWidth = 5 / k; c.stroke(pb);
        c.strokeStyle = rgba(SS.low, .4); c.lineWidth = 2 / k; c.stroke(pb);
        if (pl) softFill(c, [pl], 1, [[SS.light, .5, 3 / k], [SS.top, .35, 7 / k]]);
        if (pw) softFill(c, [pw], 1, [[SS.white, .55, 1.4 / k], [SS.white, .25, 4 / k]]);
        c.restore(); c.restore();
      }
      // soft drops for the big splash: the same flight as the splash-2 drops, a clear teardrop with a lighter
      // inner part and a small white dot, no dark outline; every second bubble is skipped
      function softDrops(c, x, y, s, t, set = 0, a = 1) {
        if (t < 0) return;
        DROPS[set % DROPS.length].forEach((d, n) => {
          const u = t - d.t0 * 1.4; if (u < 0 || u > d.life * 1.3) return;
          const L = d.life * 1.3, g = 260 * s;
          const dd = d.r0 + d.v * u, px = x + Math.cos(d.ang) * dd * s, py = y + Math.sin(d.ang) * dd * s * .8 + .5 * g * u * u;
          const vx = Math.cos(d.ang) * d.v * s, vy = Math.sin(d.ang) * d.v * s * .8 + g * u, sp = Math.hypot(vx, vy), an = Math.atan2(vy, vx);
          const f = (1 - smooth(L * .6, L, u)) * a, r = d.rad * 1.1 * s * (1 - .35 * u / L);
          if (d.bub) { if (n % 2) return; c.strokeStyle = rgba(SS.light, .55 * f); c.lineWidth = Math.max(.7, .3 * r); ellipse(c, px, py, r * 1.1, r * 1.1); c.stroke(); return; }
          drop(c, px, py, r, an, r + Math.min(r * 3.2, sp * .03)); c.fillStyle = rgba(SS.low, .7 * f); c.fill();
          c.save(); c.translate(-.6 * s, -.6 * s); drop(c, px, py, r * .7, an, r * .7 + Math.min(r * 2.4, sp * .022)); c.fillStyle = rgba(SS.top, .75 * f); c.fill(); c.restore();
          c.fillStyle = rgba(SS.white, .85 * f); ellipse(c, px - r * .28, py - r * .32, r * .26, r * .26); c.fill();
        });
      }
      function splashMany(c, x, y, s, t, fn) {
        for (const m of MANY) {
          c.save(); c.translate(x + m.dx * s, y + m.dy * s); c.rotate(m.rot);
          fn(c, s * m.sc, t - m.dt, m.a); c.restore();
        }
      }
      const manySplash = (shots, ss) => ({
        haze(c, t) { shots.forEach((sh, k) => splashMany(c, sh.B[0], sh.B[1], ss[k], t - sh.hit, (c, s, tt, a) => splash2Haze(c, 0, 0, s, tt, a * .8))); },
        body(c, t) { shots.forEach((sh, k) => splashMany(c, sh.B[0], sh.B[1], ss[k], t - sh.hit, splashSoft)); },
        glow(c, t) { shots.forEach((sh, k) => splash2Glow(c, sh.B[0], sh.B[1], ss[k], t - sh.hit, .45)); },
        drops(c, t) { shots.forEach((sh, k) => { for (let d = 0; d < 4; d++) softDrops(c, sh.B[0], sh.B[1], ss[k] * (1 + .12 * d), t - sh.hit - .015 * d, d); }); },
      });
      /* ---- big ball with air wisps (third review): moving fast, the ball pushes the air ahead of it; pale white
         curved sheets wrap the front and slide back along the sides (fourth review: no streaks left behind) ---- */
      function airShells(c, sh, t, a = 1) {
        const B = ballBlobs(sh, t); if (!B || t >= sh.hit) return;
        const R = B.R, s = sh.s, { x, y, ang } = B.head, f = a * B.fade * smooth(sh.t0, sh.t0 + .1, t) * (1 - smooth(sh.hit - .05, sh.hit, t));
        c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round';
        // each sheet is a partial arc (a wisp) that wraps from the front around one side; it is drawn as one
        // filled tapered band, thick at its middle, pointed at both ends, fading toward the back
        const N = 5;
        for (let i = 0; i < N; i++) {
          const p = ((t - sh.t0) * 2.6 + i / N + .13 * Math.sin(i * 2.7)) % 1, side = i % 2 ? 1 : -1;
          const vx = R * (1.5 - 1.05 * p), cc = R * (.6 + 1.1 * p) * (1 + .15 * Math.sin(i * 1.9)), L = R * (1.35 + 1.6 * p);
          const al = .4 * Math.sin(Math.PI * p) * f;
          if (al <= .01) continue;
          const vA = side < 0 ? -1 : -.25 - .2 * Math.sin(i), vB = side < 0 ? .25 + .2 * Math.sin(i) : 1;
          const M = 26, C = [], W = [];
          for (let k = 0; k <= M; k++) {
            const v = vA + (vB - vA) * k / M, yy = v * L, xx = vx - yy * yy / (2 * cc);
            C.push([xx, yy]); W.push((.35 + 2.4 * Math.sin(Math.PI * k / M)) * s);
          }
          const up = [], dn = [];
          for (let k = 0; k <= M; k++) {
            const a0 = C[Math.max(0, k - 1)], a1 = C[Math.min(M, k + 1)], tx = a1[0] - a0[0], ty = a1[1] - a0[1], l = Math.hypot(tx, ty) || 1;
            const ox = -ty / l * W[k] / 2, oy = tx / l * W[k] / 2;
            up.push([C[k][0] + ox, C[k][1] + oy]); dn.push([C[k][0] - ox, C[k][1] - oy]);
          }
          const xb = vx - L * L / (2 * cc), g = c.createLinearGradient(vx, 0, xb, 0);
          g.addColorStop(0, `rgba(255,255,255,${al.toFixed(3)})`); g.addColorStop(.55, `rgba(255,255,255,${(al * .55).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g; c.beginPath(); c.moveTo(up[0][0], up[0][1]);
          for (const q of up) c.lineTo(q[0], q[1]);
          for (let k = M; k >= 0; k--) c.lineTo(dn[k][0], dn[k][1]);
          c.closePath(); c.fill();
        }
        // a faint white cap of compressed air just ahead of the front
        const g = c.createRadialGradient(R * .9, 0, 0, R * .9, 0, R * 1.1);
        g.addColorStop(0, `rgba(255,255,255,${(.22 * f).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.save(); c.scale(.7, 1); c.beginPath(); c.arc(R * .9 / .7, 0, R * 1.1, 0, TAU); c.fill(); c.restore();
        c.restore();
      }
      const airLayers = shots => [
        { id: 'air', name: 'Luồng khí', role: 'Chuyển động', blend: 'normal', t: [0, 9],
          desc: 'Năm làn khí trắng mờ, mỗi làn là một đoạn vòng cung (parabol) ôm từ mặt trước vòng qua một bên, xen kẽ trên và dưới: sinh ra sát mặt trước, trượt dần về sau và mở rộng, dày ở giữa, nhọn hai đầu, nhạt dần về phía sau (độ mờ tối đa 0,4); thêm một đốm khí nén trắng rất nhạt ngay trước đầu cầu. Tắt khi trúng.',
          draw(c, t) { shots.forEach(sh => airShells(c, sh, t)); } },
      ];
      {
        const s1 = shot([-60, 290], [540, 300], .05, .62, 1.85, 20, 3);
        const L = mkLayers2([s1], [1], { noSplash: true, noLaunch: true });
        L.splice(L.findIndex(l => l.id === 'ball') + 1, 0, ...airLayers([s1]));
        ELEMENTS.push({ id: 'water_ball_big', name: 'Cầu nước lớn', title: 'Quả cầu nước lớn bay nhanh, khí bao quanh',
          dur: .85, hit: .67, pal, accent: '#a8ecff', build() { return {}; },
          shape: 'Quả cầu nước to hơn khoảng 50 % (cỡ 1,85 so với 1,25) bay nhanh hơn (0,62 s qua màn), cùng dáng chất lỏng và đuôi nước. Phía trước là các tấm khí trắng mờ hình vòng cung ôm lấy quả cầu rồi trượt về sau dọc hai bên, như khí bị đẩy ra trước một viên thiên thạch.',
          colour: 'Nước như "Quả cầu nước"; khí chỉ một màu trắng, độ mờ thấp (làn khí 0,4, đốm khí nén 0,22), nên không lấn màu nước.',
          timing: 'Mỗi làn khí đi từ trước ra sau trong 0,38 s, năm làn lệch pha nhau.',
          shake: () => 0, layers: L });
      }
      {
        const s2 = shot([10, 290], T, .08, .34, 1.7, 0, 4);
        const L = mkLayers2([s2], [1.45]), M = manySplash([s2], [1.45]);
        L.splice(L.findIndex(l => l.id === 'ball') + 1, 0, ...airLayers([s2]));
        const set = (id, f, desc) => { const l = L.find(l => l.id === id); l.draw = f; if (desc) l.desc = desc; };
        set('haze', M.haze); set('sglow', M.glow);
        set('splash', M.body, 'Nước té nhiều hơn chứ không to hơn: mảng nước dựng lại ở cỡ thường (1,45) cộng hai bản nhỏ hơn (72 % và 66 %) xoay lên 31 độ và xuống 17 độ, trễ 0,035 và 0,06 s, nên có nhiều tia, nhiều mảnh bung ra. Tô mềm như quả cầu: dải chuyển màu dọc trong suốt (trên xanh sáng, dưới xanh dương), mép đậm hơn giữa, phần sáng là lõi nhòe, phần trắng là vệt sáng nhòe; không có viền cứng.');
        set('drops', M.drops, 'Cả bốn bộ giọt (52 giọt hạt lệ, một nửa số bọt vòng), mỗi bộ cỡ lớn hơn một chút và bung trễ hơn 0,015 s; giọt tô mềm trong suốt: thân xanh dương, phần trong xanh sáng lệch lên, chấm trắng, không viền đậm.');
        ELEMENTS.push({ id: 'water_shot_big', name: 'Đòn cầu nước lớn', title: 'Quả cầu nước lớn bắn tới và té nước',
          dur: 1.5, hit: s2.hit, pal, accent: '#a8ecff', build() { return {}; },
          shape: 'Vòng bắn, quả cầu nước lớn có khí trắng ôm phía trước lao tới, rồi nước té bung ra nhiều hơn: ba lớp mảng nước xoay khác nhau và 52 giọt, tô mềm trong suốt như quả cầu.',
          colour: 'Như "Cầu nước lớn"; nước té cùng dải màu trong suốt của quả cầu (#b4efff, #4ab2f2, #2470d2), lõi sáng #c4f2ff nhòe, vệt trắng nhòe.',
          timing: 'Cầu bay ' + s2.fl.toFixed(2).replace('.', ',') + ' s, trúng ở ' + s2.hit.toFixed(2).replace('.', ',') + ' s. ' + timing2,
          shake: t => 4 * decay(t, s2.hit, .22) ** 2, layers: L });
      }
      /* ---- water rain (review of 2026-12-18): a skill that pours many water drops down hard over a circle on the
         ground or along a strip. Each drop is a thin fast streak (tail clear, head light blue), falling at
         about 1700 px/s with a slight lean; on the ground it breaks into a small crown of water tongues with the
         soft shading of the big splash, a few flung drops and a ripple ring. Intensity = drops per second,
         a parameter of the card (rain(...).rate); the rate swells in, holds, then eases off ---- */
      function rain(o) {
        const r = rng(o.seed), V = o.speed || 1700, LEAN = o.lean ?? .1, Y0 = -70;
        const env = t => smooth(o.t0, o.t0 + .25, t) * (1 - smooth(o.t1 - .3, o.t1, t));
        const drops = [];
        for (let t = o.t0; t < o.t1; t += 1 / o.rate) {
          const ti = t + r.r(0, 1 / o.rate); if (r.r(0, 1) > env(ti)) continue;
          let gx, gy;
          if (o.area === 'strip') {   // a band that sweeps from the caster's side across the screen
            const c0 = o.x0 + (o.x1 - o.x0) * smooth(o.t0, o.t1 - .2, ti);
            gx = c0 + r.r(-o.band, o.band); gy = P.y + r.r(-o.depth, o.depth);
          } else { const a = r.r(0, TAU), q = Math.sqrt(r.r(0, 1)); gx = P.x + Math.cos(a) * q * o.rx; gy = P.y + Math.sin(a) * q * o.ry; }
          const s = r.r(.65, 1.15) * (o.size || 1), ft = (gy - Y0) / V;
          drops.push({ ts: ti, th: ti + ft, gx, gy, s, len: r.r(80, 150) * s, w: r.r(2.4, 3.6) * s, k: r.i(4, 6), ph: r.r(0, TAU), fly: arr(r.i(2, 3), () => ({ vx: r.r(-120, 120), vy: -r.r(140, 250), r: r.r(1.1, 1.9) })) });
        }
        const LIFE = .34, G = 950;
        // the falling streak: a long thin tapered body, clear at the top, light blue toward the head, with a
        // brighter core near the head
        function streak(c, d, t) {
          if (t < d.ts || t >= d.th) return;
          const yh = d.gy - (d.th - t) * V, xh = d.gx - (d.th - t) * V * LEAN, L = d.len, w = d.w;
          const ux = -LEAN, uy = -1, n = Math.hypot(ux, uy), ax = ux / n, ay = uy / n, tx = xh + ax * L, ty = yh + ay * L;
          const g = c.createLinearGradient(tx, ty, xh, yh);
          g.addColorStop(0, rgba(SS.top, 0)); g.addColorStop(.55, rgba(SS.mid, .4)); g.addColorStop(.9, rgba(SS.mid, .78)); g.addColorStop(1, rgba(SS.light, .95));
          const px = -ay * w / 2, py = ax * w / 2;
          c.fillStyle = g; c.beginPath(); c.moveTo(tx, ty); c.lineTo(xh + px, yh + py); c.lineTo(xh - px, yh - py); c.closePath(); c.fill();
          c.fillStyle = rgba(SS.light, .95); ellipse(c, xh, yh, w / 2, w / 2); c.fill();
          c.strokeStyle = rgba(SS.white, .55); c.lineWidth = Math.max(.6, w * .28);
          c.beginPath(); c.moveTo(xh + ax * L * .35, yh + ay * L * .35); c.lineTo(xh + ax * w * .6, yh + ay * w * .6); c.stroke();
        }
        // the impact: a crown of k water tongues on a little ring that widens, rising then sinking; the tongues at
        // the back are drawn first. Soft shading as the big splash: a vertical clear gradient, a denser edge,
        // a light tip; a white flash at the first instant
        function crown(c, d, t, back) {
          const a = t - d.th; if (a < 0 || a > LIFE) return;
          const u = a / LIFE, s = d.s, rr = (3 + 17 * ease.outC(u)) * s, H = 19 * s * Math.sin(Math.PI * Math.min(1, u / .8)) ** .8;
          const f = 1 - smooth(.6, 1, u);
          if (back) {   // ring on the ground and the back half of the crown
            c.strokeStyle = rgba(SS.light, .35 * f * (1 - u)); c.lineWidth = 1.1 * s; ellipse(c, d.gx, d.gy, rr * 1.4, rr * .4); c.stroke();
          }
          for (let i = 0; i < d.k; i++) {
            const ph = d.ph + i / d.k * TAU, sy = Math.sin(ph); if ((sy < 0) !== back) continue;
            // a liquid tongue: a round bead at the tip and a body that narrows down into the ring (the drop shape
            // of the splash, pointing up and out), never a straight spike
            const cx = Math.cos(ph), bx = d.gx + cx * rr, by = d.gy + sy * rr * .3, h = H * (.7 + .3 * Math.cos(ph * 3 + d.ph));
            const tipx = bx + cx * h * .6, tipy = by - h, br = (1.5 + .6 * Math.cos(ph * 2)) * s * (1 - .3 * u);
            if (h < br * 1.5) continue;
            const g = c.createLinearGradient(0, tipy - br, 0, by);
            g.addColorStop(0, rgba(SS.top, .85 * f)); g.addColorStop(.45, rgba(SS.mid, .62 * f)); g.addColorStop(1, rgba(SS.low, .2 * f));
            drop(c, tipx, tipy, br, Math.atan2(tipy - by, tipx - bx), Math.hypot(tipx - bx, tipy - by) + br * .4); c.fillStyle = g; c.fill();
            c.fillStyle = rgba(SS.white, .8 * f); ellipse(c, tipx - br * .3, tipy - br * .35, br * .35, br * .35); c.fill();
          }
          if (!back) {
            if (u < .12) { const gl = c.createRadialGradient(d.gx, d.gy - 3, 0, d.gx, d.gy - 3, 12 * s); gl.addColorStop(0, rgba(SS.white, .7 * (1 - u / .12))); gl.addColorStop(1, rgba(SS.white, 0)); c.fillStyle = gl; ellipse(c, d.gx, d.gy - 3, 12 * s, 8 * s); c.fill(); }
            // flung drops: thrown from the rim, falling back under gravity, soft and clear like the big splash's
            for (const q of d.fly) {
              const b = a - .03; if (b < 0) continue;
              const px = d.gx + q.vx * s * b, py = d.gy - 4 * s + q.vy * s * b + .5 * G * b * b; if (py > d.gy + 3) continue;
              const vx = q.vx * s, vy = q.vy * s + G * b, rad = q.r * s, an = Math.atan2(vy, vx), ff = 1 - smooth(.7, 1, u);
              drop(c, px, py, rad, an, rad + Math.min(rad * 3, Math.hypot(vx, vy) * .02)); c.fillStyle = rgba(SS.mid, .62 * ff); c.fill();
              c.fillStyle = rgba(SS.white, .8 * ff); ellipse(c, px - rad * .3, py - rad * .3, rad * .32, rad * .32); c.fill();
            }
          }
        }
        const zone = o.area === 'strip' ? null : { rx: o.rx, ry: o.ry };
        const level = t => { let n = 0; for (const d of drops) if (d.th < t && d.th > t - .4) n++; return n; };
        const peak = Math.max(1, o.rate * .4);
        return { drops, rate: o.rate, layers: [
          { id: 'zone', name: 'Vùng mưa', role: 'Báo trước', blend: 'normal', back: true, t: [o.t0 - .3, o.t1 + .8],
            desc: 'Trước khi mưa: một vòng (hoặc dải) xanh nhạt hiện trên mặt đất đánh dấu vùng sẽ bị xối, rồi mờ đi khi mưa đến. Trong lúc mưa, mặt đất trong vùng ướt dần: một vệt xanh đậm trong suốt (dải chuyển màu tròn, tối ở giữa), rút đi sau khi mưa tạnh.',
            draw(c, t) {
              const pre = smooth(o.t0 - .3, o.t0, t) * (1 - smooth(o.t0, o.t0 + .3, t)) * .5;
              const wet = smooth(o.t0 + .1, o.t0 + .6, t) * (1 - smooth(o.t1 + .2, o.t1 + .8, t));
              const shape = (k) => { if (zone) ellipse(c, P.x, P.y, zone.rx * k, zone.ry * k); else { const cx = o.x0 + (o.x1 - o.x0) * smooth(o.t0, o.t1 - .2, t); ellipse(c, (o.x0 + cx) / 2, P.y, (cx - o.x0) / 2 + o.band * k, o.depth * 1.6 * k); } };
              if (wet > .01) { c.fillStyle = rgba(SS.low, .22 * wet); shape(1.05); c.fill(); c.fillStyle = rgba(SS.mid, .14 * wet); shape(.7); c.fill(); }
              if (pre > .01) { c.strokeStyle = rgba(SS.light, pre); c.lineWidth = 2; shape(1); c.stroke(); }
            } },
          { id: 'crown_b', name: 'Té nước (sau)', role: 'Va chạm', blend: 'normal', back: true, t: [o.t0, o.t1 + .5],
            desc: 'Nửa sau của mỗi vương miện nước và vòng gợn trên mặt đất (vẽ sau hình nhân để có chiều sâu).',
            draw(c, t) { for (const d of drops) crown(c, d, t, true); } },
          { id: 'mist', name: 'Hơi nước', role: 'Quầng sáng', blend: 'normal', t: [o.t0, o.t1 + .8],
            desc: 'Một lớp hơi nước trắng xanh rất mờ sát mặt đất, dày theo lượng hạt đang chạm đất (mưa càng nặng càng mù), tan sau khi tạnh.',
            draw(c, t) {
              const m = Math.min(1, level(t) / peak) * .7 + .3 * (1 - smooth(o.t1, o.t1 + .8, t)) * smooth(o.t0, o.t0 + .4, t) * 0;
              if (m < .02) return;
              const xs = zone ? [P.x - zone.rx * .5, P.x, P.x + zone.rx * .5] : [0, 1, 2, 3].map(k => o.x0 + (o.x1 - o.x0) * smooth(o.t0, o.t1 - .2, t) * k / 3);
              for (const x of xs) { const g = c.createRadialGradient(x, P.y - 8, 0, x, P.y - 8, 70); g.addColorStop(0, rgba(SS.top, .22 * m)); g.addColorStop(1, rgba(SS.top, 0)); c.fillStyle = g; ellipse(c, x, P.y - 8, 80, 24); c.fill(); }
            } },
          { id: 'streaks', name: 'Hạt mưa', role: 'Thân', blend: 'normal', t: [o.t0, o.t1],
            desc: 'Thân chính: mỗi hạt là một vệt nước dài mảnh rơi rất nhanh (khoảng ' + V + ' px/s, nghiêng nhẹ), đuôi trong suốt ở trên, đầu xanh sáng tròn ở dưới, lõi trắng mảnh gần đầu. Số hạt mỗi giây là cường độ (' + o.rate + ' hạt/s ở đỉnh), dâng lên trong 0,25 s đầu và thưa dần 0,3 s cuối.',
            draw(c, t) { for (const d of drops) streak(c, d, t); } },
          { id: 'crown', name: 'Té nước', role: 'Va chạm', blend: 'normal', t: [o.t0, o.t1 + .5],
            desc: 'Mỗi hạt chạm đất vỡ thành một vương miện nước nhỏ: 4 đến 6 lưỡi nước mọc lên quanh một vòng đang nở, ngả ra ngoài, đỉnh có hạt trắng, rồi lún xuống (0,34 s); tô mềm như té nước của quả cầu lớn (dải chuyển màu dọc trong suốt, mép đậm nhẹ). Thêm 2 đến 3 giọt văng lên rồi rơi lại theo trọng lực, và một chớp trắng nhỏ lúc chạm.',
            draw(c, t) { for (const d of drops) crown(c, d, t, false); } },
        ] };
      }
      {
        const mk = (id, name, title, o, dur, words) => {
          const R = rain(o);
          ELEMENTS.push({ id, name, title, dur, hit: o.t0 + .25, pal, accent: '#7fd8ff', build() { return {}; },
            shape: words + ' Mỗi hạt là một vệt nước dài mảnh; chạm đất thì vỡ thành vương miện nước nhỏ với vài giọt văng ra.',
            colour: 'Cùng dải màu trong suốt của quả cầu lớn: vệt mưa từ trong suốt ở đuôi sang xanh #4ab2f2 và đầu xanh sáng #c4f2ff, lõi trắng; té nước #b4efff, #4ab2f2, #2470d2; đất ướt là vệt xanh đậm trong suốt.',
            timing: 'Vòng báo 0,3 s, mưa ' + (o.t1 - o.t0).toFixed(1).replace('.', ',') + ' s, cường độ ' + o.rate + ' hạt/s ở đỉnh (dâng 0,25 s, thưa 0,3 s cuối), mỗi hạt rơi khoảng 0,25 s, té nước 0,34 s.',
            shake: t => (o.rate >= 100 ? 1.6 : .6) * smooth(o.t0, o.t0 + .3, t) * (1 - smooth(o.t1 - .3, o.t1, t)), layers: R.layers });
        };
        mk('water_rain', 'Mưa nước xối', 'Mưa nước xối xuống vùng tròn',
          { seed: 21, area: 'circle', rx: 120, ry: 34, rate: 140, t0: .4, t1: 1.9 }, 2.6,
          'Chiêu xối nước: nhiều hạt nước dồn dập rơi thẳng xuống một vùng tròn quanh mục tiêu (bầu dục 240 x 68 px trên mặt đất).');
        mk('water_rain_light', 'Mưa nước nhẹ', 'Mưa nước nhẹ (cường độ thấp)',
          { seed: 22, area: 'circle', rx: 120, ry: 34, rate: 40, t0: .4, t1: 1.9, size: .85 }, 2.6,
          'Cùng chiêu nhưng cường độ thấp (40 hạt/s thay vì 140), hạt nhỏ hơn một chút: để so cách chỉnh cường độ.');
        mk('water_rain_strip', 'Mưa nước theo dải', 'Mưa nước xối theo dải',
          { seed: 23, area: 'strip', x0: 60, x1: 430, band: 55, depth: 16, rate: 120, t0: .4, t1: 1.9 }, 2.6,
          'Một dải mưa xối chạy từ phía người tung chiêu (trái) sang phải qua mục tiêu: hạt rơi trong một dải rộng 110 px, dải trượt dần theo thời gian, đất ướt kéo dài theo vết dải.');
      }
    }
  }

  /* ============================ WATER ============================ */
  {
    const hit = .5, dur = 2.1, G = 1150;
    const pal = ['#061a38', '#0c3b7c', '#1670c4', '#2ea4ea', '#7fd8ff', '#d2f5ff', '#ffffff'];
    // vector tones of the water surface, light from the upper left: each inner tone is the same surface at a
    // higher density, shifted toward the light, and clipped inside the silhouette. The dark outline stays
    // thicker on the lower right, the lit tones crowd the upper left.
    const LIT = { rim: '#e8fbff', light: '#5cc0f6', mid: '#2486d8', dark: '#134a98', rimW: 2.4, darkW: 4.5, bandW: 9 };
    // a blob lives on the ground plane (gx, gz) and flies up (h) under gravity, then lands and flattens
    function blobAt(b, t) {
      const a = t - b.t0; if (a < 0) return null;
      const tl = 2 * b.vh / G;
      if (a < tl) {
        const h = b.vh * a - .5 * G * a * a, dr = Math.exp(-.6 * a);
        const gx = b.gx + b.vgx * (1 - dr) / .6, gz = b.gz + b.vgz * (1 - dr) / .6;
        const vy = -(b.vh - G * a) + b.vgz * dr * K, vx = b.vgx * dr;
        const sp = Math.hypot(vx, vy);
        return { x: P.x + gx, y: P.y + gz * K - h, vx, vy, r: b.r * (1 - .18 * a), st: Math.min(1 + sp * .0022, 2.4) };
      }
      // landed: squash into a flat lens that thins out (water spreads, then soaks in)
      const u = (a - tl) / .25; if (u > 1) return null;
      const dr = Math.exp(-.6 * tl), gx = b.gx + b.vgx * (1 - dr) / .6, gz = b.gz + b.vgz * (1 - dr) / .6;
      return { x: P.x + gx, y: P.y + gz * K, vx: 1, vy: 0, r: b.r * (1 - .18 * tl) * (1 + .9 * u), st: 1, sy: .3, w: .8 * (1 - u) };
    }
    function liquid(t, S) {
      const bl = [];
      for (const b of S.blobs) { const q = blobAt(b, t); if (q) bl.push(q); }
      return metaballs(P.x - 170, P.y - 290, P.x + 170, P.y + 40, 2, bl);
    }
    ELEMENTS.push({
      id: 'water', name: 'Nước', title: 'Cột nước phun', dur, hit, pal, accent: '#2ea4ea',
      shape: 'Nước là chất lỏng có sức căng bề mặt: vẽ bằng metaball (nhiều khối tròn cộng mật độ, mặt nước là đường đồng mức). Khối nào bay nhanh hơn thì tách khỏi cột, nên đỉnh cột tự vỡ thành giọt; vương miện là các ngón nước, mỗi ngón ba khối bay lệch tốc độ nên kéo thành dây rồi thắt thành giọt.',
      colour: 'Phong cách vector: năm tông phẳng mép sắc (xanh đậm viền, xanh thân, xanh trời, xanh nhạt, trắng). Mỗi tông là cùng mặt nước ở mật độ cao hơn, lệch về nguồn sáng trên trái, nên viền tối dày ở dưới phải và mảng sáng dồn lên trên trái: nước đọc ra "ướt" nhờ phản chiếu chứ không nhờ phát sáng.',
      timing: 'Báo trước 0,5 s (gợn co vào, bọt sủi), phun lên với vận tốc ban đầu khác nhau cho từng khối, trọng lực 1150 px/s² kéo xuống theo parabol, giọt rơi chạm đất thì bẹt ra, thấm và bắn gợn; vũng nước rút dần.',
      shake: t => 3 * decay(t, hit, .2) ** 2,
      build(seed) {
        const r = rng(seed);
        const blobs = [];
        // column: launch speeds spread, so the fast ones leave the column and become drops
        for (let i = 0; i < 56; i++) {
          const k = i / 56, f = Math.pow(k, .7);
          blobs.push({ t0: hit + f * .3 + r.r(0, .02), gx: r.r(-6, 6), gz: r.r(-5, 5), vgx: r.r(-22, 22), vgz: r.r(-15, 15), vh: lerp(780, 300, f) * r.r(.88, 1.08), r: r.r(10, 15) * (1 - .25 * (1 - f)) });
        }
        // crown: fingers around the rim, each a chain of three blobs with lagging speeds (ligament, then pinch-off)
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + r.r(-.12, .12), sp = r.r(130, 210), up = r.r(280, 390), t0 = hit + r.r(0, .03);
          for (let k = 0; k < 4; k++) {
            const f = 1 - k * .13;
            blobs.push({ t0: t0 + k * .018, gx: Math.cos(a) * 16, gz: Math.sin(a) * 16, vgx: Math.cos(a) * sp * f, vgz: Math.sin(a) * sp * f, vh: up * f, r: lerp(6.5, 10, k / 3) * r.r(.85, 1.15) });
          }
        }
        // late sheet at the base: low, wide, keeps the column joined to the ground
        for (let i = 0; i < 10; i++) {
          const a = r.r(0, TAU);
          blobs.push({ t0: hit + r.r(.02, .14), gx: Math.cos(a) * 10, gz: Math.sin(a) * 10, vgx: Math.cos(a) * r.r(60, 120), vgz: Math.sin(a) * r.r(60, 120), vh: r.r(140, 240), r: r.r(12, 16) });
        }
        // where each blob lands: ripples start there
        const lands = blobs.filter(b => b.r > 8).map(b => { const tl = 2 * b.vh / G, dr = Math.exp(-.6 * tl); return { t0: b.t0 + tl, x: P.x + b.gx + b.vgx * (1 - dr) / .6, y: P.y + (b.gz + b.vgz * (1 - dr) / .6) * K, s: b.r }; }).filter(L => Math.hypot(L.x - P.x, (L.y - P.y) / K) > 40);
        return {
          blobs, lands,
          spray: arr(46, () => ({ t0: hit + skew(r, 0, .35, 1.5), x: P.x + r.r(-12, 12), y: P.y - r.r(20, 200), vx: r.r(-260, 260), vy: -r.r(80, 360), s: skew(r, 1, 3.2, 2), seed: r.r(0, 30), life: r.r(.5, 1.1) })),
          foam: arr(26, () => ({ a: r.r(0, TAU), rr: r.r(.55, 1.05), s: skew(r, 4, 11, 1.6), t0: hit + r.r(0, .12), life: r.r(.7, 1.2), seed: r.r(0, 40) })),
          bubbles: arr(12, () => ({ a: r.r(0, TAU), R: r.r(5, 50), t0: r.r(0, hit - .2), life: r.r(.22, .4), s: skew(r, 1.5, 5, 2) })),
        };
      },
      layers: [
        {
          id: 'puddle', name: 'Vũng nước', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vũng nước ba tông phẳng: xanh đậm, xanh giữa lệch lên trên, viền sáng trắng đứt quãng ở mép xa. Loang nhanh rồi rút chậm, mép gợn theo nhiễu.',
          draw(c, t) {
            const g = ease.outBack(inv(hit, hit + .3, t), 1.2), sh = 1 - .45 * inv(hit + .9, dur, t), a = 1 - inv(dur - .45, dur, t);
            const rx = 86 * g * sh;
            c.fillStyle = rgba('#14468f', .85 * a); lumpy(c, P.x, P.y, rx, 1.3 + t * .2, .12, 48, K); c.fill();
            c.fillStyle = rgba('#2a88dc', .9 * a); lumpy(c, P.x - 4, P.y - 3, rx * .82, 2.1 + t * .2, .14, 48, K); c.fill();
            c.fillStyle = rgba('#c9f1ff', .9 * a);
            ribbon(c, wobbleLoop(P.x - 4, P.y - 4, rx * .7, 1.7, t * .2, .1, 80, K * .9).slice(44, 76), () => 2.4, 5, t, .6, -.5, 6);
          },
        },
        {
          id: 'pre', name: 'Gợn co và bọt sủi', role: 'Báo trước', blend: 'normal', t: [0, hit],
          desc: 'Gợn phẳng màu nhạt co vào tâm, bọt tròn phẳng (xanh nhạt, chấm trắng) cỡ khác nhau sủi lên rồi vỡ thành giọt.',
          draw(c, t, S) {
            for (let k = 0; k < 3; k++) {
              const u = ((t / hit) * 1.6 + k / 3) % 1, rr = 70 * (1 - ease.outQ(u)) + 6;
              c.fillStyle = rgba('#7fd0ff', .85 * Math.sin(Math.PI * u) * inv(0, .15, t));
              ribbon(c, wobbleLoop(P.x, P.y, rr, k * 3.1, t, .1, 60), () => 2.4, k, t * 3, .6, -.45, 5);
            }
            for (const p of S.bubbles) {
              const u = inv(p.t0, p.t0 + p.life, t); if (u <= 0 || u >= 1) continue;
              const [x, y] = [P.x + Math.cos(p.a) * p.R, P.y + Math.sin(p.a) * p.R * K - u * 7];
              const s = p.s * ease.outQ(Math.min(u * 1.3, 1));
              if (u < .85) {
                c.fillStyle = '#1f78d2'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
                c.fillStyle = '#6cc4f6'; c.beginPath(); c.arc(x - s * .15, y - s * .2, s * .78, 0, TAU); c.fill();
                c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - s * .38, y - s * .4, s * .26, 0, TAU); c.fill();
              } else { c.fillStyle = '#9fe0ff'; for (let k = 0; k < 5; k++) { const aa = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(aa) * s * 1.6, y + Math.sin(aa) * s * 1.1, 1.1, 0, TAU); c.fill(); } }
            }
          },
        },
        {
          id: 'liquid', name: 'Khối nước', role: 'Thân', blend: 'normal', t: [hit, hit + 1.45],
          desc: 'Thân chính: 95 khối metaball bay theo trọng lực, cắt thành bốn tông phẳng mép sắc: viền xanh đậm, thân xanh, mặt sáng xanh trời, mảng sáng nhạt. Tông trong là cùng mặt nước ở mật độ cao hơn, lệch về phía nguồn sáng (trên trái) và nằm gọn trong hình bóng, nên viền tối dày ở dưới phải như hình vẽ vector có khối.',
          draw(c, t, S) { const Gd = memo(S, 'liq', t, () => liquid(t, S)); const p = vlight(c, Gd, .6, LIT); memo(S, 'lclip', t, () => p); },
        },
        {
          id: 'spray', name: 'Bụi nước', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Giọt hình hạt lệ phẳng hai tông (xanh, chấm trắng), dài ra theo vận tốc, văng với lực cản không khí và nhiễu xoáy nhẹ; cỡ lệch: nhiều giọt rất nhỏ, ít giọt to.',
          draw(c, t, S) {
            for (const p of S.spray) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const q = advect(p, a, { drag: 1.3, g: 900, turb: 30, sc: .02 }), u = a / p.life;
              if (q.y > P.y + 30) continue;
              const s = p.s * (1 - .35 * u), al = 1 - u * u;
              c.fillStyle = rgba('#2a88dc', al);
              taper(c, [[q.x, q.y], [q.x - q.vx * .035, q.y - q.vy * .035]], s, s * .5, .2);
              if (s > 1.8) { c.fillStyle = rgba('#ffffff', al); c.beginPath(); c.arc(q.x - s * .3, q.y - s * .3, s * .35, 0, TAU); c.fill(); }
            }
          },
        },
        {
          id: 'foam', name: 'Bọt trắng', role: 'Phụ', blend: 'normal', t: [hit, hit + 1.3],
          desc: 'Bọt ở chân cột là các cụm mây phẳng mép lổn nhổn: bóng xanh nhạt lệch xuống dưới, mảng trắng ở trên. Mỗi cụm có cỡ, thời điểm và nhịp co riêng, co lại rồi tan theo thứ tự lệch nhau.',
          draw(c, t, S) {
            const sp = ease.outC(inv(hit, hit + .35, t));
            for (const pass of [0, 1]) for (const f of S.foam) {
              const u = inv(f.t0, f.t0 + f.life, t); if (u <= 0 || u >= 1) continue;
              const g = ease.outBack(Math.min(u * 4, 1), 1.4) * (1 - ease.inQ(inv(.55, 1, u)));
              const R = (18 + 52 * sp) * f.rr, x = P.x + Math.cos(f.a) * R, y = P.y + Math.sin(f.a) * R * K - 3;
              const r = f.s * g; if (r < .8) continue;
              c.fillStyle = pass ? '#f4fdff' : '#7cc8f2';
              lumpy(c, x + (pass ? -1 : 1), y + (pass ? -2 : 1.5), r * (pass ? .86 : 1), f.seed + t * .8, .22, 18, .8); c.fill();
            }
          },
        },
        {
          id: 'ripples', name: 'Gợn lan', role: 'Phụ', blend: 'normal', t: [hit, dur],
          desc: 'Gợn phẳng xanh nhạt lan ra từ chân cột và từ chỗ mỗi giọt lớn rơi xuống: thời điểm và vị trí lấy từ đường bay của chính các giọt.',
          draw(c, t, S) {
            for (let k = 0; k < 2; k++) {
              const u = inv(hit + k * .18, hit + k * .18 + 1.1, t); if (u <= 0 || u >= 1) continue;
              c.fillStyle = rgba('#8fd8ff', .85 * (1 - u));
              ribbon(c, wobbleLoop(P.x, P.y, 34 + 120 * ease.outC(u), k * 2.3, t * .3, .05, 90), () => 3.4 * (1 - u) + .9, k * 5, t, .35, -.75, 4);
            }
            for (const L of S.lands) {
              const u = inv(L.t0, L.t0 + .5, t); if (u <= 0 || u >= 1) continue;
              c.fillStyle = rgba('#b6e9ff', .85 * (1 - u));
              ribbon(c, wobbleLoop(L.x, L.y, L.s * (.8 + 2.2 * ease.outC(u)), L.x * .1, 0, .1, 28), () => 1.9 * (1 - u) + .6, L.x, 0, .3, -.9, 3);
            }
          },
        },
        {
          id: 'spec', name: 'Ánh phản chiếu', role: 'Lõi', blend: 'normal', t: [hit, hit + 1.45],
          desc: 'Mảng trắng phẳng nơi mặt nước dày nhất hướng về nguồn sáng, cộng vệt sáng mảnh chạy dọc cột: chỗ phản chiếu đi theo hình nước, nằm gọn trong hình bóng.',
          draw(c, t, S) {
            const Gd = memo(S, 'liq', t, () => liquid(t, S));
            const clip = memo(S, 'lclip', t, () => vshape(Gd, .6));
            const u = inv(hit, hit + 1.2, t), h = Math.min(1, inv(hit, hit + .25, t)) * 210 * (1 - ease.inQ(inv(hit + .5, hit + 1.2, t)));
            if (h < 8) return;
            c.save(); c.clip(clip, 'evenodd'); c.fillStyle = 'rgba(255,255,255,.85)';
            for (const [ox, w, k] of [[-9, 3.2, 0], [-3, 1.3, 1]]) {
              const pts = arr(12, i => { const f = i / 11; return [P.x + ox + 4 * n2(f * 2 - t * 2, k * 7), P.y - 20 - f * h]; });
              ribbon(c, pts, () => w, k * 3, t * 2, .7, -.35, 3);
            }
            c.restore();
          },
        },
        {
          id: 'glow', name: 'Ánh nước', role: 'Quầng sáng', blend: 'add', t: [hit - .05, hit + 1],
          desc: 'Quầng xanh rất nhẹ: nước không phát sáng, chỉ cần một chút để tách khỏi nền tối.',
          draw(c, t) { glow(c, P.x, P.y - 80, 130, col(pal, .55), .22 * env(t, hit - .05, hit + 1, .1, .5)); },
        },
        {
          id: 'flash', name: 'Chớp nước', role: 'Chớp', blend: 'normal', t: [hit, hit + .12],
          desc: 'Một vòng trắng phẳng nở nhanh rồi mảnh dần, 0,12 s: va chạm của nước mềm hơn lửa và sét.',
          draw(c, t) { const u = inv(hit, hit + .12, t); c.fillStyle = rgba('#ffffff', 1 - u); ribbon(c, wobbleLoop(P.x, P.y - 4, 20 + 60 * ease.outC(u), 3.3, 0, .08, 48, K), () => 6 * (1 - u) + .5, 2, 0, .3, -1, 3); },
        },
        {
          id: 'refract', name: 'Khúc xạ', role: 'Méo', blend: 'distort', t: [hit, hit + 1],
          desc: 'Mặt đất quanh chân cột gợn méo theo nhiễu như nhìn qua lớp nước.',
          draw(c, t) {
            const a = env(t, hit, hit + 1, .1, .4);
            V.distortRows(c, P.y - 30, P.y + 40, P.x - 120, P.x + 120, y => a * 2.6 * fbm(y * .12 - t * 6, t, 2));
          },
        },
        {
          id: 'mist', name: 'Hơi nước', role: 'Tan biến', blend: 'normal', t: [hit + .3, dur],
          desc: 'Hơi nước là hai mảng phẳng trong suốt (xanh nhạt và trắng lệch lên trên) loang quanh chân và trôi lên chậm: kết thúc êm mà vẫn giữ nét vector.',
          draw(c, t) {
            const a = env(t, hit + .3, dur, .4, .6);
            const Gd = field(P.x - 150, P.y - 160, P.x + 150, P.y + 30, 4, (x, y) => {
              const dx = (x - P.x) / 130, dy = (y - P.y + 40 + (t - hit) * 25) / 70;
              const m = 1 - Math.hypot(dx, dy);
              const n = fbm(x * .015 + t * .3, y * .02 + t * .4, 3);
              return (m * .8 + n * .6) * a - .32;
            });
            vstack(c, Gd, [{ lv: 0, fill: 'rgba(170,220,250,.28)' }, { lv: .14, fill: 'rgba(235,249,255,.3)', dx: -3, dy: -5 }]);
          },
        },
      ],
    });
  }

  /* ============================ ICE ============================ */
  {
    const hit = .55, dur = 2.3, TS = dur - .8;
    const pal = ['#0a1730', '#1c4a8a', '#3a86cc', '#6ec4f0', '#b8ecff', '#e8fbff', '#ffffff'];
    const LFROST = lut([[.08, '#bfe6ff', 0], [.22, '#8fd0ff', .22], [.42, '#c4ecff', .38], [.62, '#f2fbff', .55], [.85, '#ffffff', .7]], .06);
    const LFOG = lut([[0, '#dff4ff', 0], [.25, '#e4f7ff', .2], [.5, '#f0fbff', .36]], .14);
    // a crystal: irregular hexagonal prism seen from the side. Points are built once in local units
    // (x across, y up, 0..1) and scaled by growth, so each spike keeps its own uneven facets.
    const crystal = (r, lean) => {
      const sh = r.r(.55, .82), tipx = r.r(-.25, .25) + lean * .2, ridge = r.r(-.35, .25);
      const ls = [-1 + r.r(-.08, .1), r.r(.0, .08)], rs = [1 + r.r(-.1, .08), r.r(0, .06)];
      return {
        L: [ls, [-r.r(.75, .95), sh * r.r(.9, 1.06)], [tipx, 1], [r.r(.7, .95), sh * r.r(.85, 1.05)], rs],
        ridge: [[ridge, 0], [ridge * .5 + tipx * .5, sh * r.r(.85, 1)], [tipx, 1]],
        cracks: arr(r.i(2, 3), () => [[r.r(-.7, .5), r.r(.05, .4)], [r.r(-.4, .6), r.r(.4, .8)], [r.r(-.2, .3), r.r(.55, .95)]]),
        streak: r.r(-.5, .1),
      };
    };
    // local (u, v) on a spike to screen, with lean and overshoot growth
    function toScreen(p, g, u, v) {
      const H = p.h * g, x = u * p.w, y = -v * H;
      const ca = Math.cos(p.ang), sa = Math.sin(p.ang);
      return [p.x + x * ca - y * sa, p.y + x * sa + y * ca];
    }
    const growth = (p, t) => ease.outBack(inv(p.t0, p.t0 + .13, t), 2.0);
    ELEMENTS.push({
      id: 'ice', name: 'Băng', title: 'Gai băng trồi', dur, hit, pal, accent: '#8fdcff',
      shape: 'Vẫn góc cạnh, nhưng không đều: mỗi gai là một lăng trụ sáu cạnh có vai, đỉnh lệch và đường sống lệch tâm, ngả ra ngoài theo khoảng cách tới tâm. Cụm gai mọc dây chuyền từ giữa ra (gai gần tâm cao và sớm hơn). Sương giá là trường nhiễu có gân (nhiễu "sống lưng") lan với mép răng cưa.',
      colour: 'Xanh lạnh, ít bão hoà ở vùng sáng. Mỗi mặt gai có màu theo hướng của nó so với nguồn sáng, đậm dần xuống chân (ánh sáng bị hấp thụ trong băng), đỉnh sáng; vết rạn trắng mờ bên trong, viền xanh đậm mảnh.',
      timing: 'Báo trước 0,55 s (sương giá bò ra, hơi lạnh hút vào), gai bật dây chuyền trong 0,15 s có vượt quá, đứng yên, rạn lan 0,2 s rồi vỡ thành mảnh không đều, nảy một lần trên đất; sương lạnh bò sát đất và tuyết trôi theo dòng xoáy nhẹ.',
      shake: t => 3.5 * decay(t, hit, .15) + 2.5 * decay(t, TS, .2),
      build(seed) {
        const r = rng(seed);
        const spikes = [{ gx: 0, gz: 3, h: 196, w: 22 }];
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * TAU + r.r(-.25, .25), R = i % 2 ? r.r(48, 72) : r.r(22, 42);
          spikes.push({ gx: Math.cos(a) * R, gz: Math.sin(a) * R, h: lerp(150, 60, (R - 22) / 50) * r.r(.8, 1.1), w: lerp(17, 11, (R - 22) / 50) * r.r(.85, 1.15) });
        }
        for (const s of spikes) {
          const d = Math.hypot(s.gx, s.gz);
          s.x = P.x + s.gx; s.y = P.y + s.gz * K; s.ang = (s.gx / 80) * .75 + r.r(-.1, .1);
          s.t0 = hit + d * .0016 + r.r(0, .025); s.geo = crystal(r, Math.sign(s.gx)); s.seed = r.r(0, 99);
        }
        spikes.sort((a, b) => a.y - b.y);
        const shards = [];
        for (const s of spikes) for (let k = 0; k < Math.round(s.h / 30); k++) {
          const f = r.r(.1, .9), x = s.x + Math.sin(s.ang) * s.h * f, y = s.y - Math.cos(s.ang) * s.h * f, n = r.i(3, 5), sz = skew(r, 4, 14, 1.6);
          shards.push({ t0: TS + r.r(0, .06), x, y, vx: r.r(-140, 140) + Math.sin(s.ang) * 90, vy: -r.r(40, 240), spin: r.r(-11, 11), rot: r.r(0, TAU), floor: s.y + r.r(-6, 22), lit: r.r(.35, .8),
            pts: arr(n, j => { const a = j / n * TAU + r.r(-.3, .3), rr = sz * r.r(.45, 1); return [Math.cos(a) * rr, Math.sin(a) * rr * r.r(.5, 1)]; }) });
        }
        return {
          spikes, shards,
          motes: arr(22, () => ({ a: r.r(0, TAU), r0: r.r(90, 170), t0: r.r(0, .28), h: r.r(0, 90), sp: r.r(1.6, 3), seed: r.r(0, 20) })),
          glints: arr(16, () => ({ k: r.i(0, spikes.length - 1), t0: hit + .15 + r.r(0, 1.05), f: r.r(.4, .97), u: r.r(-.6, .6), s: skew(r, 7, 15) })),
          snow: arr(40, () => ({ x: P.x + r.r(-150, 150), y: P.y - r.r(40, 260), t0: hit + r.r(-.1, .7), vx: r.r(-10, 10), vy: r.r(20, 50), s: skew(r, .9, 2.6), seed: r.r(0, 40) })),
        };
      },
      layers: [
        {
          id: 'frost', name: 'Sương giá', role: 'Vết đất', blend: 'normal', back: true, t: [.05, dur],
          desc: 'Mảng sương giá là trường nhiễu: mép lan ra theo nhiễu (răng cưa, không tròn), bên trong có gân tinh thể từ nhiễu sống lưng. Vừa báo trước vừa là vết đất ở lại.',
          draw(c, t) {
            const p = ease.outQ(inv(.05, hit + .1, t)), a = 1 - inv(dur - .45, dur, t);
            const R = 125 * p + 2;
            const Gd = field(P.x - 150, P.y - 55, P.x + 150, P.y + 55, 2, (x, y) => {
              const dx = (x - P.x) / R, dy = (y - P.y) / (R * K), d = Math.hypot(dx, dy);
              const ang = Math.atan2(dy, dx);
              const front = 1 - d + .22 * fbm(Math.cos(ang) * 2.2, Math.sin(ang) * 2.2 + 3, 3);
              if (front < -.1) return 0;
              const vein = ridge(x * .03, y * .075, 4);
              return (smooth(-.05, .3, front) * (.3 + .7 * Math.pow(vein, 4)) * (1 - .45 * smooth(.35, .9, front)) + smooth(.75, 1.1, front) * .25) * a;
            });
            paint(c, Gd, LFROST);
          },
        },
        {
          id: 'inhale', name: 'Hơi lạnh hút vào', role: 'Báo trước', blend: 'add', t: [0, hit + .02],
          desc: 'Hạt lạnh bị hút về tâm theo đường xoắn có nhiễu, mỗi hạt một tốc độ; lõi lạnh sáng dần: dồn năng lượng trước khi bật.',
          draw(c, t, S) {
            const u0 = inv(0, hit, t);
            glow(c, P.x, P.y - 20, 20 + 30 * u0, col(pal, .85), .6 * u0);
            for (const p of S.motes) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const rr = p.r0 * (1 - ease.inQ(u)) * (1 + .15 * n2(u * 3, p.seed)) + 4, a = p.a + u * p.sp, y = P.y - p.h * (1 - u) - 10;
              const x = P.x + Math.cos(a) * rr, yy = y + Math.sin(a) * rr * .4;
              const x2 = P.x + Math.cos(a - .25) * (rr + 16), y2 = y + Math.sin(a - .25) * (rr + 16) * .4;
              c.fillStyle = ramp(pal, .9, Math.min(u * 3, 1)); taper(c, [[x2, y2], [x, yy]], 0, 1.3, 2.4);
            }
          },
        },
        {
          id: 'spikes', name: 'Gai băng', role: 'Thân', blend: 'normal', t: [hit, TS],
          desc: 'Thân chính: 13 gai lăng trụ không đều, ngả ra ngoài, mọc dây chuyền từ tâm. Mỗi mặt tô theo hướng so với nguồn sáng, đậm dần xuống chân; vết rạn trắng mờ bên trong, rạn lan ra trước khi vỡ.',
          draw(c, t, S) {
            const ck = inv(TS - .22, TS, t);
            for (const p of S.spikes) {
              if (t < p.t0) continue;
              const g = growth(p, t), Gm = p.geo, sc = (pts) => pts.map(q => toScreen(p, g, q[0], q[1]));
              const O = sc(Gm.L), Rg = sc(Gm.ridge), base = toScreen(p, g, 0, 0), top = toScreen(p, g, Gm.L[2][0], 1);
              const depth = clamp((p.y - P.y) / 25, -1, 1);
              // two faces split by the off-centre ridge, each with a vertical gradient (dark foot, light tip)
              const face = (pts, lo, hi) => {
                const gr = c.createLinearGradient(base[0], base[1], top[0], top[1]);
                gr.addColorStop(0, ramp(pal, lo, 1)); gr.addColorStop(.7, ramp(pal, (lo + hi) / 2, 1)); gr.addColorStop(1, ramp(pal, hi, 1));
                c.fillStyle = gr; poly(c, pts); c.fill();
              };
              const lean = p.ang;
              face([O[0], O[1], O[2], Rg[1], Rg[0]], .5 + depth * .06 - lean * .12, .9 - lean * .1);
              face([Rg[0], Rg[1], O[2], O[3], O[4]], .26 + depth * .05 + lean * .1, .58 + lean * .08);
              // small top facet catches the light
              c.fillStyle = ramp(pal, .88, .9); poly(c, [O[1], O[2], Rg[1]]); c.fill();
              // inner cracks: faint at rest, spreading and brightening before the break
              c.strokeStyle = rgba(pal[6], .25 + .65 * ck); c.lineWidth = .9 + .8 * ck; c.lineJoin = 'round';
              for (const cr of Gm.cracks) {
                const pts = sc(cr.slice(0, 2 + Math.round(ck)));
                polyline(c, pts); c.stroke();
              }
              c.strokeStyle = ramp(pal, .1, 1); c.lineWidth = 1.8; c.lineJoin = 'round'; poly(c, O); c.stroke();
            }
          },
        },
        {
          id: 'facets', name: 'Cạnh sáng', role: 'Lõi', blend: 'add', t: [hit, TS],
          desc: 'Đường trắng trên cạnh và sống hướng về nguồn sáng, cùng một dải loé chạy dọc trong thân (khúc xạ): làm băng trong và sắc.',
          draw(c, t, S) {
            for (const p of S.spikes) {
              if (t < p.t0) continue;
              const g = growth(p, t), Gm = p.geo;
              const e = [toScreen(p, g, Gm.L[0][0] * .9, .05), toScreen(p, g, Gm.L[1][0], Gm.L[1][1]), toScreen(p, g, Gm.L[2][0], 1)];
              c.fillStyle = rgba(pal[6], .7); taper(c, e, .6, 1.6, .4);
              const rg = Gm.ridge.map(q => toScreen(p, g, q[0], q[1]));
              c.fillStyle = rgba(pal[5], .45); taper(c, rg, 1.4, 1, .3);
              const s = ((t - p.t0) * .8 + p.seed / 9) % 1, q = toScreen(p, g, Gm.streak, .15 + .7 * s);
              glow(c, q[0], q[1], 6 + p.w * .25, a => rgba(pal[6], a), .5 * Math.sin(Math.PI * s));
            }
          },
        },
        {
          id: 'flash', name: 'Chớp lạnh', role: 'Chớp', blend: 'add', t: [hit, hit + .12],
          desc: 'Chớp trắng xanh ngắn khi gai bật lên.',
          draw(c, t) { const u = inv(hit, hit + .12, t); glow(c, P.x, P.y - 50, 120, col(pal, .95), .85 * (1 - ease.outQ(u))); },
        },
        {
          id: 'ring', name: 'Vòng băng', role: 'Phụ', blend: 'add', t: [hit, hit + .45],
          desc: 'Vòng xung kích răng cưa (đa giác lởm chởm theo nhiễu) và đứt quãng: cùng ngôn ngữ góc cạnh với gai nhưng không đều.',
          draw(c, t) {
            const u = inv(hit, hit + .45, t), R = 20 + 135 * ease.outC(u);
            const pts = wobbleLoop(P.x, P.y, R, 6.6, u * 2, .2, 26);
            c.fillStyle = ramp(pal, .88, 1 - u);
            ribbon(c, pts, () => 4.5 * (1 - u) + .6, 3, 0, .7, -.35 + u * .4, 5);
          },
        },
        {
          id: 'glints', name: 'Lấp lánh', role: 'Tia lửa', blend: 'add', t: [hit + .1, TS],
          desc: 'Sao bốn cánh cỡ khác nhau loé lên ở điểm ngẫu nhiên trên gai, mỗi cái 0,22 s: dấu hiệu của băng.',
          draw(c, t, S) {
            for (const q of S.glints) {
              const u = inv(q.t0, q.t0 + .22, t); if (u <= 0 || u >= 1) continue;
              const p = S.spikes[q.k]; if (t < p.t0) continue;
              const [x, y] = toScreen(p, growth(p, t), q.u * (1 - q.f), q.f);
              const s = Math.sin(Math.PI * u) * q.s;
              c.fillStyle = rgba(pal[6], 1); star(c, x, y, s); glow(c, x, y, s * 1.3, col(pal, .9), .5);
            }
          },
        },
        {
          id: 'mist', name: 'Khói lạnh', role: 'Khói', blend: 'normal', t: [hit, dur],
          desc: 'Sương lạnh là trường nhiễu kéo dẹt theo chiều ngang, bò sát đất và lan ra (khí lạnh nặng hơn không khí), mép tơi theo nhiễu.',
          draw(c, t) {
            const a = env(t, hit, dur, .3, .6), sp = ease.outC(inv(hit, hit + 1.2, t));
            const Gd = field(P.x - 180, P.y - 70, P.x + 180, P.y + 45, 3, (x, y) => {
              const dx = (x - P.x) / (60 + 110 * sp), dy = (y - P.y + 8) / (26 + 14 * sp);
              const m = 1 - Math.hypot(dx, dy);
              const n = fbm(x * .014 - Math.sign(x - P.x) * t * .5, y * .045 + t * .2, 4);
              return (m * .9 + n * .75) * a;
            });
            paint(c, Gd, LFOG);
          },
        },
        {
          id: 'shards', name: 'Mảnh vỡ', role: 'Tan biến', blend: 'normal', t: [TS, dur],
          desc: 'Gai vỡ thành mảnh không đều (3 đến 5 cạnh, cỡ lệch), xoay, rơi theo trọng lực, nảy một lần và trượt trên đất rồi tan.',
          draw(c, t, S) {
            for (const p of S.shards) {
              const a = age(t, p); if (a < 0) continue;
              const fade = 1 - inv(.45, .8, a); if (fade <= 0) continue;
              const q = advect(p, a, { g: 900, floor: p.floor, bounce: .3 });
              const rot = p.rot + p.spin * a * (q.y >= p.floor - .5 ? .3 : 1);
              c.save(); c.translate(q.x, q.y); c.rotate(rot); c.globalAlpha = fade;
              c.fillStyle = ramp(pal, p.lit, 1); poly(c, p.pts); c.fill();
              c.fillStyle = ramp(pal, p.lit + .2, 1); poly(c, [p.pts[0], p.pts[1], [0, 0]]); c.fill();
              c.strokeStyle = ramp(pal, .1, 1); c.lineWidth = 1.2; poly(c, p.pts); c.stroke();
              c.restore();
            }
          },
        },
        {
          id: 'snow', name: 'Tuyết rơi', role: 'Hạt', blend: 'add', t: [hit, dur],
          desc: 'Tuyết cỡ lệch rơi chậm trong dòng nhiễu cuộn, mỗi hạt trôi một đường riêng: kéo dài cảm giác lạnh.',
          draw(c, t, S) {
            for (const p of S.snow) {
              const a = age(t, p); if (a < 0) continue;
              const q = advect(p, a, { turb: 22, sc: .015 }); if (q.y > P.y + 20) continue;
              const al = Math.min(a * 3, 1) * (1 - inv(dur - .4, dur, t));
              glow(c, q.x, q.y, p.s * 3, a2 => rgba(pal[5], a2), .7 * al);
            }
          },
        },
      ],
    });
  }

  /* ============================ LIGHTNING ============================ */
  {
    const hit = .5, dur = 1.6;
    const pal = ['#0b0820', '#2a1f7a', '#4a4be0', '#6f8cff', '#a8d4ff', '#dff3ff', '#ffffff'];
    const strikes = [[hit, hit + .09, 1], [hit + .15, hit + .2, .75], [hit + .29, hit + .33, .55]];
    const strikeAt = t => strikes.find(s => t >= s[0] && t <= s[1]);
    const jit = (pts, t, k) => { const r = rng(Math.floor(t * 30) * 7 + k); return pts.map((p, i) => i === 0 || i === pts.length - 1 ? p : [p[0] + r.r(-3, 3), p[1] + r.r(-2, 2)]); };
    const stroke3 = (c, pts, w, a) => {
      c.lineJoin = 'round'; c.lineCap = 'round';
      polyline(c, pts); c.strokeStyle = ramp(pal, .45, .3 * a); c.lineWidth = w * 2.6; c.stroke();
      c.strokeStyle = ramp(pal, .72, .85 * a); c.lineWidth = w; c.stroke();
      c.strokeStyle = rgba(pal[6], a); c.lineWidth = w * .38; c.stroke();
    };
    ELEMENTS.push({
      id: 'lightning', name: 'Sét', title: 'Sét đánh xuống', dur, hit, pal, accent: '#8fb2ff',
      shape: 'Đường gấp khúc, chẻ nhánh, xuất hiện tức thì. Không có chuyển động mượt: tia hiện ra, nháy, đổi hình, đánh lại.',
      colour: 'Tương phản cao nhất bộ: nền tối đi trước khi sét đánh, lõi trắng tinh, viền xanh nhạt, quầng xanh tím. Gần như mọi lớp cộng màu, vì sét là ánh sáng thuần.',
      timing: 'Báo trước 0,5 s (nền tối lại, điện bò trên đất, tia dẫn đường từ trên xuống), đánh trong 1 đến 3 khung hình, đánh lại 2 lần yếu dần, điện dư nháy lách tách rồi tắt.',
      shake: t => { const s = strikeAt(t); return s ? 8 * s[2] * (1 - (t - s[0]) / (s[1] - s[0] + .15)) : 3 * decay(t, hit + .09, .25); },
      build(seed) {
        const r = rng(seed);
        const mains = strikes.map((s, i) => bolt(rng(seed + i * 31), P.x + r.r(-80, 80), -20, P.x + r.r(-4, 4), P.y - 4, 70, 7));
        const branches = mains.map((m, i) => arr(5 - i, () => {
          const k = Math.floor(r.r(.2, .72) * m.length), a = m[k], dir = r.s();
          return { k, pts: bolt(rng(r.i(1, 1e6)), a[0], a[1], a[0] + dir * r.r(40, 110), a[1] + r.r(40, 120), 22, 5) };
        }));
        return {
          mains, branches,
          sparks: arr(46, i => { const an = -Math.PI / 2 + r.r(-1.45, 1.45), sp = r.r(250, 650); return { t0: i < 34 ? hit : hit + .15, x: P.x, y: P.y - 6, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * .8, life: r.r(.22, .55) }; }),
          scorch: arr(16, i => i % 2 ? r.r(.35, .55) : r.r(.8, 1.1)),
          smoke: arr(7, () => ({ x: P.x + r.r(-25, 25), t0: hit + r.r(.1, .4), life: r.r(.8, 1.1), r0: r.r(10, 16) })),
        };
      },
      layers: [
        {
          id: 'darken', name: 'Tối nền', role: 'Vết đất', blend: 'normal', back: true, t: [.05, 1.25],
          desc: 'Cả khung tối đi trước khi sét đánh: nền tối cho ánh sáng thêm khoảng để chói. Đây là cách tăng tương phản mạnh nhất.',
          draw(c, t) { c.fillStyle = `rgba(6,6,22,${(.45 * env(t, .05, 1.25, .3, .45)).toFixed(3)})`; c.fillRect(-20, -20, W + 40, H + 40); },
        },
        {
          id: 'scorch', name: 'Vết cháy', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vết cháy hình sao gai dưới đất: sét để lại dấu.',
          draw(c, t, S) {
            const a = .6 * ease.outC(inv(hit, hit + .1, t)) * (1 - inv(dur - .3, dur, t));
            c.fillStyle = `rgba(14,10,22,${a.toFixed(3)})`;
            poly(c, S.scorch.map((k, i) => gp(i / S.scorch.length * TAU, 52 * k))); c.fill();
          },
        },
        {
          id: 'charge', name: 'Tích điện', role: 'Báo trước', blend: 'add', t: [0, hit],
          desc: 'Tia điện nhỏ bò trên đất, dày dần; 0,12 s cuối có tia dẫn đường mờ đi từ trời xuống: báo đúng nơi sắp đánh.',
          draw(c, t, S) {
            const u = inv(0, hit, t), n = Math.floor(1 + 6 * u), r = rng(Math.floor(t * 20) + 3);
            for (let i = 0; i < n; i++) {
              const [x, y] = gp(r.r(0, TAU), r.r(5, 60)), an = r.r(0, TAU), L = r.r(14, 34);
              const pts = bolt(r, x, y, x + Math.cos(an) * L, y + Math.sin(an) * L * K, 8, 4);
              stroke3(c, pts, 1.6, .5 + .5 * u);
            }
            glow(c, P.x, P.y, 30 + 30 * u, col(pal, .7), .35 * u);
            const lp = inv(hit - .12, hit, t);
            if (lp > 0) { const m = S.mains[0], k = Math.max(2, Math.floor(m.length * lp)); stroke3(c, jit(m.slice(0, k), t, 1), 1.4, .45 * (Math.floor(t * 40) % 2 ? 1 : .5)); }
          },
        },
        {
          id: 'bolt', name: 'Tia chính', role: 'Lõi', blend: 'add', t: [hit, hit + .33],
          desc: 'Tia gấp khúc từ trời xuống, vẽ ba nét: quầng rộng xanh tím, giữa xanh nhạt, lõi trắng mảnh. Đổi hình mỗi khung, đánh 3 lần yếu dần.',
          draw(c, t, S) {
            strikes.forEach((s, i) => { if (t >= s[0] && t <= s[1]) stroke3(c, jit(S.mains[i], t, i), 6, s[2]); });
          },
        },
        {
          id: 'branches', name: 'Nhánh rẽ', role: 'Phụ', blend: 'add', t: [hit, hit + .32],
          desc: 'Nhánh ngắn hơn, mảnh hơn, tắt sớm hơn tia chính: thứ bậc rõ, tia chính luôn nổi nhất.',
          draw(c, t, S) {
            strikes.forEach((s, i) => { if (t >= s[0] && t <= s[1] - .015) for (const b of S.branches[i]) stroke3(c, jit(b.pts, t, i + 9), 2.4, s[2] * .8); });
          },
        },
        {
          id: 'glow', name: 'Quầng điện', role: 'Quầng sáng', blend: 'add', t: [hit, hit + .5],
          desc: 'Quầng xanh dọc theo tia và một quầng lớn ở điểm đánh: soi sáng cả khung trong tích tắc.',
          draw(c, t, S) {
            const s = strikeAt(t);
            if (s) { const m = S.mains[strikes.indexOf(s)]; for (let i = 0; i < m.length; i += 16) glow(c, m[i][0], m[i][1], 55, col(pal, .55), .3 * s[2]); }
            glow(c, P.x, P.y - 20, 150, col(pal, .6), .55 * (s ? s[2] : 0) + .25 * decay(t, hit, .5));
          },
        },
        {
          id: 'flash', name: 'Chớp toàn khung', role: 'Chớp', blend: 'add', t: [hit, hit + .35],
          desc: 'Khung đầu tiên của mỗi lần đánh sáng trắng toàn khung: cú chớp ngắn nhất và mạnh nhất bộ.',
          draw(c, t) {
            for (const s of strikes) { const u = inv(s[0], s[0] + .06, t); if (t >= s[0] && u < 1) { c.fillStyle = ramp(pal, .9, .5 * s[2] * (1 - u)); c.fillRect(-20, -20, W + 40, H + 40); } }
          },
        },
        {
          id: 'burst', name: 'Tia nổ mặt đất', role: 'Phụ', blend: 'add', t: [hit, hit + .25],
          desc: 'Tia thẳng toả ra trên mặt đất và một vòng: cho thấy năng lượng đập xuống rồi tản ra.',
          draw(c, t) {
            const u = inv(hit, hit + .25, t), L = 30 + 115 * ease.outE(u);
            c.fillStyle = ramp(pal, .85, 1 - u);
            for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2; taper(c, [[P.x, P.y], gp(a, L * (i % 2 ? .65 : 1))], 6 * (1 - u) + 1, 3, 0); }
            ring(c, P.x, P.y, L * .8, 3 * (1 - u), ramp(pal, .95, 1 - u));
          },
        },
        {
          id: 'sparks', name: 'Tia lửa điện', role: 'Tia lửa', blend: 'add', t: [hit, hit + .75],
          desc: 'Vệt thẳng bắn rất nhanh rồi phanh gấp (lực cản lớn), từ trắng nguội sang xanh.',
          draw(c, t, S) {
            for (const p of S.sparks) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = ball(p, a, 3.5, 700), [vx, vy] = ballVel(p, a, 3.5, 700);
              c.fillStyle = ramp(pal, 1 - u * .5, 1 - u);
              taper(c, [[x, y], [x - vx * .03, y - vy * .03]], 3, 2, .3);
            }
          },
        },
        {
          id: 'arcs', name: 'Điện dư', role: 'Tan biến', blend: 'add', t: [hit + .3, dur],
          desc: 'Tia nhỏ nháy lách tách quanh mục tiêu, thưa dần: dư âm của cú đánh.',
          draw(c, t) {
            const u = inv(hit + .3, dur, t), slot = Math.floor(t * 16), r = rng(slot * 13 + 5);
            if (r() > (1 - u) * .95) return;
            const n = r.i(1, 3);
            for (let i = 0; i < n; i++) {
              const x = P.x + r.r(-40, 40), y = P.y - r.r(0, 95), an = r.r(0, TAU), L = r.r(14, 30);
              stroke3(c, bolt(r, x, y, x + Math.cos(an) * L, y + Math.sin(an) * L, 7, 4), 1.6, 1 - u * .6);
            }
          },
        },
        {
          id: 'smoke', name: 'Khói khét', role: 'Khói', blend: 'normal', t: [hit + .1, dur],
          desc: 'Vài cụm khói xám nhỏ bốc lên từ vết cháy.',
          draw(c, t, S) {
            for (const p of S.smoke) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life; puff(c, p.x, P.y - 10 - 50 * a, p.r0 * (1 + 1.4 * u), a2 => rgba('#55576a', a2), .38 * Math.sin(Math.PI * u));
            }
          },
        },
      ],
    });
  }

  /* ============================ LIGHTNING 2 ============================ */
  // Review of 2026-12-18 (second pass): drawn the way the lightning rebuilt from the fire reference is drawn (the
  // "Sét tái tạo" card): bold flat shapes that are mostly white core with a thin coloured rim, torn soft edges, a
  // strong two-tier glow made by blurring the shape itself. Only the shape changes: a bolt from the sky to the target's
  // feet, thickest at the top, tapering to a point at the ground. Third pass: no flash at the feet (the flying sparks
  // and the cracks are enough there) and the bolt goes out in one piece, bottom first, then the top.
  // Colour: white-blue instead of white-orange. No darkened background.
  // The ground cracks are the Earth 2 / Earth 3 wedge cracks in blue.
  {
    const hit = .4, dur = 1.5, OFF = 6000;
    const pal = ['#0b1640', '#1d47d6', '#2f7dff', '#5fc4ff', '#a8e6ff', '#e4f8ff', '#ffffff'];
    // the fire lightning's colours mapped to blue: rim (was #ff9a3c), core (was #fff6dc), near and far glow
    const LC = { rim: '#5fc4ff', core: '#f2fcff', near: '#7fd8ff', far: '#2a6cff' };
    const GLOW = k => [[LC.near, .95 * k, 9], [LC.far, .6 * k, 26]];
    const CB = { dark: '#0d1530', wall: '#264a80', lip: '#93ccff', hot: '#f2fdff', glow: '#5cc6ff', ember: '#2650d8' };
    // main strike and one weaker re-strike with a new shape: [start, end, strength]
    const strikes = [[hit, hit + .1, 1], [hit + .34, hit + .4, .7]];   // the re-strike comes once the first bolt is gone
    const OUT = .2;   // how long a bolt takes to go out (bottom first)
    const strikeAt = t => strikes.find(s => t >= s[0] && t <= s[1]);
    const strength = t => { let m = 0; for (const s of strikes) if (t >= s[0]) m = Math.max(m, s[2] * (1 - inv(s[0], s[0] + .3, t))); return m; };

    // resample a centreline (and its widths) every ~step px
    function dense(pts, ws, step = 3.5) {
      const P2 = [], W2 = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
        for (let k = 0; k < n; k++) { const u = k / n; P2.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); W2.push(lerp(ws[i], ws[i + 1], u)); }
      }
      P2.push(pts[pts.length - 1]); W2.push(ws[ws.length - 1]);
      return { P: P2, W: W2 };
    }
    // a torn tapered shape along a dense centreline: each side pushed in and out by noise (the soft ragged edge
    // of the traced lightning), widths given per point
    function rag(P2, W2, seed, amp = .35, f = .3, SL, SR, sk = 1) {
      const n = P2.length, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const a = P2[Math.max(0, i - 1)], b = P2[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const w = W2[i] / 2; if (w <= .05) { L.push(P2[i]); R.push(P2[i]); continue; }
        const nl = 1 + amp * n2(i * f + seed, seed * .7) + (SL ? SL[i] * sk : 0), nr = 1 + amp * n2(i * f + seed + 50, seed * .7 + 3) + (SR ? SR[i] * sk : 0);
        L.push([P2[i][0] - dy / l * w * nl, P2[i][1] + dx / l * w * nl]); R.push([P2[i][0] + dy / l * w * nr, P2[i][1] - dx / l * w * nr]);
      }
      return L.concat(R.reverse());
    }
    // the house style of the fire lightning: blurred glow (add), then a thin rim and a big white core (normal)
    function softPoly(c, polys, passes) {
      const m = c.getTransform(), sc = Math.hypot(m.a, m.b);
      c.save(); c.translate(-OFF, 0); c.fillStyle = '#000';
      for (const [col, a, blur] of passes) {
        if (a <= 0) continue;
        c.shadowColor = rgba(col, a); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * m.a; c.shadowOffsetY = OFF * m.b;
        for (const p of polys) { poly(c, p); c.fill(); }
      }
      c.restore();
    }
    // one shape = { P, W, seed }: glow pass and fill pass are separate so the glow layer can sit under everything
    const shapeOuter = s => rag(s.P, s.W, s.seed, .35, .3, s.SL, s.SR);
    const shapeCore = s => rag(s.P, s.W.map(w => Math.max(0, w * .74 - 1.2)), s.seed + 9, .45, .35, s.SL, s.SR, .9);
    function fillShapes(c, list) {
      c.fillStyle = LC.rim; for (const s of list) { poly(c, shapeOuter(s)); c.fill(); }
      c.fillStyle = LC.core; for (const s of list) { poly(c, shapeCore(s)); c.fill(); }
    }
    const glowShapes = (c, list, k) => { if (list.length && k > 0) softPoly(c, list.map(shapeOuter), GLOW(k)); };

    // ---- bolt shape (fourth pass, after three shape references in ref/vfx/lightning/shape-ref-*.png): curved sweeps
    // mixed with sharp kinks, flat thick stretches that pinch where they twist, notches and spikes on the edges, side
    // branches that sometimes fork, small crescent hooks, a thin strand that splits off and rejoins, twigs near the
    // ground and a few loose slivers beside the bolt. Colour and glow stay as they were.
    const qpts = (a, b, bow, n) => {   // a quadratic bow from a to b, n + 1 points
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const cx = (a[0] + b[0]) / 2 - dy / l * bow, cy = (a[1] + b[1]) / 2 + dx / l * bow;
      return arr(n + 1, k => { const u = k / n, m = 1 - u; return [m * m * a[0] + 2 * m * u * cx + u * u * b[0], m * m * a[1] + 2 * m * u * cy + u * u * b[1]]; });
    };
    // a path through nodes: each span either bows (a curve) or runs straight with a small jag in it (a kink)
    function pathThrough(r, nodes, bowAmt) {
      const out = [nodes[0]];
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i], b = nodes[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        if (r() < .55) out.push(...qpts(a, b, r.s() * r.r(.12, .3) * L * bowAmt, Math.max(2, Math.round(L / 6))).slice(1));
        else { const m = r.r(.35, .65), j = r.s() * r.r(.05, .12) * L; out.push([a[0] + dx * m - dy / L * j, a[1] + dy * m + dx / L * j], b); }
      }
      return out;
    }
    const lenFrac = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c.map(v => v / (c[c.length - 1] || 1)); };
    function makeBolt(r, x0, y0, W0) {
      const x1 = P.x + r.r(-3, 3), y1 = P.y - 4, n = r.i(7, 9), nodes = [[x0, y0]];
      let side = r.s();
      for (let i = 1; i < n; i++) {
        const u = (i + r.r(-.25, .25)) / n, big = r() < .25 ? 1.3 : 1;
        if (r() < .88) side = -side;
        nodes.push([lerp(x0, x1, u) + side * r.r(.3, 1) * 30 * big * (1 - .6 * u), lerp(y0, y1, u)]);
        if (i > 1 && i < n - 2 && r() < .2) { const p = nodes[nodes.length - 1]; nodes.push([p[0] + side * r.r(6, 11), p[1] - r.r(3, 7)]); }   // short back-step
      }
      nodes.push([x1, y1]);
      const c0 = pathThrough(r, nodes, .65), d = dense(c0, c0.map(() => 1)), N = d.P.length, vs = lenFrac(d.P), sr = r.r(0, 200);
      // width: thickest at the sky tapering to the feet; flat thick stretches and thin ones in turn; pinches where it twists
      const pinch = arr(r.i(2, 3), () => [r.r(.08, .85), r.r(.45, .75)]);
      d.W = vs.map(v => {
        const base = W0 * Math.min(1, .6 + v / .05 * .4) * (1.1 - .7 * v);
        const rib = clamp(.88 + .6 * n2(v * 4.5 + sr, sr * .3), .55, 1.3);
        return base * rib * pinch.reduce((m, [c, dep]) => m * (1 - dep * Math.exp(-(((v - c) / .025) ** 2))), 1);
      });
      // notches and spikes on the edges (one side at a time)
      d.SL = arr(N, () => 0); d.SR = arr(N, () => 0);
      for (let q = r.i(6, 10); q > 0; q--) {
        const i = r.i(6, N - 8), S2 = r() < .5 ? d.SL : d.SR, k = r() < .65 ? r.r(.7, 1.5) : -r.r(.4, .7);
        S2[i] += k; S2[i - 1] += k * .35; S2[i + 1] += k * .35;
      }
      const tang = i => { const a = d.P[Math.max(0, i - 3)], b = d.P[Math.min(N - 1, i + 3)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      const idx = v => clamp(Math.round(v * (N - 1)), 1, N - 2);
      const parts = [];
      const put = (pts, wf, i0) => { const dd = dense(pts, pts.map(() => 1), 3.5), M = dd.P.length; parts.push({ P: dd.P, W: dd.P.map((_, k) => wf(k / (M - 1))), seed: r.r(0, 200), i0 }); return dd; };
      // side branches: zigzag off the bolt, thinning to a point; some fork once
      for (let q = r.i(3, 5); q > 0; q--) {
        const v = r.r(.12, .85), i0 = idx(v), w0 = Math.max(3.2, d.W[i0] * r.r(.45, .65)), len = r.r(28, 70) * (1 - .3 * v);
        let a = tang(i0) + r.s() * r.r(.6, 1.1), p = d.P[i0]; const nd = [p], m = r.i(2, 3);
        if (Math.sin(a) < .25) a = Math.atan2(.35, Math.cos(a));   // branches hang downward, never back up the sky
        for (let k = 0; k < m; k++) { a += r.r(-.5, .5); const l = len / m * r.r(.8, 1.2); p = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; nd.push(p); }
        const dd = put(pathThrough(r, nd, .8), u => w0 * (1 - u) ** .9 + .3, i0);
        if (r() < .45) {
          const j = Math.floor(dd.P.length * r.r(.3, .6)), pa = dd.P[j], wj = w0 * (1 - j / dd.P.length) * .75, fa = a + r.s() * r.r(.5, .9), fl = len * r.r(.3, .5);
          put(pathThrough(r, [pa, [pa[0] + Math.cos(fa) * fl * .5, pa[1] + Math.sin(fa) * fl * .5], [pa[0] + Math.cos(fa + r.r(-.4, .4)) * fl, pa[1] + Math.sin(fa) * fl]], .8), u => wj * (1 - u) ** .9 + .2, i0 + 3);
        }
      }
      // small crescent hooks hanging off the bolt
      for (let q = r.i(2, 3); q > 0; q--) {
        const i0 = idx(r.r(.15, .8)), a = tang(i0) + r.s() * r.r(.9, 1.6), l = r.r(14, 24), p = d.P[i0], w0 = Math.max(3, d.W[i0] * .5);
        put(qpts(p, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], r.s() * l * .45, 8), u => w0 * (1 - u) ** .8 + .2, i0);
      }
      // a thin strand that splits off and rejoins further down
      if (r() < .6) {
        const i0 = idx(r.r(.18, .5)), i1 = Math.min(N - 2, i0 + Math.round(N * r.r(.08, .13))), w0 = Math.max(2.6, d.W[i0] * .4);
        put(qpts(d.P[i0], d.P[i1], r.s() * r.r(14, 24), 12), u => w0 * (.35 + .65 * Math.sin(Math.PI * u)), i1);
      }
      // twigs near the ground, flicked out sideways and up
      for (let q = r.i(2, 3); q > 0; q--) {
        const i0 = idx(r.r(.74, .94)), a = tang(i0) + r.s() * r.r(1.3, 2.2), l = r.r(10, 22), p = d.P[i0];
        put(pathThrough(r, [p, [p[0] + Math.cos(a) * l * .55, p[1] + Math.sin(a) * l * .55], [p[0] + Math.cos(a + r.r(-.5, .5)) * l, p[1] + Math.sin(a + r.r(-.5, .5)) * l]], .6), u => 4.8 * (1 - u) ** .8 + .3, i0);
      }
      // loose slivers beside the bolt
      for (let q = r.i(2, 4); q > 0; q--) {
        const i0 = idx(r.r(.3, .95)), a = tang(i0) + r.s() * Math.PI / 2, off = r.r(12, 24), c = [d.P[i0][0] + Math.cos(a) * off, d.P[i0][1] + Math.sin(a) * off];
        const b = tang(i0) + r.r(-.6, .6), l = r.r(10, 18), hw = r.r(2.8, 4);
        put(qpts([c[0] - Math.cos(b) * l / 2, c[1] - Math.sin(b) * l / 2], [c[0] + Math.cos(b) * l / 2, c[1] + Math.sin(b) * l / 2], r.s() * l * .3, 6), u => 2 * hw * Math.sin(Math.PI * u) ** .8, i0);
      }
      return { P: d.P, W: d.W, SL: d.SL, SR: d.SR, seed: sr, parts };
    }

    // the first k points of a shape, the cut end tapered to a point
    function cut(s, k, mul, T = 14) {
      k = Math.min(k, s.P.length); if (k < 2) return null;
      const t = Math.min(T, k - 1);
      return { P: s.P.slice(0, k), W: s.W.slice(0, k).map((w, j) => w * mul * Math.min(1, (k - 1 - j) / t) ** .7), SL: s.SL && s.SL.slice(0, k), SR: s.SR && s.SR.slice(0, k), seed: s.seed };
    }
    // the shapes alive at time t, as { P, W, seed } lists (one call shared by the glow layer and the fill layer).
    // The bolt is drawn top to bottom in 0,03 s and goes out in one piece, bottom first (0,2 s); each branch shows
    // once the bolt has passed the point it hangs from and is taken back from its tip as the bolt pulls up past it.
    function boltShapes(S, t) {
      const out = [];
      strikes.forEach((s, i) => {
        const B = S.bolts[i], a = t - s[0], len = s[1] - s[0]; if (a < 0) return;
        let keep, mul;
        if (a <= len) { keep = Math.min(1, a / .03); mul = (Math.floor(t * 25) % 2 ? 1 : .86) * s[2] ** .5; }
        else { const u = (a - len) / OUT; if (u >= 1) return; keep = 1 - u * u * (3 - 2 * u); mul = (1 - .35 * u) * s[2] ** .5; }
        const N = B.P.length, k = Math.ceil(N * keep), m = cut(B, k, mul); if (!m) return;
        out.push(m);
        for (const b of B.parts) {
          const f = clamp((k - b.i0) / (N * .12), 0, 1); if (f <= 0) continue;
          const p = cut(b, Math.ceil(b.P.length * f), mul, 6); if (p) out.push(p);
        }
      });
      return out;
    }
    // small slivers: warning flickers before the strike and leftover crackles along the cracks after it
    function sliverShapes(S, t) {
      const out = [];
      if (t < hit) {
        const u = inv(0, hit, t), r = rng(Math.floor(t * 25) + 3), n = Math.floor(1 + 4 * u);
        for (let i = 0; i < n; i++) {
          const [x, y] = gp(r.r(0, TAU), r.r(10, 60)), yy = y - r.r(0, 40), an = r.r(0, TAU), L = r.r(8, 18);
          const pts = arr(5, k => [x + Math.cos(an) * L * k / 4 + Math.sin(k) * 2, yy + Math.sin(an) * L * k / 4]);
          const d = dense(pts, pts.map((_, k) => 3.2 * Math.sin(Math.PI * (k + .5) / 5) * (.6 + .4 * u)));
          out.push({ P: d.P, W: d.W, seed: i * 11 + Math.floor(t * 25) });
        }
        const lp = inv(hit - .08, hit, t);   // a thin leader along the main bolt in the last 0,08 s
        if (lp > 0) { const B = S.bolts[0], k = Math.max(2, Math.ceil(B.P.length * lp)); out.push({ P: B.P.slice(0, k), W: B.W.slice(0, k).map(w => w * .22), seed: B.seed }); }
      } else if (t > hit + .14 && t < dur - .2) {
        const u = inv(hit + .14, dur - .2, t), slot = Math.floor(t * 16), r = rng(slot * 13 + 5);
        if (r() < (1 - u) * .95) {
          const main = S.cracks.filter(cr => cr.d0 === 0);
          for (let i = 0, n = r.i(1, 3); i < n; i++) {
            const cr = main[r.i(0, main.length - 1)], j = r.i(0, cr.pts.length - 2), a = cr.pts[j], b = cr.pts[j + 1];
            const pts = arr(5, k => [lerp(a[0], b[0], k / 4) + r.r(-3, 3), lerp(a[1], b[1], k / 4) - 3 + r.r(-2, 2)]);
            const d = dense(pts, pts.map((_, k) => 3.4 * (1 - u * .5) * Math.sin(Math.PI * (k + .5) / 5)));
            out.push({ P: d.P, W: d.W, seed: slot + i });
          }
        }
      }
      return out;
    }

    ELEMENTS.push({
      id: 'lightning2', name: 'Sét 2', title: 'Sét đánh xuống (vẽ như sét của lửa)', dur, hit, pal, accent: '#7fd8ff',
      shape: 'Vẽ như "Sét tái tạo" (sét tách từ ảnh lửa) nhưng đổi hình: tia từ trời xuống chân mục tiêu, khúc cong lượn xen khúc gãy nhọn, to nhất ở trên trời rồi nhỏ dần xuống thành mũi nhọn ở chân; có đoạn dày dẹt, chỗ xoắn thì thắt lại; mép rách mềm có khía và gai. Nhánh rẽ (có nhánh chẻ đôi), móc cong nhỏ, một sợi mảnh tách ra rồi nhập lại, nhánh con gần đất và vài mảnh sét rời bên cạnh tia. Chỗ chạm đất không có chớp toé, chỉ có mảnh sét nhỏ văng ra và đất nứt. Lúc tắt, tia rút liền một mạch: phần dưới mất trước rồi đến phần trên, đầu cụt luôn nhọn. Đất nứt thành rãnh hình nêm như Đất 2 và Đất 3.',
      colour: 'Như sét của lửa, đổi cam thành xanh: phần lớn là lõi trắng xanh #f2fcff, viền mảnh xanh #5fc4ff, quầng là chính hình làm nhòe hai tầng (xanh nhạt #7fd8ff gần, xanh dương #2a6cff xa), cộng sáng. Rãnh nứt màu sét: lòng xanh đen, thành xanh thép, lòng sáng trắng xanh lúc đánh. Không làm tối nền.',
      timing: 'Báo trước 0,4 s: mảnh sét nhỏ nháy quanh chân, dày dần, tia dẫn đường mảnh trong 0,08 s cuối. Đánh: tia hiện từ trên xuống trong 0,03 s, sáng 0,1 s (nháy theo 25 hình mỗi giây), rồi rút từ dưới lên trong 0,2 s (chậm, nhanh, chậm), vừa rút vừa thon lại. Đánh lại một lần yếu hơn ở 0,74 s, sau khi tia đầu đã tắt. Mảnh sét văng ra từ chân; điện dư nháy dọc rãnh nứt rồi tắt.',
      shake: t => { const s = strikeAt(t); return s ? 7 * s[2] * (1 - (t - s[0]) / (s[1] - s[0] + .12)) : 2.5 * decay(t, hit + .1, .25); },
      build(seed) {
        const r = rng(seed + 911);
        const bolts = strikes.map((s, i) => makeBolt(rng(seed * 13 + i * 71), P.x + r.r(-35, 35) * (i ? -1 : 1), 55 + r.r(0, 35), 22 - 5 * i));
                const cracks = [];
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * TAU + r.r(-.3, .3), L = r.r(70, 120), nseg = r.i(3, 4), main = [gp(a, 5)];
          let aa = a, d = 5;
          for (let j = 0; j < nseg; j++) { aa += r.r(-.35, .35); d += L / nseg * r.r(.8, 1.2); main.push(gp(aa, d)); }
          cracks.push({ pts: main, w: r.r(7, 10), d0: 0 });
          if (r() < .7) {
            const j0 = r.i(1, nseg - 1), p0 = main[j0], ba = aa + r.s() * r.r(.5, .9), bl = r.r(25, 45);
            const m1 = [p0[0] + Math.cos(ba) * bl * .55, p0[1] + Math.sin(ba) * bl * .55 * K], b2 = ba + r.r(-.3, .3);
            cracks.push({ pts: [p0, m1, [m1[0] + Math.cos(b2) * bl * .5, m1[1] + Math.sin(b2) * bl * .5 * K]], w: r.r(3, 5) * (1 - j0 / (nseg + 1)), d0: j0 / nseg });
          }
        }
        return {
          bolts, cracks,
          bits: arr(22, i => { const an = -Math.PI / 2 + r.r(-1.4, 1.4), sp = r.r(180, 460); return { t0: i < 15 ? hit + .02 : hit + .36, x: P.x + r.r(-8, 8), y: P.y - 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * .8, life: r.r(.2, .4), s: r.r(2, 4), seed: r.r(0, 200) }; }),
        };
      },
      layers: [
        {
          id: 'crack', name: 'Nứt đất', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Rãnh nứt hình nêm như Đất 2 và Đất 3 (gãy góc thẳng, to ở tâm, nhọn ở đầu, có nhánh), mở trong 0,07 s lúc sét đánh. Màu sét: lòng xanh đen, thành xa xanh thép, môi sáng xanh nhạt; gần tâm lòng rãnh sáng trắng xanh, sáng lại khi đánh lại rồi tắt; rãnh mờ dần ở cuối.',
          draw(c, t, S) {
            const p = ease.outC(inv(hit, hit + .07, t)), a = 1 - inv(dur - .35, dur, t); if (p <= 0 || a <= 0) return;
            const hot = Math.min(1, strength(t) * 1.15);
            c.save(); c.globalAlpha = a;
            for (const cr of S.cracks) {
              const q = clamp((p - cr.d0) / (1 - cr.d0), 0, 1); if (q <= 0) continue;
              const { L: Lp, R: Rp } = crackPoly(cr.pts, cr.w, q, cr.d0); if (Lp.length < 2) continue;
              const mid = Lp.map((pt, i) => [(pt[0] + Rp[i][0]) / 2, (pt[1] + Rp[i][1]) / 2]);
              const sy = Lp.reduce((m, pt, i) => m + pt[1] - Rp[i][1], 0), far = sy < 0 ? Lp : Rp, near = far === Lp ? Rp : Lp;
              c.fillStyle = CB.dark; poly(c, Lp.concat(Rp.slice().reverse())); c.fill();
              c.fillStyle = CB.wall; poly(c, far.concat(far.map((pt, i) => [pt[0] + (mid[i][0] - pt[0]) * .55, pt[1] + (mid[i][1] - pt[1]) * .55]).reverse())); c.fill();
              if (hot > .01) {
                c.save(); poly(c, Lp.concat(Rp.slice().reverse())); c.clip();
                const g = c.createRadialGradient(P.x, P.y, 0, P.x, P.y, 75);
                g.addColorStop(0, rgba(CB.hot, hot)); g.addColorStop(.22, rgba(CB.glow, hot)); g.addColorStop(.6, rgba(CB.ember, hot * .45)); g.addColorStop(1, rgba(CB.ember, 0));
                c.fillStyle = g; c.fillRect(P.x - 200, P.y - 100, 400, 200); c.restore();
              }
              c.strokeStyle = rgba(CB.lip, .55); c.lineWidth = 1; polyline(c, near); c.stroke();
            }
            c.restore();
          },
        },
        {
          id: 'lglow', name: 'Quầng sét', role: 'Quầng sáng', blend: 'add', t: [0, dur - .2],
          desc: 'Như quầng của sét lửa: mọi hình sét (tia, mảnh báo trước, điện dư) làm nhòe hai tầng, xanh nhạt gần, xanh dương xa, sáng mạnh; viền nhạt dần liền, không có vòng nét.',
          draw(c, t, S) {
            glowShapes(c, sliverShapes(S, t), .8);
            glowShapes(c, boltShapes(S, t), 1);
          },
        },
        {
          id: 'bolt', name: 'Tia sét', role: 'Lõi', blend: 'normal', t: [hit, hit + .6],
          desc: 'Tia từ trời xuống chân mục tiêu: khúc cong lượn xen khúc gãy nhọn, to nhất ở trên trời rồi nhỏ dần thành mũi nhọn ở chân, đoạn dày dẹt xen đoạn mảnh, chỗ xoắn thắt lại, mép rách mềm có khía và gai; 3 đến 5 nhánh rẽ thõng xuống (có nhánh chẻ đôi), 2 đến 3 móc cong nhỏ, đôi khi một sợi mảnh tách ra rồi nhập lại, nhánh con gần đất và vài mảnh sét rời; viền xanh mảnh, lõi trắng xanh chiếm gần hết. Hiện từ trên xuống trong 0,03 s, sáng 0,1 s, rồi rút liền một mạch từ dưới lên trong 0,2 s: phần dưới mất trước, đầu cụt luôn nhọn; mỗi nhánh hiện khi tia đi qua chỗ nó mọc và rút từ ngọn khi tia rút qua. Đánh lại một lần, hình mới, yếu hơn.',
          draw(c, t, S) { fillShapes(c, boltShapes(S, t)); },
        },
        {
          id: 'slivers', name: 'Mảnh sét nhỏ', role: 'Báo trước', blend: 'normal', t: [0, dur - .2],
          desc: 'Trước khi đánh: mảnh sét nhỏ nháy quanh chân, dày dần, và tia dẫn đường mảnh trong 0,08 s cuối. Sau khi đánh: điện dư nháy dọc các rãnh nứt, thưa dần.',
          draw(c, t, S) { fillShapes(c, sliverShapes(S, t)); },
        },
        {
          id: 'bits', name: 'Mảnh văng', role: 'Tia lửa', blend: 'normal', t: [hit, hit + .7],
          desc: 'Mảnh sét nhỏ văng ra từ chân, phanh gấp, nhỏ dần rồi tắt; cùng kiểu viền xanh lõi trắng.',
          draw(c, t, S) {
            const list = [];
            for (const p of S.bits) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = ball(p, a, 3.5, 700), [vx, vy] = ballVel(p, a, 3.5, 700);
              const pts = [[x - vx * .025, y - vy * .025], [x, y]], d = dense(pts, [.2, p.s * (1 - u) * 2], 2);
              list.push({ P: d.P, W: d.W, seed: p.seed });
            }
            fillShapes(c, list);
          },
        },
      ],
    });
  }

  /* ============================ EARTH ============================ */
  {
    const hit = .6, dur = 2.4, TS = dur - .95, GR = 1150;
    const pal = ['#1a120b', '#3b2a1b', '#5e4430', '#86643f', '#b18c5c', '#dcc191', '#f4e6c2'];
    const gold = '#ffc94a';
    const LDUST = lut([[.1, '#a88b62', 0], [.22, '#9c7f58', .3], [.4, '#b39468', .5], [.6, '#c9ad80', .62], [.8, '#dcc6a0', .7]], .07);
    // rock surface: mottled fBm, horizontal strata (ridged noise stretched sideways) and fine grit.
    // Painted once, then laid over each face with low alpha: darkens and lightens the flat colour.
    const rockTex = () => texture('earth-rock', 128, 192, (x, y) => {
      const m = fbm(x * .04, y * .04, 4), st = Math.pow(ridge(x * .012, y * .07 + m * .6, 3), 6);
      const grit = n2(x * .45, y * .45);
      const v = m * .55 - st * .9 + grit * .25;
      return v < 0 ? [26, 18, 11, Math.min(255, -v * 330)] : [250, 232, 196, Math.min(255, v * 210)];
    });
    // chip a polygon: split each edge and push the new points in and out with noise (broken stone edges)
    function chip(pts, seed, amt) {
      const out = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 9));
        const nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
        for (let k = 0; k < n; k++) {
          const u = k / n, d = k ? amt * n2(seed + i * 3.7 + u * 2.3, seed * .7) : 0;
          out.push([a[0] + (b[0] - a[0]) * u + nx * d, a[1] + (b[1] - a[1]) * u + ny * d]);
        }
      }
      return out;
    }
    const pillarShape = (p, r) => {
      const w = p.w, h = p.h, j = () => r.r(-.1, .1) * w;
      return {
        bl: [-w + j(), 0], tl: [-w * .9 + j(), -h * .82], ta: [-w * .2 + j(), -h], tr: [w * .72 + j(), -h * .96], br0: [w * .95 + j(), -h * .86], fm: [w * .1 + j(), -h * .76], br: [w + j(), 0], sm: [w * .35 + j(), 0],
        seed: r.r(0, 90), tx: r.r(0, 60), ty: r.r(0, 80),
        cracks: arr(r.i(2, 3), () => { const x0 = r.r(-.7, .5) * w, y0 = -r.r(.2, .75) * h; return arr(4, k => [x0 + k * r.r(-.15, .35) * w, y0 + k * r.r(.05, .14) * h]); }),
      };
    };
    // dust as a density field: puffs that move (advected), summed, then eroded by scrolling fBm
    function dustField(c, live, x0, y0, x1, y1, t, k) {
      if (!live.length) return;
      const Gd = field(x0, y0, x1, y1, 3, (x, y) => {
        let d = 0;
        for (const L of live) { const dx = (x - L[0]) / L[2], dy = (y - L[1]) / (L[2] * L[4]), e = dx * dx + dy * dy; if (e < 4) d += L[3] * Math.exp(-e); }
        if (d < .02) return 0;
        const wx = fbm(x * .01, y * .01 + t * .2, 2) * 20;
        return d * k * (.45 + .8 * fbm((x + wx) * .02, (y + wx) * .025 + t * .3, 4));
      });
      paint(c, Gd, LDUST);
    }
    ELEMENTS.push({
      id: 'earth', name: 'Đất', title: 'Trụ đá trồi', dur, hit, pal, accent: '#c9a066',
      shape: 'Khối to, nặng, góc cạnh nhưng không phẳng lì: mép mỗi trụ bị mẻ theo nhiễu, mặt đá có vân lớp (strata), đốm sần và vết nứt; chân trụ đội đất lên thành gò đất vỡ. Đá văng cỡ lệch (nhiều mảnh nhỏ, ít mảnh to) và nảy một lần trên đất.',
      colour: 'Nâu đất độ bão hoà thấp, ba mặt sáng tối rõ, phủ thêm lớp vân đá; chân trụ tối hơn (khuất sáng, bám đất). Một màu nhấn: ánh vàng khoáng trong khe nứt. Bụi là trường nhiễu màu cát, chỗ đặc sáng hơn.',
      timing: 'Báo trước 0,6 s dài nhất bộ (đất rung, nứt lan có nhánh, sỏi nảy lệch nhịp, khe sáng vàng dần), trụ trồi lên 0,16 s từ giữa ra ngoài, rung mạnh, đá văng nảy rồi nằm lại, bụi lan sát đất phanh dần, trụ lún xuống và bụi lắng chậm.',
      shake: t => 1.6 * inv(.1, hit, t) * (t < hit ? 1 : 0) + 10 * decay(t, hit, .45) ** 1.5 + 2 * env(t, TS, TS + .5, .05, .2),
      build(seed) {
        const r = rng(seed);
        const pillars = [
          { dx: -44, dy: -12, h: 104, w: 23, tilt: -.1 }, { dx: 46, dy: -10, h: 96, w: 22, tilt: .12 },
          { dx: 0, dy: 0, h: 152, w: 31, tilt: .02 },
          { dx: -80, dy: 12, h: 66, w: 19, tilt: -.24 }, { dx: 82, dy: 14, h: 72, w: 19, tilt: .22 },
        ].map(p => Object.assign(p, { t0: hit + Math.abs(p.dx) / 900 + r.r(0, .02), shape: null }));
        pillars.forEach(p => { p.shape = pillarShape(p, rng(r.i(1, 1e6))); });
        pillars.sort((a, b) => a.dy - b.dy);
        // cracks: a main line per direction that wanders, plus short side branches
        const cracks = [];
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU + r.r(-.25, .25), L = r.r(85, 135), main = [];
          let aa = a;
          for (let j = 0; j <= 8; j++) { aa += j ? r.r(-.22, .22) : 0; main.push(gp(aa, L * j / 8)); }
          cracks.push({ pts: main, w: r.r(2.4, 3.6), d0: 0 });
          if (r.r(0, 1) < .8) { const j0 = r.i(3, 5), b = [main[j0]]; let ba = a + r.s() * r.r(.4, .7); for (let k = 1; k <= 3; k++) b.push(gp(ba += r.r(-.2, .2), L * j0 / 8 + k * r.r(9, 14))); cracks.push({ pts: b, w: r.r(1.4, 2.2), d0: j0 / 8 }); }
        }
        const rock = (o) => { const p = Object.assign({ seed: r.r(0, 50), rot: r.r(0, TAU), k: arr(r.i(5, 7), () => r.r(.55, 1.1)) }, o); return p; };
        const debris = arr(30, () => rock({ t0: hit + r.r(0, .05), x: P.x + r.r(-35, 35), y: P.y - r.r(10, 60), vx: r.r(-240, 240), vy: -r.r(250, 560), s: skew(r, 2.5, 12, 1.8), spin: r.r(-12, 12), floor: P.y + r.r(-8, 26) }));
        const crumble = arr(18, () => rock({ t0: TS + r.r(0, .3), x: P.x + r.r(-80, 80), y: P.y - r.r(20, 120), vx: r.r(-60, 60), vy: -r.r(20, 120), s: skew(r, 2.5, 9, 1.8), spin: r.r(-8, 8), floor: P.y + r.r(-6, 22) }));
        const gravel = arr(40, () => ({ t0: hit + r.r(0, .06), x: P.x + r.r(-30, 30), y: P.y - r.r(5, 40), vx: r.r(-300, 300), vy: -r.r(150, 520), s: skew(r, .8, 2.4, 1.5), floor: P.y + r.r(-10, 30) }));
        return {
          pillars, cracks, debris, crumble, gravel,
          pebbles: arr(13, () => ({ a: r.r(0, TAU), R: r.r(15, 75), ph: r.r(0, 9), s: skew(r, 2, 5.5, 1.4) })),
          dust: arr(22, () => ({ a: r.r(0, TAU), sp: r.r(110, 260), r0: skew(r, 12, 20, 1.3), life: r.r(.8, 1.3), t0: hit + r.r(0, .08) })),
          cloud: arr(12, i => ({ x: P.x + (i / 11 - .5) * 200 + r.r(-12, 12), t0: hit + r.r(.15, .7), life: r.r(1.1, 1.6), r0: skew(r, 22, 36, 1.2), vy: r.r(8, 22) })),
          glints: arr(10, () => ({ t0: hit + r.r(.05, .9), k: r.i(0, 4), f: r.r(.75, .98) })),
        };
      },
      layers: [
        {
          id: 'shadow', name: 'Bóng đè', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Bóng tối dưới cụm trụ, mép tơi theo nhiễu: vật nặng phải có bóng để ngồi lên mặt đất.',
          draw(c, t) { const a = .4 * ease.outC(inv(hit, hit + .15, t)) * (1 - inv(dur - .4, dur, t)); c.fillStyle = `rgba(20,12,6,${a.toFixed(3)})`; lumpy(c, P.x, P.y + 3, 112, 4.2, .14, 36, K); c.fill(); },
        },
        {
          id: 'cracks', name: 'Nứt đất', role: 'Báo trước', blend: 'normal', back: true, t: [.05, dur],
          desc: 'Vết nứt chính đi lệch hướng ngẫu nhiên, có nhánh phụ, nét to nhỏ theo nhiễu và một mép sáng (thành vết nứt hắt sáng); lan ra nhanh dần.',
          draw(c, t, S) {
            const p = ease.inQ(inv(.05, hit, t)), a = 1 - inv(dur - .4, dur, t);
            for (const cr of S.cracks) {
              const q = clamp((p - cr.d0) / (1 - cr.d0), 0, 1); if (q <= 0) continue;
              const n = Math.max(2, Math.ceil(cr.pts.length * q)), pts = cr.pts.slice(0, n);
              c.fillStyle = rgba(pal[5], .35 * a); ribbon(c, pts.map(([x, y]) => [x, y + 1.6]), u => cr.w * (1 - u * .6), cr.w, 0, .5, -1, 3);
              c.fillStyle = rgba(pal[0], .9 * a); ribbon(c, pts, u => cr.w * (1 - u * .7), cr.w, 0, .6, -1, 3);
            }
          },
        },
        {
          id: 'seam', name: 'Khe sáng vàng', role: 'Báo trước', blend: 'add', back: true, t: [.1, hit + .6],
          desc: 'Ánh vàng khoáng chạy trong khe nứt, chập chờn theo nhiễu, sáng nhất ngay trước khi trồi: màu nhấn duy nhất của đất.',
          draw(c, t, S) {
            const p = ease.inQ(inv(.05, hit, t)), a = (.25 + .75 * ease.inQ(inv(.1, hit, t))) * (1 - inv(hit, hit + .6, t));
            for (const cr of S.cracks) {
              const q = clamp((p - cr.d0) / (1 - cr.d0), 0, 1); if (q <= 0) continue;
              const pts = cr.pts.slice(0, Math.max(2, Math.ceil(cr.pts.length * q)));
              c.fillStyle = rgba(gold, a); ribbon(c, pts, u => cr.w * .45 * (1 - u * .5), cr.w + 3, t * 3, .8, -.5, 4);
            }
            glow(c, P.x, P.y, 50, a2 => rgba(gold, a2), .5 * a);
          },
        },
        {
          id: 'pebbles', name: 'Sỏi nảy', role: 'Báo trước', blend: 'normal', t: [.1, hit],
          desc: 'Sỏi cỡ lệch nảy lên xuống, mỗi viên một nhịp theo nhiễu, mạnh dần: rung lắc hiện ra bằng vật thể.',
          draw(c, t, S) {
            const u = inv(.1, hit, t);
            for (const p of S.pebbles) {
              const [x, y] = gp(p.a, p.R), hop = Math.max(0, n2(t * 14 + p.ph, p.ph)) * 10 * u;
              c.fillStyle = ramp(pal, .5, 1); c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = 1.1;
              lumpy(c, x, y - hop - p.s * .5, p.s, p.ph, .2, 9, .75); c.fill(); c.stroke();
            }
          },
        },
        {
          id: 'pillars', name: 'Trụ đá', role: 'Thân', blend: 'normal', t: [hit, dur - .2],
          desc: 'Thân chính: trụ đá ba mặt, mép mẻ theo nhiễu; mặt đá phủ vân lớp, đốm sần, vết nứt nhỏ; chân tối dần (khuất sáng, bám đất). Trồi lên nhanh có vượt nhẹ, đội đất ở chân thành gò vỡ, cuối cùng lún xuống.',
          draw(c, t, S) {
            const tex = rockTex();
            for (const p of S.pillars) {
              if (t < p.t0) continue;
              const bx = P.x + p.dx, by = P.y + p.dy;
              const up = ease.outBack(inv(p.t0, p.t0 + .16, t), 1.5), sink = ease.inQ(inv(TS, TS + .55, t));
              const off = p.h * (1 - up) + p.h * 1.05 * sink; if (off >= p.h) continue;
              const s = p.shape, sd = s.seed, cp = (pts, k) => chip(pts, sd + k, 2.6);
              const front = cp([s.bl, s.tl, s.fm, s.br0, s.br], 1), side = cp([s.fm, s.br0, s.br, s.sm], 2), top = cp([s.tl, s.ta, s.tr, s.br0, s.fm], 3), out = cp([s.bl, s.tl, s.ta, s.tr, s.br0, s.br], 4);
              c.save(); c.beginPath(); c.rect(-20, -20, W + 40, by + 3 + 20); c.clip();
              c.translate(bx, by + off); c.rotate(p.tilt);
              c.lineJoin = 'round';
              const face = (pts, v, ta) => {
                c.fillStyle = ramp(pal, v, 1); poly(c, pts); c.fill();
                c.save(); poly(c, pts); c.clip(); c.globalAlpha = ta; c.drawImage(tex, -p.w - s.tx, -p.h - 10 - s.ty, 128, 192 + 40);
                const g = c.createLinearGradient(0, 0, 0, -p.h * .55); g.addColorStop(0, rgba(pal[0], .55)); g.addColorStop(1, rgba(pal[0], 0));
                c.globalAlpha = 1; c.fillStyle = g; c.fillRect(-p.w * 2, -p.h, p.w * 4, p.h + 4); c.restore();
              };
              face(front, .5, .55); face(side, .28, .45); face(top, .82, .4);
              c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = 3; poly(c, out); c.stroke();
              c.lineWidth = 1.5; polyline(c, cp([s.tl, s.fm, s.br0], 5).slice(0, -1).concat([s.br0])); c.stroke();
              polyline(c, [s.fm, [(s.fm[0] + s.sm[0]) / 2 + 2, (s.fm[1] + s.sm[1]) / 2], s.sm]); c.stroke();
              c.lineWidth = 1.2;
              for (const k of s.cracks) { polyline(c, k); c.stroke(); }
              c.strokeStyle = rgba(pal[5], .5); c.lineWidth = 1;
              for (const k of s.cracks) { polyline(c, k.map(([x, y]) => [x + 1.2, y + 1])); c.stroke(); }
              c.restore();
              // heaved soil: a broken mound of dirt around the foot, lit on top
              const m = (1 - sink) * ease.outQ(inv(p.t0, p.t0 + .12, t));
              if (m > .02) {
                c.fillStyle = ramp(pal, .18, .9); lumpy(c, bx, by + 3, p.w * 1.5 * m, sd, .2, 24, .26); c.fill();
                for (let k = 0; k < 7; k++) {
                  const a = k / 7 * TAU + sd, sn = Math.sin(a); if (sn < -.35) continue;
                  const h = .5 + .5 * n2(sd + k * 1.7, 2), rr = p.w * (.24 + .2 * h) * m;
                  const x = bx + Math.cos(a) * p.w * 1.08, y = by + 2 + sn * p.w * .28;
                  c.fillStyle = ramp(pal, .3, 1); lumpy(c, x, y, rr, sd + k, .3, 10, .7); c.fill();
                  c.fillStyle = ramp(pal, .56 + .1 * h, 1); lumpy(c, x - rr * .15, y - rr * .25, rr * .7, sd + k + .5, .3, 9, .45); c.fill();
                  c.strokeStyle = ramp(pal, 0, .8); c.lineWidth = 1; lumpy(c, x, y, rr, sd + k, .3, 10, .7); c.stroke();
                }
              }
            }
          },
        },
        {
          id: 'flash', name: 'Chớp đục', role: 'Chớp', blend: 'add', t: [hit, hit + .1],
          desc: 'Chớp ấm, đục và nhỏ: đất không phát sáng, cú va chạm dựa vào rung và bụi, không dựa vào ánh sáng.',
          draw(c, t) { const u = inv(hit, hit + .1, t); glow(c, P.x, P.y - 20, 90, col(pal, .95), .3 * (1 - u)); },
        },
        {
          id: 'wave', name: 'Sóng đất', role: 'Méo', blend: 'distort', t: [hit, hit + .55],
          desc: 'Mặt đất gợn lên theo vòng lan ra, độ cao sóng thay đổi theo nhiễu dọc mặt đất.',
          draw(c, t) {
            const u = inv(hit, hit + .55, t), R = 20 + 220 * ease.outC(u);
            V.distortCols(c, P.x - 260, P.x + 260, P.y - 70, P.y + 80, x => -7 * (1 - u) * (1 + .4 * n2(x * .03, 1)) * Math.exp(-((Math.abs(x - P.x) - R) ** 2) / 300));
          },
        },
        {
          id: 'dust', name: 'Bụi tung', role: 'Phụ', blend: 'normal', back: true, t: [hit, hit + 1.4],
          desc: 'Bụi là trường mật độ: các cụm bụi lan ngang sát đất, phanh nhanh (lực cản), dẹt theo chiều ngang, bị nhiễu ăn mòn mép; chỗ đặc sáng hơn.',
          draw(c, t, S) {
            const live = [];
            for (const p of S.dust) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, d = p.sp * (1 - Math.exp(-2.8 * a)) / 2.8, [x, y] = gp(p.a, 25 + d);
              live.push([x, y - 10 - 18 * u, p.r0 * (1 + 1.6 * ease.outQ(u)), (1 - u) ** 1.3 * Math.min(a / .05, 1), .6]);
            }
            dustField(c, live, P.x - 300, P.y - 110, P.x + 300, P.y + 70, t, 1.2);
          },
        },
        {
          id: 'debris', name: 'Đá văng', role: 'Hạt', blend: 'normal', t: [hit, TS + 1],
          desc: 'Đá văng cỡ lệch (nhiều mảnh nhỏ, ít mảnh to), mép mẻ, xoay, rơi nặng, nảy một lần rồi trượt và nằm lại; thêm sạn nhỏ li ti bay xa hơn.',
          draw(c, t, S) {
            const draw = list => {
              for (const p of list) {
                const a0 = age(t, p); if (a0 < 0) continue;
                const fade = 1 - inv(.9, 1.3, a0); if (fade <= 0) continue;
                const q = advect(p, a0, { g: GR, floor: p.floor, bounce: .22 }), ground = q.y >= p.floor - .5;
                const rot = p.rot + p.spin * Math.min(a0, .5 + (ground ? 0 : a0));
                c.save(); c.translate(q.x, q.y - p.s * .4); c.rotate(rot); c.globalAlpha = fade;
                const pts = chip(p.k.map((k, i) => [Math.cos(i / p.k.length * TAU) * p.s * k, Math.sin(i / p.k.length * TAU) * p.s * k]), p.seed, p.s * .12);
                c.fillStyle = ramp(pal, .5, 1); poly(c, pts); c.fill();
                c.fillStyle = ramp(pal, .8, 1); poly(c, [pts[0], pts[1], pts[2], [0, 0]]); c.fill();
                c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = p.s > 5 ? 1.5 : 1; poly(c, pts); c.stroke();
                c.restore();
              }
            };
            draw(S.debris); draw(S.crumble);
            c.fillStyle = ramp(pal, .3, 1);
            for (const p of S.gravel) {
              const a0 = age(t, p); if (a0 < 0) continue;
              const fade = 1 - inv(.6, 1, a0); if (fade <= 0) continue;
              const q = advect(p, a0, { g: GR, drag: .4, floor: p.floor, bounce: .15 });
              c.globalAlpha = fade; c.beginPath(); c.arc(q.x, q.y, p.s, 0, TAU); c.fill();
            }
            c.globalAlpha = 1;
          },
        },
        {
          id: 'glints', name: 'Ánh khoáng', role: 'Tia lửa', blend: 'add', t: [hit, hit + 1.1],
          desc: 'Vài đốm vàng loé trên đỉnh trụ: giữ màu nhấn vàng sau khi khe nứt tắt.',
          draw(c, t, S) {
            for (const q of S.glints) {
              const u = inv(q.t0, q.t0 + .25, t); if (u <= 0 || u >= 1) continue;
              const p = S.pillars[q.k], x = P.x + p.dx + Math.sin(p.tilt) * p.h * q.f, y = P.y + p.dy - Math.cos(p.tilt) * p.h * q.f;
              const s = Math.sin(Math.PI * u) * 10; c.fillStyle = rgba('#fff1c2', 1); star(c, x, y, s); glow(c, x, y, s * 1.4, a => rgba(gold, a), .6);
            }
          },
        },
        {
          id: 'cloud', name: 'Bụi lắng', role: 'Tan biến', blend: 'normal', t: [hit + .15, dur],
          desc: 'Đám bụi lớn (trường mật độ) bốc chậm, nở ra, mép bị nhiễu cuộn ăn mòn rồi tan: kết thúc kéo dài, nặng nề.',
          draw(c, t, S) {
            const live = [];
            for (const p of S.cloud) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life;
              live.push([p.x, P.y - 30 - p.vy * a, p.r0 * (1 + .9 * ease.outQ(u)), Math.sin(Math.PI * u), .75]);
            }
            dustField(c, live, P.x - 260, P.y - 140, P.x + 260, P.y + 20, t, .75);
          },
        },
      ],
    });
    /* ---- Earth 2 (reviews of 2026-12-18): solid rocks that keep their shape and rise steadily out of the
       ground (no overshoot, no change of shape), a cluster like a small mountain, each rock a different kind.
       Second review: the rocks follow a flat vector rock sheet: no dark outline; a light top face, a mid front
       face, a dark side face, each a hard stepped gradient; rounded corners; thin light veins and chipped
       light edges on the lit faces, dark grooves on the shadow face. Cracks follow a reference of tapered
       angular grooves with a lit wall, a dark wall and an orange glow deep inside near the centre.
       The first Earth card is gone; its gold seam, shadow, flash, glints and settling cloud are dropped ---- */
    {
      const E0 = ELEMENTS.find(e => e.id === 'earth');
      const RISE = .5;
      const RC = {   // rock colours, light from the upper left
        top0: '#eec894', top1: '#dba970', fr0: '#c58a52', fr1: '#ab7243', fr2: '#8f5a33', sd0: '#74472a', sd1: '#5e3920', sd2: '#452814',
        vein: '#f7e2bb', groove: '#4a2c18', foot: '#2e1b0e',
      };
      // rock kinds in unit coords (x across -1..1 times w, y up 0..-1 times h): the outline, the top face and
      // the side (shadow) face; the front face is what is left. Picked from the reference sheet: the tall
      // column with a flat top, the pointed rock, the broad flat block with a step, the round boulder
      const KIND = {
        column: { out: [[-.88, 0], [-.98, -.72], [-.84, -.96], [-.2, -1], [.56, -.96], [.86, -.8], [.95, 0]],
          top: [[-.98, -.72], [-.84, -.96], [-.2, -1], [.56, -.96], [.86, -.8], [.3, -.72], [-.45, -.7]],
          side: [[.3, -.72], [.86, -.8], [.95, 0], [.38, 0]] },
        spire: { out: [[-1, 0], [-.86, -.42], [-.4, -.9], [-.08, -1], [.3, -.86], [.82, -.36], [1, 0]],
          top: [[-.4, -.9], [-.08, -1], [.3, -.86], [.04, -.76], [-.22, -.8]],
          side: [[.04, -.76], [.3, -.86], [.82, -.36], [1, 0], [.05, 0], [.14, -.4]] },
        block: { out: [[-1, 0], [-1.02, -.66], [-.86, -.94], [.18, -1], [.62, -.97], [.97, -.8], [1, 0]],
          top: [[-1.02, -.66], [-.86, -.94], [.18, -1], [.62, -.97], [.97, -.8], [.7, -.6], [-.1, -.6], [-.2, -.66], [-.75, -.62]],
          side: [[.7, -.6], [.97, -.8], [1, 0], [.72, 0]] },
        boulder: { out: [[-1, 0], [-1.02, -.44], [-.76, -.84], [-.22, -1], [.44, -.95], [.88, -.62], [1, 0]],
          top: [[-1.02, -.44], [-.76, -.84], [-.22, -1], [.44, -.95], [.5, -.72], [-.18, -.62], [-.78, -.42]],
          side: [[.5, -.72], [.44, -.95], [.88, -.62], [1, 0], [.48, 0], [.56, -.4]] },
      };
      // a closed path through the points with rounded corners (quadratic through each corner)
      function round(c, pts, k = .35) {
        const n = pts.length, mid = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const a = pts[(i + n - 1) % n], b = pts[i], d = pts[(i + 1) % n], p0 = mid(b, a, k / 2), p1 = mid(b, d, k / 2);
          if (i) c.lineTo(p0[0], p0[1]); else c.moveTo(p0[0], p0[1]);
          c.quadraticCurveTo(b[0], b[1], p1[0], p1[1]);
        }
        c.closePath();
      }
      // a tapered stroke (pointed at both ends, widest at u0) filled as one polygon
      function taper(c, pts, w, u0 = .4) {
        const L = [], R = [], n = pts.length;
        for (let i = 0; i < n; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
          const u = i / (n - 1), ww = w * (u < u0 ? u / u0 : (1 - u) / (1 - u0)) ** .7 / 2;
          L.push([pts[i][0] - ty / l * ww, pts[i][1] + tx / l * ww]); R.push([pts[i][0] + ty / l * ww, pts[i][1] - tx / l * ww]);
        }
        poly(c, L.concat(R.reverse()));
      }
      function rockShape(r, w, h, kind, flip) {
        const K0 = KIND[kind], j = (x, y) => [(x + r.r(-.04, .04)) * w * (flip ? -1 : 1), (y + (y ? r.r(-.03, .03) : 0)) * h];
        const out = K0.out.map(([x, y]) => j(x, y)), top = K0.top.map(([x, y]) => j(x, y)), side = K0.side.map(([x, y]) => j(x, y));
        if (flip) {   // a mirrored rock keeps the light from the upper left: its shadow face moves back to the right
          side.length = 0;
          const tb = Math.max(...top.map(p => p[1]));
          side.push([w * .45, tb], [w * .95, -h * .55], [w * 1.02, 0], [w * .5, 0]);
        }
        // light veins down the front from the top edge, dark grooves on the side face, light chips on the rim
        const tb = Math.max(...top.map(p => p[1]));
        const veins = arr(r.i(2, 3), () => { let x = r.r(-.75, .2) * w, y = tb - 2; return arr(5, k => { const p = [x, y]; x += r.r(-.12, .12) * w; y += r.r(.08, .16) * h; return p; }); });
        const sx = Math.min(...side.map(p => p[0])), sX = Math.max(...side.map(p => p[0]));
        const grooves = arr(r.i(1, 2), () => { let x = sx + r.r(.3, .7) * (sX - sx), y = tb + 4; return arr(4, k => { const p = [x, y]; x += r.r(-.05, .08) * w; y += r.r(.12, .2) * h; return p; }); });
        const chips = arr(r.i(2, 3), () => { const u = r.r(.1, .8), i = Math.floor(u * (top.length - 1)), a = top[i], b = top[i + 1], v = r.r(.2, .8);
          const x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v; return [[x - r.r(4, 9), y + r.r(1, 3)], [x, y + r.r(2, 4)], [x + r.r(4, 9), y + r.r(0, 2)]]; });
        return { out, top, side, veins, grooves, chips, tb };
      }
      function vgrad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); for (const [u, col] of stops) g.addColorStop(u, col); return g; }
      function drawRock(c, sl, t) {
        const u = inv(sl.t0, sl.t0 + (sl.rise || RISE * sl.slow), t); if (u <= 0) return;
        const ts = sl.ts ?? TS, rise = ease.outC(u), sink = ease.inQ(inv(ts, ts + (sl.sinkT || .55), t));
        const off = sl.h * (1 - rise) + sl.h * 1.05 * sink; if (off >= sl.h) return;
        const bx = P.x + sl.dx, by = P.y + sl.dy, h = sl.h, R = sl.sh, rr = Math.min(sl.w, h) * .28;
        c.save(); c.beginPath(); c.rect(-20, -20, W + 40, by + 3 + 20); c.clip();
        // a leaning rock (Earth 3) slides out along its own axis; the others rise straight up
        const ox = sl.axis ? -Math.sin(sl.tilt) * off : 0, oy = sl.axis ? Math.cos(sl.tilt) * off : off;
        c.translate(bx + ox + Math.sin(t * 70 + sl.seed) * 1.2 * (1 - rise), by + oy); c.rotate(sl.tilt);
        // silhouette as the front face: a hard stepped gradient, no outline
        c.fillStyle = vgrad(c, R.tb, 0, [[0, RC.fr0], [.42, RC.fr1], [.43, RC.fr2], [1, RC.fr2]]);
        round(c, R.out, .5); c.fill();
        c.save(); round(c, R.out, .5); c.clip();
        c.fillStyle = vgrad(c, -h * .7, 0, [[0, RC.sd0], [.5, RC.sd1], [.51, RC.sd2], [1, RC.sd2]]); round(c, R.side, .4); c.fill();
        c.fillStyle = vgrad(c, -h, R.tb, [[0, RC.top0], [.6, RC.top0], [.61, RC.top1], [1, RC.top1]]); round(c, R.top, .45); c.fill();
        // light veins and chipped light rim on the lit faces; dark grooves on the shadow face
        c.fillStyle = rgba(RC.vein, .5); for (const v of R.veins) { taper(c, v, Math.max(2, sl.w * .07), .25); c.fill(); }
        c.fillStyle = rgba(RC.vein, .9); for (const k of R.chips) { taper(c, k, 3, .5); c.fill(); }
        c.fillStyle = rgba(RC.groove, .55); for (const v of R.grooves) { taper(c, v, Math.max(2, sl.w * .08), .3); c.fill(); }
        // the bottom darkens into the ground (contact), soft
        const g = c.createLinearGradient(0, 0, 0, -h * .3); g.addColorStop(0, rgba(RC.foot, .6)); g.addColorStop(1, rgba(RC.foot, 0));
        c.fillStyle = g; c.fillRect(-sl.w * 2, -h * .3, sl.w * 4, h * .3 + 4);
        c.restore(); c.restore();
        // heaved soil at the foot while it comes up: two flat tones, no outline
        const m = (1 - sink) * Math.min(1, u * 3) * (sl.mound ?? 1);
        if (m > .02) { c.fillStyle = RC.sd1; lumpy(c, bx, by + 3, sl.w * 1.02 * m, sl.seed, .3, 24, .2); c.fill(); c.fillStyle = RC.fr2; lumpy(c, bx - 3, by + 1, sl.w * .84 * m, sl.seed + 2, .25, 20, .18); c.fill(); }
      }
      // a small rock (debris, pebble) in the same style: base, a lit facet, a dark facet, a light chip, no outline
      function smallRock(c, pts, s) {
        const n = pts.length, h = Math.floor(n / 2);
        c.fillStyle = RC.fr1; round(c, pts, .5); c.fill();
        c.save(); round(c, pts, .5); c.clip();
        c.fillStyle = RC.sd1; poly(c, [[0, 0]].concat(pts.slice(1, h + 1))); c.fill();
        c.fillStyle = RC.top0; poly(c, [[0, 0]].concat(pts.slice(h + 1), [pts[0]])); c.fill();
        c.restore();
      }
      // cracks: tapered angular grooves (wide at the centre, pointed at the ends), branching; a lit far wall,
      // a dark near wall, a thin light lip on the near edge and an orange glow deep inside near the centre
      const CR = { dark: '#24140a', wall: '#6b4227', lip: '#d8b07f', hot: '#ffe08a', glow: '#ff9a2e', ember: '#c2481a' };
      ELEMENTS.splice(ELEMENTS.indexOf(E0), 1);
      ELEMENTS.push(Object.assign({}, E0, {
        id: 'earth2', name: 'Đất 2', title: 'Núi đá trồi (bản 2)',
        shape: 'Chín khối đá theo bộ đá vector mẫu, bốn dáng: trụ (cao, đỉnh bằng), đá nhọn, khối dẹt rộng có bậc và đá tròn, góc bo tròn, xếp thành một cụm như ngọn núi nhỏ: trụ cao nhất ở giữa và ở sau, đá nhọn hai bên, khối và đá tròn thấp ở trước. Mỗi khối là một hình cố định từ đầu tới cuối, chỉ trồi thẳng lên, chậm dần, không vượt, không đổi dáng; cuối cùng lún xuống, cũng giữ nguyên hình. Đất nứt thành các rãnh hình nêm gãy góc, to ở giữa và nhọn ở đầu, có nhánh.',
        colour: 'Không có viền đen. Mỗi khối ba mặt, mỗi mặt một dải chuyển màu cứng có một bậc gắt: mặt đỉnh sáng nhất (#f1d3a0 xuống #e2b984), mặt trước nâu vàng (#d29e66, #bd8752, #a06d42), mặt bên tối (#8a5a37 xuống #55331d). Vân sáng mảnh và mẻ sáng ở mép mặt đỉnh, rãnh tối trên mặt bên; chân khối tối dần vào đất. Vết nứt: thành xa sáng nâu, thành gần tối, môi sáng mảnh ở mép gần, trong lòng rãnh gần tâm phát sáng cam (#ffe08a, #ff9a2e).',
        timing: 'Báo trước 0,6 s: đất rung, sỏi nảy, vết nứt lan ra từ tâm, lòng rãnh sáng cam dần. Khối giữa trồi trước, các khối ngoài trễ dần, mỗi khối trồi trong 0,4 đến 0,6 s, chậm dần đều; ánh cam tắt trong 0,6 s sau khi trồi; giữ, rồi lún xuống.',
        build(seed) {
          const S = E0.build(seed), r = rng(seed + 77);
          const spec = [
            { dx: 0, dy: -14, h: 170, w: 34, kind: 'column' }, { dx: -46, dy: -6, h: 122, w: 32, kind: 'spire' },
            { dx: 48, dy: -8, h: 112, w: 31, kind: 'spire', flip: 1 }, { dx: -90, dy: 4, h: 66, w: 34, kind: 'block' },
            { dx: 92, dy: 6, h: 92, w: 24, kind: 'column' }, { dx: -18, dy: 10, h: 54, w: 36, kind: 'block' },
            { dx: 30, dy: 12, h: 52, w: 30, kind: 'boulder' }, { dx: -130, dy: 14, h: 40, w: 28, kind: 'boulder' },
            { dx: 132, dy: 16, h: 44, w: 24, kind: 'boulder' },
          ];
          const rocks = spec.map(p => Object.assign(p, {
            tilt: p.dx * .0012 + r.r(-.04, .04), t0: hit + Math.abs(p.dx) / 700 + r.r(0, .03), slow: r.r(.8, 1.2), seed: r.r(0, 90),
            sh: rockShape(rng(r.i(1, 1e6)), p.w, p.h, p.kind, p.flip),
          }));
          rocks.sort((a, b) => a.dy - b.dy);
          // cracks: 8 main grooves of 3 to 4 straight segments with sharp bends, plus side branches
          const cracks = [];
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * TAU + r.r(-.3, .3), L = r.r(95, 150), nseg = r.i(3, 4), main = [gp(a, 6)];
            let aa = a, d = 6;
            for (let j = 0; j < nseg; j++) { aa += r.r(-.35, .35); d += L / nseg * r.r(.8, 1.2); main.push(gp(aa, d)); }
            cracks.push({ pts: main, w: r.r(9, 13), d0: 0 });
            for (let b = 0; b < r.i(1, 2); b++) {
              const j0 = r.i(1, nseg - 1), p0 = main[j0], ba = aa + r.s() * r.r(.5, .9), bl = r.r(30, 55);
              const dir = [Math.cos(ba), Math.sin(ba) * K], m1 = [p0[0] + dir[0] * bl * .55, p0[1] + dir[1] * bl * .55];
              const b2 = ba + r.r(-.3, .3), end = [m1[0] + Math.cos(b2) * bl * .5, m1[1] + Math.sin(b2) * bl * .5 * K];
              cracks.push({ pts: [p0, m1, end], w: r.r(4, 6) * (1 - j0 / (nseg + 1)), d0: j0 / nseg });
            }
          }
          S.slabs = rocks; S.pillars = spec.slice(0, 5); S.cracks = cracks;
          return S;
        },
        layers: E0.layers.filter(L => !['seam', 'shadow', 'flash', 'glints', 'cloud'].includes(L.id)).map(L => {
          if (L.id === 'pillars') return Object.assign({}, L, {
            name: 'Khối đá', t: [hit, dur - .2],
            desc: 'Thân chính: chín khối đá hình cố định, bốn dáng (trụ, nhọn, khối dẹt, tròn), góc bo tròn, không viền đen; trồi thẳng lên khỏi mặt đất (cắt ở mặt đất), chậm dần trong 0,4 đến 0,6 s, không vượt, không đổi dáng; rung nhẹ lúc mới trồi. Mỗi khối: mặt đỉnh sáng, mặt trước nâu vàng, mặt bên tối, mỗi mặt chuyển màu cứng có một bậc; vân sáng và mẻ sáng ở mép đỉnh, rãnh tối trên mặt bên, chân tối dần; chân khối đội đất lên thành gò hai tông.',
            draw(c, t, S) { for (const sl of S.slabs) drawRock(c, sl, t); },
          });
          if (L.id === 'cracks') return Object.assign({}, L, {
            desc: 'Rãnh nứt hình nêm: to ở tâm, nhọn ở đầu, gãy góc thẳng, có nhánh; lan ra từ tâm nhanh dần. Lòng rãnh tối, thành xa sáng nâu (như mặt hắt sáng), môi sáng mảnh ở mép gần; gần tâm lòng rãnh phát sáng cam vàng rồi nhạt dần ra ngoài, tắt trong 0,6 s sau khi đá trồi.',
            draw(c, t, S) {
              const p = ease.inQ(inv(.05, hit, t)), a = 1 - inv(dur - .4, dur, t);
              const hot = (.35 + .65 * ease.inQ(inv(.1, hit, t))) * (1 - inv(hit, hit + .6, t));
              c.save(); c.globalAlpha = a;
              for (const cr of S.cracks) {
                const q = clamp((p - cr.d0) / (1 - cr.d0), 0, 1); if (q <= 0) continue;
                const { L: Lp, R: Rp } = crackPoly(cr.pts, cr.w, q, cr.d0); if (Lp.length < 2) continue;
                const mid = Lp.map((pt, i) => [(pt[0] + Rp[i][0]) / 2, (pt[1] + Rp[i][1]) / 2]);
                const sy = Lp.reduce((m, pt, i) => m + pt[1] - Rp[i][1], 0), far = sy < 0 ? Lp : Rp, near = far === Lp ? Rp : Lp;
                c.fillStyle = CR.dark; poly(c, Lp.concat(Rp.slice().reverse())); c.fill();
                c.fillStyle = CR.wall; poly(c, far.concat(far.map((pt, i) => [pt[0] + (mid[i][0] - pt[0]) * .55, pt[1] + (mid[i][1] - pt[1]) * .55]).reverse())); c.fill();
                if (hot > .01) {
                  c.save(); poly(c, Lp.concat(Rp.slice().reverse())); c.clip();
                  const g = c.createRadialGradient(P.x, P.y, 0, P.x, P.y, 60);
                  g.addColorStop(0, rgba(CR.hot, hot)); g.addColorStop(.2, rgba(CR.glow, hot)); g.addColorStop(.55, rgba(CR.ember, hot * .45)); g.addColorStop(1, rgba(CR.ember, 0));
                  c.fillStyle = g; c.fillRect(P.x - 200, P.y - 100, 400, 200); c.restore();
                }
                c.strokeStyle = rgba(CR.lip, .55); c.lineWidth = 1; polyline(c, near); c.stroke();
              }
              if (hot > .01) glow(c, P.x, P.y, 34, a2 => rgba(CR.glow, a2), .35 * hot);
              c.restore();
            },
          });
          if (L.id === 'pebbles') return Object.assign({}, L, {
            draw(c, t, S) {
              const u = inv(.1, hit, t);
              for (const q of S.pebbles) {
                const [x, y] = gp(q.a, q.R), hop = Math.max(0, n2(t * 14 + q.ph, q.ph)) * 10 * u, s = q.s;
                c.save(); c.translate(x, y - hop - s * .5); smallRock(c, arr(6, i => [Math.cos(i / 6 * TAU + q.ph) * s, Math.sin(i / 6 * TAU + q.ph) * s * .8]), s); c.restore();
              }
            },
          });
          if (L.id === 'debris') return Object.assign({}, L, {
            desc: 'Đá văng cỡ lệch (nhiều mảnh nhỏ, ít mảnh to), cùng kiểu với khối đá: góc bo, ba tông (nền nâu, mặt sáng, mặt tối), không viền đen; xoay, rơi nặng, nảy một lần rồi nằm lại; thêm sạn nhỏ.',
            draw(c, t, S) {
              for (const list of [S.debris, S.crumble]) for (const q0 of list) {
                const a0 = age(t, q0); if (a0 < 0) continue;
                const fade = 1 - inv(.9, 1.3, a0); if (fade <= 0) continue;
                const q = advect(q0, a0, { g: GR, floor: q0.floor, bounce: .22 }), ground = q.y >= q0.floor - .5;
                c.save(); c.translate(q.x, q.y - q0.s * .4); c.rotate(q0.rot + q0.spin * Math.min(a0, .5 + (ground ? 0 : a0))); c.globalAlpha = fade;
                smallRock(c, q0.k.map((k, i) => [Math.cos(i / q0.k.length * TAU) * q0.s * k, Math.sin(i / q0.k.length * TAU) * q0.s * k]), q0.s);
                c.restore();
              }
              c.fillStyle = RC.sd1;
              for (const q0 of S.gravel) {
                const a0 = age(t, q0); if (a0 < 0) continue;
                const fade = 1 - inv(.6, 1, a0); if (fade <= 0) continue;
                const q = advect(q0, a0, { g: GR, drag: .4, floor: q0.floor, bounce: .15 });
                c.globalAlpha = fade; c.beginPath(); c.arc(q.x, q.y, q0.s, 0, TAU); c.fill();
              }
              c.globalAlpha = 1;
            },
          });
          return L;
        }),
      }));
      /* ---- Earth 3 (review of 2026-12-18): an aftershock line. The caster slams the ground at the left;
         a crack runs to the right and rocks burst out one after another along it, small at the start and
         bigger toward the end, leaning forward the way the wave travels (motion taken from a reference of
         shards erupting in a row; the rocks themselves are the Earth 2 rocks). Each rock slides out of the
         ground along its own axis and keeps its shape; a small glowing crack, a dust puff and a few stones
         at its foot. They sink back in the same order ---- */
      {
        KIND.shard = { out: [[-1, 0], [-.96, -.5], [-.58, -.88], [-.12, -1], [.36, -.92], [.9, -.46], [1, 0]],
          top: [[-.58, -.88], [-.12, -1], [.36, -.92], [.12, -.8], [-.3, -.82]],
          side: [[.12, -.8], [.36, -.92], [.9, -.46], [1, 0], [.22, 0], [.28, -.44]] };
        const H3 = .32, D3 = 2.3, N3 = 11, A3 = [36, P.y - 16], B3 = [P.x + 120, P.y + 10];
        const at = u => [A3[0] + (B3[0] - A3[0]) * u, A3[1] + (B3[1] - A3[1]) * u];
        const card = {
          id: 'earth3', name: 'Đất 3', title: 'Dư chấn đá trồi theo đường', dur: D3, hit: H3, pal, accent: '#c9a066',
          shape: 'Nhân vật đập xuống đất ở bên trái; một đường nứt chạy sang phải và mười một cụm đá lần lượt trồi lên dọc đường, nhỏ ở đầu và to dần về cuối (cụm cuối cao khoảng 175 px, ngay sau mục tiêu; khoảng cách giữa các cụm cũng dãn dần theo cỡ). Đá nghiêng về phía trước theo hướng dư chấn đi, chọn dáng hợp với chuyển động: đá tròn nhỏ ở đầu, rồi đá nhọn và đá mảnh dài; vài cụm có thêm một viên nhỏ cạnh bên. Mỗi viên giữ nguyên hình, trượt ra khỏi đất theo trục của nó.',
          colour: 'Như Đất 2: không viền đen, ba mặt tô chuyển màu cứng có bậc (đỉnh #eec894, trước #c58a52 đến #8f5a33, bên #74472a đến #452814), vân sáng, rãnh tối. Vết nứt dưới chân mỗi viên: rãnh hình nêm tối, thành xa nâu, lòng rãnh sáng cam vàng lúc trồi rồi tắt. Bụi màu cát.',
          timing: 'Đập xuống ở 0,32 s; viên đầu trồi ngay sau, các viên sau cách nhau 0,055 s (đường dư chấn đi hết trong khoảng 0,6 s); viên nhỏ trồi trong 0,12 s, viên to trong 0,24 s, chậm dần, không vượt. Ánh cam ở chân tắt trong 0,5 s. Giữ, rồi lún xuống theo cùng thứ tự từ 1,55 s.',
          shake: t => { let m = 3 * decay(t, H3, .15) ** 2; for (let k = 0; k < N3; k++) { const u = k / (N3 - 1); m = Math.max(m, (1 + 5 * u * u) * decay(t, H3 + .04 + k * .055, .14) ** 2); } return m; },
          build(seed) {
            const r = rng(seed + 303), rocks = [], cracks = [], puffs = [], stones = [];
            // spacing grows with the rock size, so the big ones at the end do not merge into one mass
            const step = arr(N3, k => .35 + (k / (N3 - 1)) ** 1.3), cum = step.map((_, k) => step.slice(0, k).reduce((a, b) => a + b, 0)), tot = cum[N3 - 1];
            for (let k = 0; k < N3; k++) {
              const u = k / (N3 - 1), [x, y] = at(cum[k] / tot + r.r(-.008, .008)), h = 20 + 155 * u ** 1.5, w = 7 + h * .19;
              const kind = k < 2 ? 'boulder' : k % 2 ? 'shard' : 'spire', t0 = H3 + .04 + k * .055;
              const base = { dx: x - P.x, dy: y - P.y + r.r(-3, 3), h, w, kind, tilt: .36 + .1 * u + r.r(-.05, .05), t0, rise: .12 + .12 * u,
                ts: 1.55 + k * .03, sinkT: .4, axis: 1, mound: .55, seed: r.r(0, 90), slow: 1 };
              base.sh = rockShape(rng(r.i(1, 1e6)), base.w, base.h, kind, 0); rocks.push(base);
              if (k > 1 && r.r(0, 1) < .55) {   // a smaller companion at the side, leaning a little more
                const c2 = Object.assign({}, base, { dx: base.dx - w * r.r(.6, 1), dy: base.dy + r.r(4, 9), h: h * r.r(.45, .6), w: w * .7,
                  kind: 'spire', tilt: base.tilt + r.r(.08, .2), t0: t0 + .03, rise: base.rise * .8, seed: r.r(0, 90) });
                c2.sh = rockShape(rng(r.i(1, 1e6)), c2.w, c2.h, 'spire', 0); rocks.push(c2);
              }
              // a short star of glowing cracks at the foot, opened just before the rock comes out
              const n = r.i(3, 5);
              for (let i = 0; i < n; i++) {
                const a = i / n * TAU + r.r(-.4, .4), L = (14 + 46 * u) * r.r(.7, 1.2), pts = [[x, y]];
                let aa = a, d = 0;
                for (let j = 0; j < 3; j++) { aa += r.r(-.4, .4); d += L / 3; pts.push(gp(aa, d, x, y)); }
                cracks.push({ pts, w: 3 + 6 * u, t0: t0 - .05, cx: x, cy: y, R: 14 + 30 * u });
              }
              puffs.push({ x, y, t0, r0: 10 + 22 * u, life: .8 + .5 * u });
              for (let i = 0; i < 2 + Math.round(3 * u); i++)
                stones.push({ t0, x: x + r.r(-6, 6), y: y - r.r(4, 14), vx: r.r(-120, 160) * (.6 + u), vy: -r.r(160, 380) * (.6 + .6 * u), s: r.r(2.2, 4.5) * (.7 + .8 * u),
                  spin: r.r(-12, 12), floor: y + r.r(-4, 14), rot: r.r(0, TAU), k: arr(r.i(5, 7), () => r.r(.6, 1.1)) });
            }
            // the main crack along the path, joining the feet, drawn as one long tapering groove
            const path = arr(N3 * 2 + 1, i => { const [x, y] = at(i / (N3 * 2)); return [x + r.r(-3, 3), y + r.r(-2, 2)]; });
            rocks.sort((a, b) => a.dy - b.dy);
            return { rocks, cracks, puffs, stones, path };
          },
          layers: [
            { id: 'slam', name: 'Cú đập', role: 'Chớp', blend: 'normal', back: true, t: [H3 - .02, H3 + .45],
              desc: 'Chỗ nhân vật đập xuống (bên trái): một vòng sóng đất nâu nở ra sát mặt đất và một vòng bụi thấp, mở màn cho đường dư chấn.',
              draw(c, t) {
                const u = inv(H3, H3 + .45, t); if (u <= 0) return;
                const R = 10 + 60 * ease.outC(u), f = 1 - u;
                c.strokeStyle = rgba(RC.fr0, .7 * f); c.lineWidth = 5 * f + 1; ellipse(c, A3[0], A3[1], R, R * K); c.stroke();
                c.fillStyle = rgba(RC.sd2, .35 * f); ellipse(c, A3[0], A3[1], R * .55, R * .55 * K); c.fill();
              } },
            { id: 'crack', name: 'Nứt đất', role: 'Vết đất', blend: 'normal', back: true, t: [H3, D3],
              desc: 'Một rãnh nứt chính chạy theo đường dư chấn (đi trước các viên đá một chút), cộng một chùm rãnh nứt nhỏ hình nêm dưới chân mỗi viên, to dần về cuối; lòng rãnh sáng cam vàng lúc đá trồi rồi tắt còn rãnh tối có thành nâu, như vết nứt của Đất 2.',
              draw(c, t, S) {
                const fade = 1 - inv(D3 - .35, D3, t); if (fade <= 0) return;
                c.save(); c.globalAlpha = fade;
                // main groove: revealed a little ahead of the rocks
                const q = clamp((t - H3) / (.055 * N3 + .05), 0, 1);
                if (q > 0) { const { L, R } = crackPoly(S.path, 5, q, 0); if (L.length > 1) { c.fillStyle = CR.dark; poly(c, L.concat(R.slice().reverse())); c.fill(); } }
                for (const cr of S.cracks) {
                  const p = ease.outC(inv(cr.t0, cr.t0 + .12, t)); if (p <= 0) continue;
                  const { L, R } = crackPoly(cr.pts, cr.w, p, 0); if (L.length < 2) continue;
                  const mid = L.map((pt, i) => [(pt[0] + R[i][0]) / 2, (pt[1] + R[i][1]) / 2]);
                  const sy = L.reduce((m, pt, i) => m + pt[1] - R[i][1], 0), far = sy < 0 ? L : R, near = far === L ? R : L;
                  c.fillStyle = CR.dark; poly(c, L.concat(R.slice().reverse())); c.fill();
                  c.fillStyle = CR.wall; poly(c, far.concat(far.map((pt, i) => [pt[0] + (mid[i][0] - pt[0]) * .55, pt[1] + (mid[i][1] - pt[1]) * .55]).reverse())); c.fill();
                  const hot = (1 - inv(cr.t0 + .1, cr.t0 + .6, t)) * Math.min(1, p * 2);
                  if (hot > .01) {
                    c.save(); poly(c, L.concat(R.slice().reverse())); c.clip();
                    const g = c.createRadialGradient(cr.cx, cr.cy, 0, cr.cx, cr.cy, cr.R);
                    g.addColorStop(0, rgba(CR.hot, hot)); g.addColorStop(.3, rgba(CR.glow, hot)); g.addColorStop(1, rgba(CR.ember, 0));
                    c.fillStyle = g; c.fillRect(cr.cx - cr.R, cr.cy - cr.R, cr.R * 2, cr.R * 2); c.restore();
                  }
                  c.strokeStyle = rgba(CR.lip, .5); c.lineWidth = 1; polyline(c, near); c.stroke();
                }
                c.restore();
              } },
            { id: 'glow', name: 'Ánh nứt', role: 'Quầng sáng', blend: 'add', back: true, t: [H3, H3 + 1.4],
              desc: 'Một quầng cam nhỏ trên đất ở chân mỗi viên lúc nó trồi (0,4 s), to dần về cuối.',
              draw(c, t, S) { for (const p of S.puffs) { const a = age(t, p); if (a < -.05 || a > .4) continue; glow(c, p.x, p.y, p.r0 * 1.4, a2 => rgba(CR.glow, a2), .45 * (1 - Math.max(0, a) / .4)); } } },
            { id: 'rocks', name: 'Khối đá', role: 'Thân', blend: 'normal', t: [H3, D3],
              desc: 'Thân chính: các viên đá của Đất 2 (tròn, nhọn, mảnh dài; không viền đen, ba mặt tô cứng) nghiêng 18 đến 29 độ về phía trước, lần lượt trượt ra khỏi đất theo trục của chúng (cắt ở mặt đất), nhỏ ở đầu, to dần về cuối, giữ nguyên hình; chân đội đất nhẹ. Lún xuống theo cùng thứ tự.',
              draw(c, t, S) { for (const sl of S.rocks) drawRock(c, sl, t); } },
            { id: 'dust', name: 'Bụi tung', role: 'Phụ', blend: 'normal', t: [H3, D3],
              desc: 'Mỗi viên trồi tung một cụm bụi cát thấp, dẹt, lan ngang và tan trong 0,8 đến 1,3 s; cụm sau to hơn cụm trước.',
              draw(c, t, S) {
                const live = [];
                for (const p of S.puffs) {
                  const a = age(t, p); if (a < 0 || a > p.life) continue;
                  const u = a / p.life; live.push([p.x + 18 * u, p.y - 6 - 14 * u, p.r0 * (1 + 1.3 * ease.outQ(u)), (1 - u) ** 1.4 * Math.min(a / .05, 1), .55]);
                }
                dustField(c, live, 0, P.y - 120, W, P.y + 50, t, .9);
              } },
            { id: 'stones', name: 'Đá văng', role: 'Hạt', blend: 'normal', t: [H3, D3],
              desc: 'Vài viên đá nhỏ cùng kiểu (không viền) văng lên từ chân mỗi viên, nhiều và to hơn về cuối, rơi nặng, nảy một lần rồi nằm lại.',
              draw(c, t, S) {
                for (const q0 of S.stones) {
                  const a0 = age(t, q0); if (a0 < 0) continue;
                  const f = 1 - inv(.9, 1.3, a0); if (f <= 0) continue;
                  const q = advect(q0, a0, { g: GR, floor: q0.floor, bounce: .22 }), ground = q.y >= q0.floor - .5;
                  c.save(); c.translate(q.x, q.y - q0.s * .4); c.rotate(q0.rot + q0.spin * Math.min(a0, .5 + (ground ? 0 : a0))); c.globalAlpha = f;
                  smallRock(c, q0.k.map((k, i) => [Math.cos(i / q0.k.length * TAU) * q0.s * k, Math.sin(i / q0.k.length * TAU) * q0.s * k]), q0.s);
                  c.restore();
                }
              } },
          ],
        };
        ELEMENTS.push(card);
      }
    }
  }

  /* ============================ WIND ============================ */
  {
    const hit = .4, dur = 2.2, DS = dur - .75, HT = 205;
    const pal = ['#0c2b2a', '#1d6a61', '#36a594', '#69d6c1', '#a8f0de', '#dbfff5', '#ffffff'];
    // translucent air: mostly invisible, wisps only where the swirl pattern is dense
    const LBACK = lut([[.2, '#2d8a7c', 0], [.36, '#3c9c8c', .22], [.55, '#5bbfac', .36]], .07);
    const LFRONT = lut([[.24, '#69d6c1', 0], [.4, '#8fe6d0', .32], [.6, '#c9fbee', .55], [.82, '#ffffff', .8]], .06);
    const LDUST = lut([[.15, '#c9bc98', 0], [.32, '#bfb08a', .28], [.55, '#ddd2b2', .5]], .08);
    // funnel: spine bends with noise (the column snakes), radius grows with height
    const grow = t => ease.outC(inv(hit - .05, hit + .4, t));
    const fall = t => inv(DS, dur - .2, t);
    const spine = (h, t) => P.x + (h / HT) * (18 * n2(h * .006 + 3, t * .55) + 7 * Math.sin(t * 2.3 + h * .018));
    const radius = (h, t) => (13 + h * .44) * (1 + .12 * n2(h * .02, t * 1.4)) * (1 + 1.1 * fall(t) * (h / HT));
    const SPIN = 7.5, TWIST = .022;
    const funnel = (front) => (x, y, t) => {
      const h = P.y + 6 - y, top = HT * grow(t) * (1 - .25 * fall(t));
      if (h < -4 || h > top + 20) return 0;
      const R = radius(h, t), d = (x - spine(h, t)) / R, ad = Math.abs(d);
      if (ad > 1.2) return 0;
      const th = (front ? Math.asin(clamp(d, -1, 1)) : Math.PI - Math.asin(clamp(d, -1, 1))) - t * SPIN + h * TWIST;
      const wisp = ridge(Math.cos(th) * 1.25 + 7, Math.sin(th) * 1.25 + h * .042 - t * .9, 2);
      const tn = top + 22 * n2(d * 2.2, t * 2), edge = smooth(1.15, .7, ad + .18 * n2(h * .05, t * 3)) * smooth(tn + 10, tn - 30, h) * smooth(-4, 14, h);
      const limb = smooth(.5, .98, ad) * .35;
      const fade = 1 - fall(t) * smooth(top * (1 - fall(t)), top * 1.05, h) - fall(t) * .6;
      return Math.max(0, (Math.pow(wisp, 3) * (front ? 1.05 : .85) + limb) * edge * fade);
    };
    const FF = funnel(true), FB = funnel(false);
    // a debris piece orbits the funnel at its own radius, climb rate and phase, then is flung tangentially
    function orbit(p, t) {
      const tt = Math.min(t, p.tr) - p.t0;
      const h = Math.min(p.h0 + tt * p.climb, HT * .9);
      const R = radius(h, Math.min(t, p.tr)) * p.rf * (1 + .15 * n2(tt * 2 + p.seed, 1));
      const ang = p.a + tt * SPIN * p.sp / (.6 + p.rf * .4);
      return { h, R, ang, x: spine(h, Math.min(t, p.tr)) + Math.cos(ang) * R, y: P.y - h + Math.sin(ang) * R * .3 };
    }
    function debris(p, t) {
      const o = orbit(p, t); if (t <= p.tr) return { x: o.x, y: o.y, front: Math.sin(o.ang) > 0, o };
      const v = SPIN * p.sp * o.R * .9;
      const q = advect({ x: o.x, y: o.y, vx: -Math.sin(o.ang) * v, vy: Math.cos(o.ang) * v * .3 - p.climb, t0: p.tr, seed: p.seed }, t - p.tr, { drag: 1.4, g: p.g, turb: 70, sc: .02 });
      return { x: q.x, y: q.y, front: true, o };
    }
    ELEMENTS.push({
      id: 'wind', name: 'Gió', title: 'Lốc xoáy', dur, hit, pal, accent: '#69d6c1',
      shape: 'Không còn các vòng elip đều. Phễu lốc là một trường nhiễu trên mặt trụ quay: nhiễu sống lưng kéo dài theo chiều quay tạo ra sợi khí xoắn, phễu loe dần lên trên và thân uốn lượn theo nhiễu như lốc thật. Gió vô hình nên phải thấy nó qua sợi khí, bụi và vật bị cuốn.',
      colour: 'Xanh ngọc nhạt, gần như trong suốt; chỉ chỗ sợi khí dày mới hiện. Mặt trước sáng (cộng màu), mặt sau tối và mờ hơn, hai mép phễu dày hơn (nhìn xuyên qua nhiều lớp khí hơn). Bụi màu cát ở chân, lá xanh vàng làm điểm nhấn.',
      timing: 'Báo trước 0,4 s (sợi gió cuốn vào), phễu mọc từ dưới lên, quay đều liên tục; mỗi mảnh vụn có bán kính, tốc độ leo và thời điểm văng riêng nên không bay thành hàng. Cuối cùng phễu loe ra, tan từ trên xuống và kéo thành vệt ngang.',
      shake: t => 2 * decay(t, hit, .2),
      build(seed) {
        const r = rng(seed);
        const mk = (n, o) => arr(n, () => ({ a: r.r(0, TAU), rf: r.r(.75, 1.35), h0: r.r(0, 50), climb: skew(r, 25, 95, 1.4), sp: r.r(.75, 1.2), t0: hit + r.r(0, .3), tr: r.r(0, 1) < .3 ? r.r(hit + .5, DS) : DS + r.r(0, .3), seed: r.r(0, 50), ...o(r) }));
        return {
          drawIn: arr(16, () => ({ a: r.r(0, TAU), R: r.r(90, 180), h: r.r(0, 170), t0: r.r(0, .18), w: skew(r, 1.5, 4.5, 1.5), turns: r.r(1.8, 3) })),
          leaves: mk(14, r => ({ col: r.r(0, 1) < .65 ? '#9bc25a' : '#d8c25a', rot: r.r(0, TAU), flip: r.r(5, 12), s: skew(r, 5.5, 10, 1.3), g: r.r(140, 220) })),
          specks: mk(46, r => ({ s: skew(r, .8, 2.6, 2), g: r.r(260, 420), dark: r.r(0, 1) < .6 })),
          streaks: arr(22, () => ({ t0: r.r(hit + .05, DS), life: r.r(.18, .4), h: r.r(15, 190), a: r.r(0, TAU), len: skew(r, .5, 1.6, 1.5), w: r.r(1.2, 3.2), seed: r.r(0, 40) })),
          unwind: arr(12, () => ({ h: r.r(20, 200), dir: r.s(), t0: DS + r.r(0, .3), L: skew(r, 90, 240, 1.3), w: r.r(1.5, 4), seed: r.r(0, 40) })),
        };
      },
      layers: [
        {
          id: 'shadow', name: 'Bóng lốc', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Bóng mờ dưới chân lốc, mép tơi theo nhiễu, lệch theo thân phễu: neo khối gió xuống đất.',
          draw(c, t) {
            const a = .26 * env(t, hit, dur, .2, .5);
            c.fillStyle = `rgba(10,30,28,${a.toFixed(3)})`; lumpy(c, spine(10, t), P.y, 58 * (1 + .6 * fall(t)), 3, .22, 28, K); c.fill();
          },
        },
        {
          id: 'drawin', name: 'Gió cuốn vào', role: 'Báo trước', blend: 'add', t: [0, hit + .12],
          desc: 'Sợi gió xoắn vào tâm, mỗi sợi một độ dày, số vòng và độ cao riêng, nét tơi theo nhiễu: không khí bị hút trước khi thành lốc.',
          draw(c, t, S) {
            for (const p of S.drawIn) {
              const u = inv(p.t0, hit + .12, t); if (u <= 0 || u >= 1) continue;
              const pts = arr(14, j => { const v = clamp(u - .28 + j / 13 * .28, 0, 1), rr = p.R * (1 - ease.inQ(v)) + 10, a = p.a + v * p.turns; return [P.x + Math.cos(a) * rr, P.y - p.h * (1 - v) * .55 - 18 + Math.sin(a) * rr * .3]; });
              c.fillStyle = ramp(pal, .85, .75 * Math.sin(Math.PI * u));
              ribbon(c, pts, v => p.w * Math.sin(Math.PI * v), p.R, t, .5, -.6, 2.5);
            }
          },
        },
        {
          id: 'back', name: 'Mặt sau phễu', role: 'Thân', blend: 'normal', back: true, t: [hit - .05, dur - .2],
          desc: 'Mặt sau của phễu: cùng trường sợi khí nhưng nhìn từ phía sau (góc lệch nửa vòng), màu tối và mờ hơn. Tạo chiều sâu để phễu tròn ra.',
          draw(c, t) {
            const W = radius(HT, t) * 1.25 + 30, Gd = field(P.x - W, P.y - HT - 40, P.x + W, P.y + 10, 2, (x, y) => FB(x, y, t));
            paint(c, Gd, LBACK);
          },
        },
        {
          id: 'dust', name: 'Bụi chân lốc', role: 'Khói', blend: 'normal', t: [hit, dur - .1],
          desc: 'Đám bụi cát ở chân là trường nhiễu trong toạ độ cực quay theo lốc, dày ở một vành quanh chân, mép tơi; cuối hiệu ứng bị thổi bung ra.',
          draw(c, t) {
            const a = env(t, hit, dur - .1, .2, .5), out = fall(t);
            const Gd = field(P.x - 170, P.y - 60, P.x + 170, P.y + 40, 3, (x, y) => {
              const dx = x - spine(0, t), dy = (y - P.y + 6) / .42, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx) - t * 5;
              const R0 = 46 * (1 + 1.3 * out), ringd = 1 - Math.abs(r - R0) / (34 + 30 * out);
              const n = fbm(Math.cos(th) * 1.6 + r * .025, Math.sin(th) * 1.6 - t * .7, 4);
              const up = smooth(10, -40, y - P.y);
              return (ringd * .9 + n * .8 - .25) * a * (1 - .5 * out) * (.6 + .4 * up);
            });
            paint(c, Gd, LDUST);
          },
        },
        {
          id: 'front', name: 'Mặt trước phễu', role: 'Thân', blend: 'add', t: [hit - .05, dur - .2],
          desc: 'Thân chính: mặt trụ quay mang nhiễu sống lưng kéo dài theo chiều quay, xoắn dần lên cao, thành các sợi khí cong mảnh không đều. Hai mép dày hơn (nhìn xuyên nhiều lớp khí), mép ngoài tơi theo nhiễu, đỉnh loe và tan dần.',
          draw(c, t) {
            const W = radius(HT, t) * 1.25 + 30, Gd = field(P.x - W, P.y - HT - 40, P.x + W, P.y + 10, 2, (x, y) => FF(x, y, t));
            paint(c, Gd, LFRONT);
          },
        },
        {
          id: 'burst', name: 'Vòng nén khí', role: 'Chớp', blend: 'add', t: [hit - .02, hit + .3],
          desc: 'Gió không chớp sáng: thay vào đó một vòng khí nén bật ra, vành méo và đứt quãng theo nhiễu.',
          draw(c, t) {
            const u = inv(hit - .02, hit + .3, t);
            const pts = wobbleLoop(P.x, P.y - 6, 20 + 105 * ease.outC(u), 2.2, u * 3, .16, 64);
            c.fillStyle = rgba(pal[6], .8 * (1 - u)); ribbon(c, pts, () => 5 * (1 - u) + .5, 4, u, .6, -.45, 6);
          },
        },
        {
          id: 'blades', name: 'Lưỡi gió', role: 'Phụ', blend: 'add', t: [hit, hit + .55],
          desc: 'Ba lưỡi gió phóng ra: mỗi lưỡi là một dải cong vuốt nhọn hai đầu, mép tơi theo nhiễu, kéo theo hai sợi mảnh phía sau; cỡ và tầm bay khác nhau.',
          draw(c, t) {
            const u = inv(hit, hit + .55, t);
            [[0, 1, 34], [Math.PI, .85, 30], [-.45, .7, 24]].forEach(([dir, k, R0], n) => {
              const D = 40 + 260 * k * ease.outC(u), R = R0 * (1 - u * .25);
              const cx = P.x + Math.cos(dir) * D, cy = P.y - 60 + Math.sin(dir) * D * .8;
              for (let s = 0; s < 3; s++) {
                const back = s * 16, RR = R * (1 - s * .12);
                const pts = arr(18, j => { const a = dir - 1.15 + j / 17 * 2.3; return [cx - Math.cos(dir) * back + Math.cos(a) * RR, cy - Math.sin(dir) * back + Math.sin(a) * RR]; });
                c.fillStyle = ramp(pal, s ? .7 : .85, (s ? .45 : .9) * (1 - u));
                ribbon(c, pts, v => (s ? 2.5 : 9) * Math.pow(Math.sin(Math.PI * v), .8), n * 5 + s, u, .45, s ? -.3 : -.9, 3);
              }
            });
          },
        },
        {
          id: 'specks', name: 'Mảnh vụn', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Bụi và mảnh vụn nhỏ quay quanh phễu, mỗi hạt một bán kính, tốc độ leo và lúc văng riêng (vài hạt văng sớm); sau khi văng chúng bay theo dòng nhiễu xoáy, có lực cản và trọng lực.',
          draw(c, t, S) {
            for (const p of S.specks) {
              if (t < p.t0) continue;
              const q = debris(p, t), al = Math.min((t - p.t0) * 5, 1) * (1 - inv(dur - .35, dur, t)) * (q.front ? 1 : .45);
              c.fillStyle = p.dark ? `rgba(90,80,58,${(.85 * al).toFixed(3)})` : `rgba(220,210,180,${(.85 * al).toFixed(3)})`;
              c.beginPath(); c.arc(q.x, q.y, p.s, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'leaves', name: 'Lá cuốn', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Lá bay theo quỹ đạo riêng quanh phễu, lật mặt liên tục (co giãn theo chiều rộng như đang xoay 3D), khi văng ra thì rơi chậm và chao theo dòng khí.',
          draw(c, t, S) {
            for (const p of S.leaves) {
              if (t < p.t0) continue;
              const q = debris(p, t), al = Math.min((t - p.t0) * 4, 1) * (1 - inv(dur - .35, dur, t)) * (q.front ? 1 : .55);
              const fl = Math.cos(t * p.flip + p.seed);
              c.save(); c.translate(q.x, q.y); c.rotate(p.rot + t * 6); c.scale(1, .25 + .75 * Math.abs(fl)); c.globalAlpha = al;
              c.fillStyle = fl > 0 ? p.col : '#7d9a46'; c.beginPath(); c.moveTo(-p.s, 0); c.quadraticCurveTo(0, -p.s * .75, p.s, 0); c.quadraticCurveTo(0, p.s * .75, -p.s, 0); c.fill();
              c.strokeStyle = 'rgba(40,60,20,.8)'; c.lineWidth = 1; c.stroke();
              c.restore();
            }
          },
        },
        {
          id: 'streaks', name: 'Vệt tốc độ', role: 'Tia lửa', blend: 'add', t: [hit, DS + .2],
          desc: 'Vệt sáng chạy vòng trên mặt trước phễu ở độ cao, độ dài, độ dày và tuổi thọ khác nhau, xuất hiện rải rác chứ không theo nhịp.',
          draw(c, t, S) {
            for (const p of S.streaks) {
              const u = inv(p.t0, p.t0 + p.life, t); if (u <= 0 || u >= 1) continue;
              if (p.h > HT * grow(t)) continue;
              const sw = -1.3 + 2.6 * u;
              const pts = arr(10, j => { const th = Math.PI * .5 + sw - p.len * .5 + j / 9 * p.len, h = p.h + j * 1.5, R = radius(h, t) + 4; return [spine(h, t) + Math.cos(th) * R, P.y - h + Math.sin(th) * R * .3]; });
              c.fillStyle = rgba(pal[5], .85 * Math.sin(Math.PI * u));
              ribbon(c, pts, v => p.w * Math.sin(Math.PI * v), p.seed, t, .4, -1, 2);
            }
          },
        },
        {
          id: 'unwind', name: 'Gió tan', role: 'Tan biến', blend: 'add', t: [DS, dur],
          desc: 'Lốc nới ra thành những sợi ngang dài cỡ khác nhau, uốn theo nhiễu, mép tơi và đứt dần trước khi tắt.',
          draw(c, t, S) {
            for (const p of S.unwind) {
              const u = inv(p.t0, dur, t); if (u <= 0 || u >= 1) continue;
              const x0 = spine(p.h, t) + p.dir * radius(p.h, t) * .6, L = p.L * ease.outC(u), y = P.y - p.h;
              const pts = arr(14, j => { const v = j / 13; return [x0 + p.dir * L * v, y + 14 * n2(v * 2 + p.seed, t) - v * 12]; });
              c.fillStyle = ramp(pal, .82, .7 * (1 - u));
              ribbon(c, pts, v => p.w * (1 - v * .7), p.seed, t, .6, -.75 + u * .9, 3);
            }
          },
        },
        {
          id: 'warp', name: 'Méo khí', role: 'Méo', blend: 'distort', t: [hit, DS + .3],
          desc: 'Nền sau lốc bị xô méo theo nhiễu (không theo sóng sin đều): không khí đang chuyển động.',
          draw(c, t) {
            const a = env(t, hit, DS + .3, .15, .3);
            V.distortRows(c, P.y - 210, P.y, P.x - 120, P.x + 120, y => a * 3 * fbm(y * .045, t * 4, 2));
          },
        },
      ],
    });
  }

  /* ============================ POISON ============================ */
  {
    const hit = .55, dur = 2.4, G = 900;
    const pal = ['#1d3a10', '#2f6a18', '#4fa82a', '#7fd43a', '#b6f25a', '#e6ff9e', '#fbffe6'];
    // Review of 2026-12-18: no dark rim, no stepped bands and no purple. Every ramp is one green family, the edge
    // is the body colour fading out (not a darker outline) and the steps are wide, so the tones blend smoothly.
    const LGOO = lut([[.06, '#3f9e3c', 0], [.2, '#45a83e', .96], [.4, '#62c447', 1], [.6, '#8fdf58', 1], [.8, '#c4f57a', 1], [.95, '#efffd0', 1]], .1);
    const LPOOL = lut([[.06, '#5cc04a', 0], [.18, '#4aa83f', .55], [.4, '#2f8236', .68], [.7, '#276f30', .72]], .1);
    const LGAS = lut([[.12, '#2e6e3c', 0], [.3, '#3d8a44', .2], [.52, '#5aac4c', .3], [.78, '#98d85e', .38]], .12);
    // a glob flies on a parabola and drags a sticky tail of smaller blobs a moment behind it,
    // so it stretches into a string; on landing it squashes into a slow, thick blob that stays
    function globAt(b, t, lag) {
      const a = t - b.t0 - lag; if (a < 0) return null;
      const tl = b.land;
      if (a < tl) {
        const vy = b.vy + G * a;
        return { x: b.x + b.vx * a, y: b.y + b.vy * a + .5 * G * a * a, vx: b.vx, vy, st: 1 + Math.min(Math.hypot(b.vx, vy) * .0012, .7) };
      }
      const u = smooth(0, .35, a - tl);
      return { x: b.x + b.vx * tl, y: b.gy, vx: 1, vy: 0, st: 1, sy: lerp(1, .38, u), spread: 1 + .7 * u, sink: a - tl };
    }
    function goo(t, S) {
      const bl = [];
      // the mound: lumps that swell and wobble before the burst, then collapse into the pool
      const sw = ease.inQ(inv(.05, hit, t)), col_ = 1 - ease.outQ(inv(hit, hit + .25, t));
      if (col_ > 0) for (const m of S.mound) {
        const wob = 1 + .14 * n2(t * 3.5 + m.seed, m.seed);
        bl.push({ x: P.x + m.dx * (1 + .4 * sw), y: P.y - m.dy * sw - 4, r: m.r * (.35 + .75 * sw) * wob * col_, st: 1, sy: .8 });
      }
      const fade = 1 - inv(dur - .5, dur, t);
      for (const b of S.globs) {
        for (let k = 0; k <= b.tail; k++) {
          const q = globAt(b, t, k * .035); if (!q) continue;
          const kr = 1 - k * .22, sink = q.sink != null ? Math.exp(-.35 * q.sink) : 1;
          if (q.sink != null && k) continue; // the tail has merged into the landed blob
          bl.push({ x: q.x, y: q.y, vx: q.vx, vy: q.vy, st: q.st, sy: q.sy || 1, r: b.r * kr * (q.spread || 1) * sink, w: fade });
        }
      }
      return metaballs(P.x - 220, P.y - 260, P.x + 220, P.y + 50, 2, bl);
    }
    function shade(Gd) {
      const g = Gd.g, C = Gd.cols, R = Gd.rows, cap = v => v > 2.2 ? 2.2 : v;
      return (v, i, j) => {
        if (v < .72) return v < .55 ? 0 : (v - .55) / .17 * .12;
        const a = cap(g[Math.max(j - 2, 0) * C + Math.max(i - 2, 0)]), b = cap(g[Math.min(j + 2, R - 1) * C + Math.min(i + 2, C - 1)]);
        return lerp(.17, .46 + clamp((b - a) * .34, -.2, .46), smooth(.98, 1.3, v));
      };
    }
    ELEMENTS.push({
      id: 'poison', name: 'Độc', title: 'Bùn độc nổ bọt', dur, hit, pal, accent: '#9be24a',
      shape: 'Bùn độc là chất lỏng đặc và dính: vẽ bằng metaball như nước nhưng nặng hơn. Mỗi cục bùn kéo theo một đuôi khối nhỏ hơn bay trễ một chút, nên nó giãn thành sợi dính; chạm đất thì bẹt chậm và ở lại. Vũng và khí độc là trường nhiễu, mép méo tự nhiên, không còn chồng các hình tròn.',
      colour: 'Một họ xanh độc, không còn tím (sửa 18/12): mép bùn là chính màu thân nhạt dần ra nền, không viền tối; thân chuyển mượt từ xanh lá #45a83e qua #8fdf58 tới xanh chanh #c4f57a, chỗ sáng nhất trắng xanh #efffd0, ánh sáng giả từ trên trái. Vũng xanh rêu trong mờ, khí độc từ xanh rêu mờ tới xanh chanh ở chỗ đặc; bọt không viền, có chấm sáng.',
      timing: 'Nhịp chậm, đáng ngại: báo trước 0,55 s (gò bùn phồng và rung theo nhiễu, bọt sủi), vỡ không chớp mạnh; cục bùn bay chậm hơn nước, đáp xuống thì loang trong 0,35 s; khí độc bốc lên theo dòng xoáy, ở lại lâu nhất bộ, bọt cứ sủi rồi vỡ lệch nhịp.',
      shake: t => 2 * decay(t, hit, .2),
      build(seed) {
        const r = rng(seed);
        const globs = arr(15, () => {
          const p = { t0: hit + r.r(0, .04), x: P.x + r.r(-14, 14), y: P.y - r.r(14, 30), vx: r.r(-230, 230), vy: -skew(r, 170, 420, 1.3), r: skew(r, 6, 13, 1.4), gy: P.y + r.r(-14, 30), tail: r.i(1, 3) };
          p.land = land({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, gy: p.gy }, G); return p;
        });
        const spray = arr(18, () => { const p = { t0: hit + r.r(0, .05), x: P.x + r.r(-8, 8), y: P.y - 22, vx: r.r(-280, 280), vy: -r.r(240, 520), r: skew(r, 2.5, 4.5, 1.6), gy: P.y + r.r(-12, 32), tail: 0 }; p.land = land({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, gy: p.gy }, G); return p; });
        const mound = arr(9, i => ({ dx: r.r(-26, 26) * (1 - i / 12), dy: 4 + i * 4.5 + r.r(-3, 3), r: r.r(12, 19) * (1 - i * .05), seed: r.r(0, 50) }));
        const mx = mound.reduce((s, m) => s + m.dx, 0) / mound.length; mound.forEach(m => m.dx -= mx);
        return {
          globs: globs.concat(spray), mound,
          pre: arr(12, () => ({ a: r.r(0, TAU), R: r.r(4, 34), t0: r.r(0, hit - .15), life: r.r(.2, .42), s: skew(r, 2.5, 6.5, 1.5) })),
          puffs: arr(20, () => ({ x: P.x + r.r(-70, 70), y: P.y - r.r(10, 30), vx: r.r(-25, 25), vy: -r.r(10, 35), t0: hit + r.r(.03, .9), life: r.r(1.1, 1.6), r0: skew(r, 14, 26, 1.3), seed: r.r(0, 40) })),
          pops: arr(18, () => ({ x: P.x + r.r(-60, 60), y: P.y + r.r(-10, 14), t0: hit + r.r(.25, 1.6), s: skew(r, 3, 9, 1.6), grow: r.r(.22, .45), seed: r.r(0, 40),
            drops: arr(r.i(4, 7), () => ({ a: r.r(Math.PI * 1.05, Math.PI * 1.95), v: r.r(50, 110), s: r.r(1, 2) })) })),
          motes: arr(24, () => ({ x: P.x + r.r(-80, 80), y: P.y - r.r(0, 50), vx: 0, vy: -r.r(12, 32), t0: hit + r.r(0, 1), ph: r.r(0, 9), s: skew(r, 3, 8, 1.8), seed: r.r(0, 30) })),
        };
      },
      layers: [
        {
          id: 'stain', name: 'Vũng độc', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vũng độc là trường nhiễu quanh tâm: mép loang theo nhiễu và trôi chậm (đang lan), lòng xanh rêu trong mờ, mép sáng hơn nhạt dần. Đọc rõ là vùng nguy hiểm trên đất.',
          draw(c, t) {
            const g = ease.outBack(inv(hit, hit + .4, t), 1.2) * (1 - .25 * inv(hit + 1, dur, t)), a = 1 - inv(dur - .4, dur, t);
            if (g <= 0) return;
            const Gd = field(P.x - 150, P.y - 50, P.x + 150, P.y + 55, 2, (x, y) => {
              const dx = (x - P.x) / (110 * g), dy = (y - P.y - 4) / (110 * g * K * 1.05), d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
              return (1 - d + .3 * fbm(Math.cos(th) * 1.6 + t * .15, Math.sin(th) * 1.6 + d * 1.2, 2)) * 1.3 * a;
            });
            paint(c, Gd, LPOOL);
          },
        },
        {
          id: 'pre', name: 'Bọt sủi', role: 'Báo trước', blend: 'normal', t: [0, hit + .02],
          desc: 'Bọt nhỏ cỡ khác nhau sủi lên lệch nhịp quanh gò bùn (gò bùn là một phần của lớp Thân): tích áp lực trước khi vỡ.',
          draw(c, t, S) {
            for (const p of S.pre) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = gp(p.a, p.R), rr = p.s * (.4 + u * .6);
              c.fillStyle = rgba(pal[3], .8); lumpy(c, x, y - rr - u * 10, rr, p.R, .12, 14); c.fill();
              c.fillStyle = rgba(pal[6], .75); c.beginPath(); c.arc(x - rr * .3, y - rr * 1.3 - u * 10, rr * .25, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'splat', name: 'Khối bùn nổ', role: 'Thân', blend: 'normal', t: [0, dur],
          desc: 'Thân chính (metaball): gò bùn phồng và rung theo nhiễu, vỡ ra thành cục bùn to nhỏ khác nhau, mỗi cục kéo đuôi dính rồi đứt; chạm đất thì bẹt chậm, nằm lại và teo dần. Màu theo mật độ và ánh sáng giả.',
          draw(c, t, S) { const Gd = memo(S, 'goo', t, () => goo(t, S)); paint(c, Gd, LGOO, shade(Gd)); },
        },
        {
          id: 'cloud', name: 'Khí độc', role: 'Khói', blend: 'normal', t: [hit + .03, dur],
          desc: 'Khí độc là trường mật độ: các cụm khí bốc lên theo dòng nhiễu xoáy, cộng lại rồi bị nhiễu fBm cuộn lên ăn mòn mép, mép tan dần theo tuổi. Màu theo độ đặc: xanh rêu mờ, xanh lá, xanh chanh.',
          draw(c, t, S) {
            const live = [];
            for (const p of S.puffs) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const q = advect(p, a, { drag: .8, lift: 18, turb: 26, sc: .015 }), u = a / p.life;
              live.push([q.x, q.y, p.r0 * (1 + 1.4 * ease.outQ(u)), Math.min(u / .2, 1) * (1 - u * u)]);
            }
            if (!live.length) return;
            const Gd = field(P.x - 190, P.y - 230, P.x + 190, P.y + 30, 3, (x, y) => {
              let d = 0;
              for (const L of live) { const dx = x - L[0], dy = y - L[1], r2 = L[2] * L[2], e = (dx * dx + dy * dy) / r2; if (e < 4) d += L[3] * Math.exp(-e); }
              if (d < .02) return 0;
              const wx = fbm(x * .012, y * .012 + t * .3, 2) * 18;
              const n = fbm((x + wx) * .022, (y + wx) * .022 + t * .55, 4);
              return d * .85 * (.5 + .75 * n);
            });
            paint(c, Gd, LGAS);
          },
        },
        {
          id: 'glow', name: 'Lân quang', role: 'Quầng sáng', blend: 'add', t: [hit - .1, dur],
          desc: 'Ánh xanh yếu, nhịp đập theo nhiễu (không đều như sin): độc không chói, nó âm ỉ.',
          draw(c, t) { const pl = .72 + .3 * fbm(t * 1.8, 4, 2); glow(c, P.x, P.y - 25, 135, col(pal, .55), .3 * env(t, hit - .1, dur, .3, .6) * pl); },
        },
        {
          id: 'flash', name: 'Chớp vỡ', role: 'Chớp', blend: 'add', t: [hit, hit + .1],
          desc: 'Chớp xanh nhỏ và ngắn khi gò bùn vỡ.',
          draw(c, t) { glow(c, P.x, P.y - 20, 70, col(pal, .9), .5 * (1 - inv(hit, hit + .1, t))); },
        },
        {
          id: 'pops', name: 'Bọt vỡ', role: 'Tan biến', blend: 'normal', t: [hit + .25, dur],
          desc: 'Bọt méo phình trên vũng (cỡ và tốc độ phình khác nhau), vỡ thành vài giọt nhỏ bắn lên rồi rơi: vũng còn "sống".',
          draw(c, t, S) {
            for (const p of S.pops) {
              const a = age(t, p); if (a < 0) continue;
              if (a < p.grow) {
                const rr = p.s * ease.outQ(a / p.grow);
                c.fillStyle = rgba(pal[3], .78); lumpy(c, p.x, p.y - rr * .7, rr, p.seed, .1, 16); c.fill();
                c.fillStyle = rgba(pal[6], .9); c.beginPath(); c.arc(p.x - rr * .3, p.y - rr, rr * .22, 0, TAU); c.fill();
              } else {
                const b = a - p.grow; if (b > .35) continue;
                c.fillStyle = rgba(pal[4], 1 - b / .35);
                for (const d of p.drops) {
                  const x = p.x + Math.cos(d.a) * (p.s + d.v * b), y = p.y - p.s * .7 + Math.sin(d.a) * (p.s + d.v * b) + .5 * 600 * b * b;
                  c.beginPath(); c.arc(x, y, d.s, 0, TAU); c.fill();
                }
              }
            }
          },
        },
        {
          id: 'motes', name: 'Bào tử', role: 'Tia lửa', blend: 'add', t: [hit, dur],
          desc: 'Bào tử cỡ lệch trôi lên theo dòng nhiễu xoáy, nhấp nháy theo nhiễu riêng.',
          draw(c, t, S) {
            for (const p of S.motes) {
              const a = age(t, p); if (a < 0) continue;
              const q = advect(p, a, { turb: 30, sc: .02 });
              const al = Math.min(a * 2, 1) * (1 - inv(dur - .5, dur, t)) * clamp(.55 + .6 * n2(t * 2.5 + p.ph, p.seed), 0, 1);
              glow(c, q.x, q.y - 20, p.s, col(pal, .9), .8 * al);
            }
          },
        },
      ],
    });
  }

  /* ============================ POISON 2 (shape sketches) ============================ */
  // Review of 2026-12-18: three poison effects taken from a sheet of grey poison concept sketches
  // (ref/vfx/poison/poison-sketches.png): a crown of spikes bursting from a puddle, a bubbling puddle with a skull
  // rising out of it and skull wisps, and a skull-headed comet trailing flame tongues and dark smoke. Drawn the way
  // the approved effects are: smooth vector shapes (sharp only at spike tips), two or three stacked flat tones with
  // smooth linear gradients, NO dark outline, glow = the shape itself blurred and added. One green family, no purple.
  {
    const PZ = { deep: '#0f3d24', dark: '#1f7034', mid: '#3aae46', body: '#76da4e', light: '#b8f46a', pale: '#eeffc8', glow: '#7dff52', smoke: '#173f2a' };
    const pal = ['#0f3d24', '#1f7034', '#3aae46', '#76da4e', '#b8f46a', '#eeffc8', '#ffffff'];
    const OFF = 6000;
    // the house glow: the path drawn far off-canvas so only its blurred shadow lands (blur in screen px)
    function soft(c, path, colr, a, blur) {
      if (a <= .002) return;
      const m = c.getTransform(), sc = Math.hypot(m.a, m.b) || 1;
      c.save(); c.translate(-OFF / sc, 0); c.fillStyle = '#000';
      c.shadowColor = rgba(colr, Math.min(1, a)); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * m.a / sc; c.shadowOffsetY = OFF * m.b / sc;
      c.fill(path); c.restore();
    }
    // a smooth closed path through points (Catmull-Rom as Bezier); indices in `sharp` stay as corners (spike tips)
    function smoothPath(pts, sharp, p = new Path2D()) {
      const n = pts.length; p.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < n; i++) {
        const a = pts[(i - 1 + n) % n], b = pts[i], q = pts[(i + 1) % n], d = pts[(i + 2) % n];
        const tb = sharp && sharp.has(i) ? 0 : 1 / 6, tq = sharp && sharp.has((i + 1) % n) ? 0 : 1 / 6;
        p.bezierCurveTo(b[0] + (q[0] - a[0]) * tb, b[1] + (q[1] - a[1]) * tb, q[0] - (d[0] - b[0]) * tq, q[1] - (d[1] - b[1]) * tq, q[0], q[1]);
      }
      p.closePath(); return p;
    }
    const grad = (c, x0, y0, x1, y1, stops, a = 1) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, cl, al] of stops) g.addColorStop(o, rgba(cl, clamp(al * a, 0, 1))); return g; };
    // an organic blob: points round an ellipse, radii jittered by noise
    const blobPts = (x, y, rx, ry, seed, amt = .16, n = 14) => arr(n, i => { const a = i / n * TAU, k = 1 + amt * n2(Math.cos(a) * 1.3 + seed, Math.sin(a) * 1.3 + seed * .7) * 1.6; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
    // a tapered ribbon along a centreline (widths per point), as one smooth closed path
    function ribbonPath(cl, ws) {
      const n = cl.length, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const a = cl[Math.max(0, i - 1)], b = cl[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = ws[i] / 2;
        L.push([cl[i][0] - dy / l * w, cl[i][1] + dx / l * w]); R.push([cl[i][0] + dy / l * w, cl[i][1] - dx / l * w]);
      }
      return smoothPath(L.concat(R.reverse()));
    }
    // skull in unit space (cranium radius 1, centre at 0,0, facing the viewer): silhouette and holes
    const SK = (() => {
      const sil = new Path2D(); sil.ellipse(0, -.05, 1, .9, 0, 0, TAU); sil.roundRect(-.56, .38, 1.12, .62, .22);
      const holes = new Path2D();
      holes.ellipse(-.38, .1, .25, .3, -.2, 0, TAU); holes.ellipse(.38, .1, .25, .3, .2, 0, TAU);
      holes.moveTo(0, .4); holes.lineTo(-.11, .6); holes.lineTo(.11, .6); holes.closePath();
      for (const x of [-.27, 0, .27]) holes.roundRect(x - .05, .78, .1, .24, .04);
      return { sil, holes };
    })();
    // draw one skull: pale top to light green bottom, holes in deep green, blurred glow behind
    function skull(c, x, y, s, a, tilt = 0, glowA = .6) {
      if (a <= 0 || s <= .2) return;
      c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
      soft(c, SK.sil, PZ.glow, glowA * a, 10);
      c.fillStyle = grad(c, 0, -1, 0, 1, [[0, PZ.pale, a], [.45, PZ.light, a], [1, PZ.body, a]]); c.fill(SK.sil);
      c.fillStyle = grad(c, 0, -.2, 0, 1, [[0, PZ.deep, .9 * a], [1, PZ.dark, .9 * a]]); c.fill(SK.holes);
      c.restore();
    }
    // a teardrop drop flying on a parabola (round head, tail along the velocity)
    function drop(c, x, y, vx, vy, r, a) {
      if (a <= 0 || r <= .3) return;
      const l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l, tl = r * (1.5 + Math.min(l / 400, 1.2));
      const p = new Path2D(); p.moveTo(x - ux * tl, y - uy * tl);
      p.quadraticCurveTo(x - ux * r * .3 - uy * r * 1.1, y - uy * r * .3 + ux * r * 1.1, x + ux * r, y + uy * r);
      p.quadraticCurveTo(x - ux * r * .3 + uy * r * 1.1, y - uy * r * .3 - ux * r * 1.1, x - ux * tl, y - uy * tl); p.closePath();
      c.fillStyle = grad(c, x, y - r, x, y + r, [[0, PZ.light, a], [1, PZ.mid, a]]); c.fill(p);
      c.fillStyle = rgba(PZ.pale, .8 * a); c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .3, 0, TAU); c.fill();
    }

    // ---- the spike crown: a row of sharp spikes rising from the ground, tallest in the middle, leaning outward;
    // valleys are smooth curves, tips are sharp corners, a few spikes carry a barb on one side
    function makeCrown(r, cx, gy, span, hMax, n, front) {
      const sp = arr(n, i => {
        const u = n === 1 ? 0 : i / (n - 1) * 2 - 1, x = cx + u * span * r.r(.85, 1.05);
        const h = hMax * (1 - .62 * Math.abs(u) ** 1.3) * r.r(.72, 1.08) * (front ? r.r(.35, .55) : 1);
        return { x, h, lean: u * r.r(18, 34) + r.r(-6, 6), w: r.r(28, 40) * (front ? .8 : 1), d: Math.abs(u) * .06 + r.r(0, .03),
          barb: r() < .45 ? { side: r.s(), at: r.r(.45, .7), len: r.r(6, 12) } : null,
          dots: arr(r.i(2, 4), () => ({ f: r.r(.15, .6), o: r.r(-.3, .3), s: r.r(1.4, 3) })) };
      });
      return { sp: sp.sort((a, b) => a.x - b.x), cx, gy, span, front };
    }
    // outline points of the crown at growth g(spike) and thinning th; returns { pts, sharp }
    function crownOutline(C, gOf, thOf, inner) {
      const pts = [], sharp = new Set(), gy = C.gy;
      pts.push([C.sp[0].x - C.sp[0].w, gy + 3]);
      for (const s of C.sp) {
        const g = gOf(s); if (g <= .02) continue;
        const th = thOf(s), k = inner ? .5 : 1, hw = s.w / 2 * (1 - .55 * th) * k, h = s.h * g * (inner ? .7 : 1);
        const tip = [s.x + s.lean * g * (inner ? .7 : 1), gy - h];
        pts.push([s.x - hw * 1.6, gy - Math.min(12, h * .18)]);
        if (s.barb && !inner && s.barb.side < 0) { const q = s.barb.at; pts.push([lerp(s.x - hw, tip[0], q), lerp(gy, tip[1], q)]); sharp.add(pts.length); pts.push([lerp(s.x - hw, tip[0], q) - s.barb.len * g, lerp(gy, tip[1], q) - s.barb.len * .2 * g]); pts.push([lerp(s.x - hw, tip[0], q + .08), lerp(gy, tip[1], q + .08)]); }
        sharp.add(pts.length); pts.push(tip);
        if (s.barb && !inner && s.barb.side > 0) { const q = s.barb.at; pts.push([lerp(s.x + hw, tip[0], q + .08), lerp(gy, tip[1], q + .08)]); sharp.add(pts.length); pts.push([lerp(s.x + hw, tip[0], q) + s.barb.len * g, lerp(gy, tip[1], q) - s.barb.len * .2 * g]); pts.push([lerp(s.x + hw, tip[0], q), lerp(gy, tip[1], q)]); }
        pts.push([s.x + hw * 1.6, gy - Math.min(12, h * .18)]);
      }
      const last = C.sp[C.sp.length - 1]; pts.push([last.x + last.w, gy + 3]); pts.push([C.cx, gy + 8]);
      return { pts, sharp };
    }
    function drawCrown(c, C, t, t0, scale = 1, alpha = 1) {
      const up = s => ease.outBack(inv(t0 + s.d, t0 + s.d + .09, t), 1.7);
      const dn = s => ease.inQ(inv(t0 + .32 + s.d, t0 + .72 + s.d, t));
      const gOf = s => up(s) * (1 - dn(s)), thOf = s => dn(s);
      const o = crownOutline(C, gOf, thOf, false); if (o.pts.length < 5) return null;
      const outer = smoothPath(o.pts, o.sharp), oi = crownOutline(C, gOf, thOf, true), inner = oi.pts.length > 4 ? smoothPath(oi.pts, oi.sharp) : null;
      const top = C.gy - Math.max(...C.sp.map(s => s.h)) * scale;
      c.save(); c.globalAlpha *= alpha;
      c.fillStyle = grad(c, 0, C.gy + 6, 0, top, [[0, PZ.dark, 1], [.45, PZ.mid, 1], [1, PZ.body, 1]]); c.fill(outer);
      if (inner) { c.fillStyle = grad(c, 0, C.gy, 0, top, [[0, PZ.body, 0], [.25, PZ.body, .8], [.7, PZ.light, .95], [1, PZ.pale, 1]]); c.fill(inner); }
      // speckles inside the spikes (the dotted texture of the sketches), darker green, soft
      c.fillStyle = rgba(PZ.dark, .45);
      for (const s of C.sp) {
        const g = gOf(s); if (g < .3) continue;
        for (const d of s.dots) { const x = lerp(s.x, s.x + s.lean * g, d.f) + d.o * s.w * .5, y = C.gy - s.h * g * d.f; c.beginPath(); c.arc(x, y, d.s * 1.4 * (1 - .5 * thOf(s)), 0, TAU); c.fill(); }
      }
      c.restore();
      return outer;
    }
    function crownDrops(r, C, n, t0) {
      return arr(n, () => { const s = C.sp[r.i(0, C.sp.length - 1)], an = -Math.PI / 2 + (s.x - C.cx) / C.span * .9 + r.r(-.35, .35), v = r.r(220, 420);
        return { t0: t0 + .05 + r.r(0, .06), x: s.x + s.lean * .6, y: C.gy - s.h * r.r(.5, .9), vx: Math.cos(an) * v, vy: Math.sin(an) * v, r: r.r(3, 5.5), gy: C.gy + r.r(-6, 18) }; });
    }
    function drawDrops(c, list, t, G = 1100) {
      for (const p of list) {
        const a = t - p.t0; if (a < 0) continue;
        const x = p.x + p.vx * a, y = p.y + p.vy * a + .5 * G * a * a, vy = p.vy + G * a;
        if (y > p.gy) { const b = a - (p.gy - p.y > 0 ? 0 : 0); const st = Math.max(0, 1 - (y - p.gy) / 30); if (st > 0) { c.fillStyle = rgba(PZ.mid, .6 * st); c.beginPath(); c.ellipse(x, p.gy, p.r * 1.8, p.r * .6, 0, 0, TAU); c.fill(); } continue; }
        drop(c, x, y, p.vx, vy, p.r, 1);
      }
    }
    function puddle(c, x, y, R, seed, g, a, k2 = 1) {
      if (g <= 0 || a <= 0) return null;
      const outer = smoothPath(blobPts(x, y, R * g, R * g * K * k2, seed, .18, 16)), inner = smoothPath(blobPts(x - R * .05 * g, y - 3 * g, R * .64 * g, R * .64 * g * K * k2, seed + 3, .2, 12));
      c.fillStyle = grad(c, 0, y - R * K, 0, y + R * K, [[0, PZ.mid, .8 * a], [1, PZ.dark, .85 * a]]); c.fill(outer);
      c.fillStyle = grad(c, 0, y - R * K * .6, 0, y + R * K * .6, [[0, PZ.light, .55 * a], [1, PZ.body, .45 * a]]); c.fill(inner);
      return outer;
    }

    /* ---- 1. Độc: nổ gai ---- */
    {
      const hit = .3, dur = 1.6;
      ELEMENTS.push({
        id: 'poison_spikes', name: 'Độc nổ gai', title: 'Gai độc bùng lên từ vũng (theo phác thảo)', dur, hit, pal, accent: PZ.body,
        shape: 'Theo hai phác thảo nổ gai: một hàng gai nhọn bật lên từ vũng độc, cao nhất ở giữa, thấp và ngả dần ra hai bên; chân gai nối nhau bằng đường cong mềm, chỉ đầu gai nhọn sắc; vài gai có ngạnh phụ một bên; hàng gai thấp hơn ở phía trước. Trong gai có chấm đốm tối như phác thảo. Giọt độc hình giọt lệ bắn ra từ đầu gai rồi rơi xuống vũng.',
        colour: 'Một họ xanh độc, không tím, không viền tối: gai ngoài chuyển mượt từ xanh đậm #1f7034 ở chân lên xanh lá #76da4e ở ngọn, gai trong nhỏ hơn từ #76da4e lên xanh chanh và trắng xanh #eeffc8; quầng xanh #7dff52 là chính hình gai làm nhòe. Vũng xanh rêu trong mờ, lòng sáng hơn.',
        timing: 'Báo trước 0,3 s (vũng loang ra, sủi nhẹ). Gai bật lên từ giữa ra hai bên trong 0,09 s có vượt quá, đứng 0,2 s, rồi thon lại và thụt xuống trong 0,4 s. Giọt bắn ra ngay sau khi gai bật, rơi theo trọng lực; vũng tan ở cuối.',
        shake: t => 3 * decay(t, hit, .16),
        build(seed) {
          const r = rng(seed + 77), back = makeCrown(r, P.x, P.y, 64, 124, 7, false), front = makeCrown(r, P.x + 4, P.y + 8, 50, 112, 5, true);
          return { back, front, drops: crownDrops(r, back, 10, hit), pseed: r.r(0, 50) };
        },
        layers: [
          { id: 'pool', name: 'Vũng độc', role: 'Vết đất', blend: 'normal', back: true, t: [0, dur],
            desc: 'Vũng độc hình loang mép mềm (không viền), lan ra trước khi gai bật, lòng sáng hơn, tan ở cuối.',
            draw(c, t, S) { puddle(c, P.x, P.y + 4, 92, S.pseed, ease.outC(inv(0, hit + .1, t)) * (1 + .12 * inv(hit, hit + .4, t)), 1 - inv(dur - .45, dur, t)); } },
          { id: 'crown', name: 'Gai sau', role: 'Thân', blend: 'normal', t: [hit, hit + .9],
            desc: 'Hàng gai chính: 9 gai, giữa cao ngả dần ra ngoài, chân cong mềm, đầu nhọn, vài ngạnh phụ; hai tông chồng nhau (gai ngoài đậm, gai trong sáng) và chấm đốm tối. Bật từ giữa ra ngoài, đứng, rồi thon và thụt xuống.',
            draw(c, t, S) { S._crown = drawCrown(c, S.back, t, hit); } },
          { id: 'front', name: 'Gai trước', role: 'Phụ', blend: 'normal', t: [hit, hit + .9],
            desc: 'Hàng gai thấp ở phía trước (6 gai, bằng một nửa), bật trễ hơn một chút, che chân hàng sau.',
            draw(c, t, S) { drawCrown(c, S.front, t, hit + .03, .5); } },
          { id: 'glow', name: 'Quầng độc', role: 'Quầng sáng', blend: 'add', t: [hit, hit + .9],
            desc: 'Chính hàng gai làm nhòe (xanh chanh gần), cộng sáng, tắt dần khi gai thụt xuống.',
            draw(c, t, S) { const o = S._crown; if (!o) return; soft(c, o, PZ.glow, .38 * (1 - inv(hit + .45, hit + .9, t)), 14); } },
          { id: 'drops', name: 'Giọt độc', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Giọt hình giọt lệ (đầu tròn, đuôi theo hướng bay) bắn ra từ các đầu gai, rơi theo trọng lực và loang thành vệt nhỏ khi chạm vũng.',
            draw(c, t, S) { drawDrops(c, S.drops, t); } },
        ],
      });
    }

    /* ---- 2. Độc: vũng sủi đầu lâu ---- */
    {
      const hit = .35, dur = 2.8;
      ELEMENTS.push({
        id: 'poison_pool', name: 'Vũng độc sủi', title: 'Vũng độc sủi bọt, đầu lâu trồi lên (theo phác thảo)', dur, hit, pal, accent: PZ.light,
        shape: 'Theo phác thảo vũng độc: vũng loang mép mềm có vài vũng con quanh mép, bọt tròn trong mờ phình lên rồi vỡ thành giọt và gợn tròn; một đầu lâu trồi lên từ giữa vũng rồi chìm lại; hai làn khói độc hình lưỡi lửa uốn chữ S bốc lên từ vũng; vài đầu lâu nhỏ mờ bay lên rồi tan; bào tử sáng lơ lửng.',
        colour: 'Một họ xanh độc, không tím, không viền tối: vũng xanh rêu trong mờ chuyển mượt, lòng sáng hơn; bọt xanh lá trong mờ có chấm sáng trắng xanh; đầu lâu trắng xanh ở đỉnh chuyển xuống xanh lá, hốc mắt xanh rêu đậm; khói độc xanh lá nhạt dần lên ngọn; quầng xanh chanh là chính hình làm nhòe.',
        timing: 'Vũng loang trong 0,4 s có vượt quá. Đầu lâu giữa trồi lên trong 0,5 s, nhấp nhô, chìm lại ở cuối. Bọt phình 0,3 đến 0,6 s lệch nhịp rồi vỡ. Khói độc mọc lên 0,5 s, lắc theo nhiễu, rồi đứt và tan. Đầu lâu nhỏ bay lên 0,9 s, lắc ngang, tan dần.',
        shake: () => 0,
        build(seed) {
          const r = rng(seed + 313);
          return {
            pseed: r.r(0, 50),
            subs: arr(4, i => { const a = i / 4 * TAU + r.r(-.4, .4); return { a, R: r.r(80, 96), r: r.r(9, 16), seed: r.r(0, 50) }; }),
            bubbles: arr(13, () => { const [x, y] = gp(r.r(0, TAU), r.r(8, 62)); return { x, y: y + 2, t0: hit + r.r(.1, 2), grow: r.r(.3, .6), s: r() < .15 ? r.r(10, 14) : r.r(3.5, 8), drops: arr(4, () => ({ a: r.r(Math.PI * 1.1, Math.PI * 1.9), v: r.r(50, 100) })) }; }),
            wisps: arr(2, i => ({ x: P.x + (i ? 26 : -30) + r.r(-6, 6), t0: hit + .15 + i * .5 + r.r(0, .2), life: r.r(1.3, 1.7), h: r.r(110, 150), w: r.r(14, 20), ph: r.r(0, 9), side: i ? 1 : -1 })),
            ghosts: arr(4, i => ({ x: P.x + r.r(-55, 55), t0: hit + .35 + i * .42 + r.r(0, .15), life: r.r(.9, 1.2), s: r.r(6, 10), up: r.r(70, 110), ph: r.r(0, 9) })),
            motes: arr(16, () => ({ x: P.x + r.r(-80, 80), y: P.y - r.r(0, 30), t0: hit + r.r(0, 1.8), life: r.r(.8, 1.4), s: r.r(1.2, 2.6), ph: r.r(0, 9) })),
          };
        },
        layers: [
          { id: 'pool', name: 'Vũng độc', role: 'Vết đất', blend: 'normal', back: true, t: [0, dur],
            desc: 'Vũng loang mép mềm, hai tông chồng nhau (ngoài xanh rêu, lòng sáng hơn), không viền; bốn vũng con quanh mép.',
            draw(c, t, S) {
              const g = ease.outBack(inv(0, hit + .05, t), 1.3), a = 1 - inv(dur - .45, dur, t);
              S._pool = puddle(c, P.x, P.y + 2, 84, S.pseed, g, a);
              for (const s of S.subs) { const [x, y] = gp(s.a, s.R * g); puddle(c, x, y + 2, s.r, s.seed, ease.outC(inv(hit - .1, hit + .3, t)), a); }
            } },
          { id: 'ripples', name: 'Gợn tròn', role: 'Phụ', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Gợn tròn mảnh màu xanh chanh lan ra từ chỗ bọt vỡ, mờ dần.',
            draw(c, t, S) {
              for (const b of S.bubbles) { const a = t - b.t0 - b.grow; if (a < 0 || a > .6) continue; const u = a / .6; ring(c, b.x, b.y, b.s * (1 + 3 * ease.outC(u)), 1.4, rgba(PZ.light, .55 * (1 - u))); }
            } },
          { id: 'glow', name: 'Lân quang', role: 'Quầng sáng', blend: 'add', t: [0, dur],
            desc: 'Vũng làm nhòe thành ánh xanh âm ỉ, nhịp đập theo nhiễu.',
            draw(c, t, S) { if (S._pool) soft(c, S._pool, PZ.glow, .32 * (.75 + .3 * n2(t * 2, 3)) * (1 - inv(dur - .5, dur, t)), 26); } },
          { id: 'skull', name: 'Đầu lâu trồi', role: 'Thân', blend: 'normal', t: [hit, dur - .2],
            desc: 'Đầu lâu to trồi lên từ giữa vũng (phần dưới mặt vũng bị che), nhấp nhô theo nhiễu, cuối cùng chìm lại.',
            draw(c, t, S) {
              const up = ease.outBack(inv(hit + .05, hit + .55, t), 1.4) * (1 - ease.inQ(inv(dur - .75, dur - .25, t)));
              if (up <= 0) return;
              const s = 15, y = P.y + 12 - up * 30 + 2.5 * n2(t * 1.8, 7);
              c.save(); c.beginPath(); c.rect(0, 0, W, P.y - 1); c.clip();
              skull(c, P.x - 36, y, s, 1, -.12 + .08 * n2(t * 1.2, 2), .55); c.restore();
            } },
          { id: 'bubbles', name: 'Bọt sủi', role: 'Phụ', blend: 'normal', t: [hit, dur],
            desc: 'Bọt tròn trong mờ (không viền) phình lên lệch nhịp, có chấm sáng; vài bọt to. Vỡ thành 4 giọt nhỏ bắn lên rồi rơi.',
            draw(c, t, S) {
              for (const b of S.bubbles) {
                const a = t - b.t0; if (a < 0) continue;
                if (a < b.grow) {
                  const rr = b.s * ease.outQ(a / b.grow), p = new Path2D(); p.ellipse(b.x, b.y - rr * .8, rr, rr * .92, 0, 0, TAU);
                  c.fillStyle = grad(c, 0, b.y - rr * 1.8, 0, b.y, [[0, PZ.light, .5], [1, PZ.mid, .6]]); c.fill(p);
                  c.fillStyle = rgba(PZ.pale, .85); c.beginPath(); c.ellipse(b.x - rr * .35, b.y - rr * 1.2, rr * .26, rr * .18, -.5, 0, TAU); c.fill();
                } else {
                  const d = a - b.grow; if (d > .4) continue;
                  for (const q of b.drops) drop(c, b.x + Math.cos(q.a) * q.v * d, b.y - b.s + Math.sin(q.a) * q.v * d + 450 * d * d, Math.cos(q.a) * q.v, Math.sin(q.a) * q.v + 900 * d, 1.6, 1 - d / .4);
                }
              }
            } },
          { id: 'wisps', name: 'Khói độc', role: 'Khói', blend: 'normal', t: [hit, dur],
            desc: 'Hai làn khói hình lưỡi lửa uốn chữ S: chân dày bám vũng, ngọn nhọn, lắc theo nhiễu; mọc lên rồi đứt chân, trôi lên và tan. Xanh lá ở chân nhạt dần lên ngọn.',
            draw(c, t, S) {
              for (const w of S.wisps) {
                const a = t - w.t0; if (a < 0 || a > w.life) continue;
                const u = a / w.life, grow = ease.outC(Math.min(1, a / .5)), lift = ease.inQ(inv(.55, 1, u)) * 60, fade = 1 - inv(.6, 1, u);
                const n = 16, cl = arr(n, i => { const v = i / (n - 1), y = P.y - 4 - lift - v * w.h * grow; return [w.x + w.side * 8 * v + Math.sin(v * 5 + t * 3 + w.ph) * 12 * v + 10 * n2(v * 2 + t, w.ph), y]; });
                const base = 1 - inv(.5, .8, u);   // the foot thins and breaks off
                const ws = cl.map((_, i) => { const v = i / (n - 1); return w.w * Math.sin(Math.PI * Math.min(1, (v + .08 * base) / 1.08) ** .8) * (v < .15 ? lerp(base, 1, v / .15) : 1) * (1 - v * .4) + .3; });
                const p = ribbonPath(cl, ws), y0 = cl[0][1], y1 = cl[n - 1][1];
                soft(c, p, PZ.glow, .35 * fade, 12);
                c.fillStyle = grad(c, 0, y0, 0, y1, [[0, PZ.mid, .8 * fade], [.55, PZ.body, .6 * fade], [1, PZ.light, 0]]); c.fill(p);
              }
            } },
          { id: 'ghosts', name: 'Đầu lâu bay', role: 'Tan biến', blend: 'normal', t: [hit, dur],
            desc: 'Đầu lâu nhỏ mờ bay lên từ vũng, lắc ngang, to dần một chút rồi tan.',
            draw(c, t, S) {
              for (const g of S.ghosts) { const a = t - g.t0; if (a < 0 || a > g.life) continue; const u = a / g.life;
                skull(c, g.x + 8 * Math.sin(u * 5 + g.ph), P.y - 18 - g.up * ease.outC(u), g.s * (.6 + .5 * u), .85 * Math.min(1, u / .15) * (1 - u) ** .8, .2 * Math.sin(u * 4 + g.ph), .5); }
            } },
          { id: 'motes', name: 'Bào tử', role: 'Hạt', blend: 'add', t: [hit, dur],
            desc: 'Chấm sáng xanh chanh trôi lên lơ lửng, nhấp nháy theo nhiễu.',
            draw(c, t, S) { for (const m of S.motes) { const a = t - m.t0; if (a < 0 || a > m.life) continue; const u = a / m.life; glow(c, m.x + 6 * Math.sin(a * 3 + m.ph), m.y - 50 * u, m.s * 3, col(pal, .85), .7 * Math.sin(Math.PI * u) * clamp(.6 + .5 * n2(t * 3, m.ph), 0, 1)); } } },
        ],
      });
    }

    /* ---- 3. Độc: đầu lâu bay ---- */
    {
      const dur = 1.7, t0 = .05, fl = .6, hit = t0 + fl, A = [30, 250], B = [P.x - 6, P.y - 42], LAG = .016, NT = 14;
      const path = u => { const x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u) - Math.sin(Math.PI * u) * 28; return [x, y]; };
      const pathAng = u => { const a = path(Math.max(0, u - .01)), b = path(Math.min(1, u + .01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      const uAt = t => clamp((t - t0) / fl, 0, 1);
      ELEMENTS.push({
        id: 'poison_skull', name: 'Đầu lâu độc', title: 'Đầu lâu độc bay tới, kéo lưỡi lửa và khói (theo phác thảo)', dur, hit, pal, accent: PZ.light,
        shape: 'Theo phác thảo đầu lâu bay: đầu lâu sáng ở đầu, phía sau là các lưỡi lửa độc dài nhọn uốn lượn theo đường bay (lưỡi sau sẫm, lưỡi trước sáng) và một dải khói xanh đen mềm kéo dài phía sau. Trúng mục tiêu thì vỡ thành hình sao gai độc, giọt độc rơi xuống thành vũng nhỏ, khói độc tỏa.',
        colour: 'Một họ xanh độc, không tím, không viền tối: đầu lâu trắng xanh chuyển xuống xanh lá, hốc mắt xanh rêu; lưỡi lửa chuyển mượt dọc chiều dài từ xanh chanh ở gốc sang xanh lá rồi trong suốt ở ngọn; khói xanh đen #173f2a mềm; quầng xanh chanh là chính hình làm nhòe.',
        timing: 'Bay ' + fl.toFixed(1).replace('.', ',') + ' s theo vòng cung nhẹ, đầu lâu lắc nhẹ, lưỡi lửa đi sau đầu mỗi khúc 0,016 s nên uốn theo đường bay. Trúng ở ' + hit.toFixed(2).replace('.', ',') + ' s: sao gai bung 0,08 s rồi thu và tan 0,3 s, giọt rơi, vũng nhỏ tan dần; khói còn trôi và tan trong 0,6 s.',
        shake: t => 3 * decay(t, hit, .18),
        build(seed) {
          const r = rng(seed + 501);
          return {
            tongues: arr(5, i => ({ side: (i % 2 ? 1 : -1) * (.2 + .22 * Math.floor(i / 2)), amp: r.r(6, 13), ph: r.r(0, 9), len: r.r(.75, 1.15), w: r.r(.75, 1.05), back: i >= 3 })),
            splat: arr(8, i => ({ a: i / 8 * TAU + r.r(-.2, .2), L: r.r(34, 58) * (i % 2 ? .7 : 1), w: r.r(.5, .7) })),
            drops: arr(12, () => { const an = r.r(-Math.PI, 0) + r.r(-.3, .3), v = r.r(120, 300); return { t0: hit + r.r(0, .04), x: B[0], y: B[1], vx: Math.cos(an) * v + 60, vy: Math.sin(an) * v, r: r.r(2, 4), gy: P.y + r.r(-4, 14) }; }),
            puffs: arr(8, () => ({ t0: hit + r.r(0, .1), a: r.r(0, TAU), v: r.r(30, 70), r: r.r(12, 20) })),
            pseed: r.r(0, 50),
          };
        },
        layers: [
          { id: 'pool', name: 'Vũng nhỏ', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Vũng độc nhỏ dưới chân mục tiêu nơi giọt rơi xuống, tan dần.',
            draw(c, t, S) { puddle(c, P.x + 4, P.y + 3, 46, S.pseed, ease.outC(inv(hit + .12, hit + .4, t)), 1 - inv(dur - .4, dur, t)); } },
          { id: 'smoke', name: 'Khói đuôi', role: 'Khói', blend: 'normal', back: true, t: [t0, dur],
            desc: 'Dải khói xanh đen mềm kéo dài sau đầu lâu: chính đường bay làm nhòe, nở to và trôi lên chậm rồi tan.',
            draw(c, t, S) {
              const p = new Path2D(), u1 = uAt(t), uS = uAt(t - .3), fadeAll = 1 - inv(hit + .1, hit + .7, t);
              if (fadeAll <= 0) return;
              const n = 14;
              for (let i = 0; i <= n; i++) {
                const u = lerp(uS, u1, i / n), [x, y] = path(u), age = (u1 - u) * fl, rr = 6 + 22 * age / .3;
                p.moveTo(x + rr, y - age * 25); p.ellipse(x, y - age * 25, rr, rr * .7, 0, 0, TAU);
              }
              soft(c, p, PZ.smoke, .75 * fadeAll, 14);
            } },
          { id: 'tongues', name: 'Lưỡi lửa độc', role: 'Thân', blend: 'normal', t: [t0, hit],
            desc: 'Năm lưỡi lửa dài nhọn mọc từ sau đầu lâu: mỗi khúc đi sau khúc trước 0,016 s trên đường bay và lắc ngang theo sóng, nên lưỡi uốn lượn theo vòng cung. Lưỡi sau sẫm hơn, lưỡi trước sáng; mỗi lưỡi chuyển màu từ gốc ra ngọn và trong suốt ở ngọn.',
            draw(c, t, S) {
              if (t >= hit || t < t0) { S._fl = null; return; }
              const all = new Path2D(), R = 14;
              const order = S.tongues.slice().sort((a, b) => (b.back ? 1 : 0) - (a.back ? 1 : 0));
              for (const g of order) {
                const cl = [], ws = [];
                for (let k = 0; k <= NT; k++) {
                  const tk = t - k * LAG * g.len; const u = uAt(tk); const [x, y] = path(u), an = pathAng(u), nx = -Math.sin(an), ny = Math.cos(an), q = k / NT;
                  const off = (g.side * R * .9) * (1 - q * .3) + Math.sin(t * 14 - k * .55 + g.ph) * g.amp * q;
                  cl.push([x + nx * off, y + ny * off]); ws.push(R * 1.2 * g.w * (1 - q) ** 1.1 + .2);
                  if (tk < t0) break;
                }
                if (cl.length < 3) continue;
                const p = ribbonPath(cl, ws), h = cl[0], e = cl[cl.length - 1];
                all.addPath(p);
                c.fillStyle = grad(c, h[0], h[1], e[0], e[1], g.back ? [[0, PZ.mid, .95], [.5, PZ.dark, .75], [1, PZ.deep, 0]] : [[0, PZ.light, 1], [.45, PZ.body, .85], [1, PZ.mid, 0]]);
                c.fill(p);
              }
              S._fl = all;
            } },
          { id: 'skull', name: 'Đầu lâu', role: 'Lõi', blend: 'normal', t: [t0, hit],
            desc: 'Đầu lâu sáng ở đầu, nghiêng theo hướng bay và lắc nhẹ; cỡ nở ra trong 0,08 s đầu.',
            draw(c, t, S) { if (t >= hit) return; const u = uAt(t), [x, y] = path(u); skull(c, x, y, 15 * ease.outBack(inv(t0, t0 + .08, t), 1.5), 1, pathAng(u) * .5 + .08 * Math.sin(t * 9), .5); } },
          { id: 'splat', name: 'Sao gai độc', role: 'Va chạm', blend: 'normal', t: [hit, hit + .4],
            desc: 'Lúc trúng: hình sao gai độc bung quanh chỗ trúng (9 gai dài ngắn khác nhau, chân cong mềm, đầu nhọn), hai tông chồng nhau, rồi thu và tan; một đầu lâu nhỏ mờ hiện trong lòng sao.',
            draw(c, t, S) {
              const a = t - hit; if (a < 0 || a > .4) { S._sp = null; return; }
              const g = ease.outBack(Math.min(1, a / .08), 1.6) * (1 - ease.inQ(inv(.12, .4, a))), fade = 1 - inv(.25, .4, a);
              const mk = k => { const pts = [], sharp = new Set();
                S.splat.forEach((s, i) => { const a0 = s.a - s.w / 2, a1 = s.a + s.w / 2;
                  pts.push([B[0] + Math.cos(a0) * 20 * g * k, B[1] + Math.sin(a0) * 20 * g * k]);
                  sharp.add(pts.length); pts.push([B[0] + Math.cos(s.a) * s.L * g * k, B[1] + Math.sin(s.a) * s.L * g * k]);
                  pts.push([B[0] + Math.cos(a1) * 20 * g * k, B[1] + Math.sin(a1) * 20 * g * k]); });
                return smoothPath(pts, sharp); };
              const o = mk(1), i2 = mk(.6); S._sp = o;
              c.fillStyle = grad(c, 0, B[1] + 40, 0, B[1] - 40, [[0, PZ.dark, fade], [1, PZ.body, fade]]); c.fill(o);
              c.fillStyle = grad(c, 0, B[1] + 25, 0, B[1] - 25, [[0, PZ.body, fade], [1, PZ.pale, fade]]); c.fill(i2);
              skull(c, B[0], B[1], 11 * g, .85 * fade, 0, 0);
            } },
          { id: 'glow', name: 'Quầng', role: 'Quầng sáng', blend: 'add', t: [t0, hit + .35],
            desc: 'Đầu lâu và lưỡi lửa làm nhòe thành quầng xanh chanh.',
            draw(c, t, S) { if (S._fl && t < hit) soft(c, S._fl, PZ.glow, .7, 14); if (t >= hit && S._sp) soft(c, S._sp, PZ.glow, .9 * (1 - inv(hit, hit + .35, t)), 16); } },
          { id: 'puffs', name: 'Khói vỡ', role: 'Tan biến', blend: 'normal', t: [hit, dur],
            desc: 'Cụm khói độc xanh mềm tỏa ra quanh chỗ trúng, nở to, trôi lên và tan.',
            draw(c, t, S) {
              const p = new Path2D(); let amax = 0;
              for (const q of S.puffs) { const a = t - q.t0; if (a < 0 || a > .8) continue; const u = a / .8, rr = q.r * (1 + 1.2 * ease.outC(u)), x = B[0] + Math.cos(q.a) * q.v * ease.outC(u), y = B[1] + Math.sin(q.a) * q.v * .6 * ease.outC(u) - 30 * u;
                p.moveTo(x + rr, y); p.ellipse(x, y, rr, rr * .8, 0, 0, TAU); amax = Math.max(amax, 1 - u); }
              if (amax > 0) { soft(c, p, PZ.mid, .55 * amax, 12); soft(c, p, PZ.smoke, .4 * amax, 22); }
            } },
          { id: 'drops', name: 'Giọt độc', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Giọt hình giọt lệ văng ra từ chỗ trúng, rơi xuống đất thành vệt nhỏ.',
            draw(c, t, S) { drawDrops(c, S.drops, t, 900); } },
        ],
      });
    }
  }

  /* ============================ LIGHT ============================ */
  {
    const hit = .6, dur = 2.2;
    const pal = ['#5a3a08', '#a8680f', '#e0a024', '#f7c84a', '#ffe485', '#fff6cc', '#ffffff'];
    const cool = '#8fd0ff';
    const bw = t => {
      if (t < hit) return 3 * inv(hit - .1, hit, t);
      if (t < hit + .09) return lerp(3, 96, ease.outE(inv(hit, hit + .09, t)));
      if (t < hit + .4) return lerp(96, 60, ease.outQ(inv(hit + .09, hit + .4, t)));
      return lerp(60, 0, ease.inQ(inv(hit + .7, hit + 1.05, t)));
    };
    ELEMENTS.push({
      id: 'light', name: 'Ánh sáng', title: 'Cột sáng thánh', dur, hit, pal, accent: '#f7c84a',
      shape: 'Hình học sạch: thẳng đứng, đối xứng, vòng tròn, tia toả. Không có hạt bẩn hay khói tối: ánh sáng phải "sạch".',
      colour: 'Vàng kim chuyển sang trắng, gần như mọi lớp cộng màu. Một viền xanh lạnh rất nhẹ ở mép cột (màu bổ sung) làm vàng nổi hơn. Không trộn khói tối vào.',
      timing: 'Báo trước 0,6 s (vòng phép vẽ dần trên đất, tia nhỏ rơi xuống), cột sáng đập xuống trong 0,09 s, thu hẹp rồi tắt mềm, hạt sáng bay lên rất chậm.',
      shake: t => 2 * decay(t, hit, .15),
      build(seed) {
        const r = rng(seed);
        return {
          drops: arr(9, () => ({ x: P.x + r.r(-60, 60), t0: r.r(hit - .32, hit - .12) })),
          rays: arr(9, i => ({ a: -Math.PI / 2 + (i - 4) / 4 * 1.05 + r.r(-.06, .06), L: r.r(200, 280), w: r.r(10, 20) })),
          motes: arr(34, () => ({ x: P.x + r.r(-55, 55), y: P.y - r.r(0, 160), t0: hit + r.r(0, .9), vy: r.r(25, 60), ph: r.r(0, 9), s: r.r(3, 6) })),
          dash: arr(10, () => ({ x: r.r(-.7, .7), ph: r.r(0, 1), L: r.r(30, 70) })),
        };
      },
      layers: [
        {
          id: 'sigil', name: 'Vòng phép', role: 'Báo trước', blend: 'add', back: true, t: [.02, dur - .15],
          desc: 'Vòng tròn hình học vẽ dần trên mặt đất (vòng ngoài, vòng trong, khấc, sao sáu cánh), sáng bừng khi cột đập xuống rồi tắt.',
          draw(c, t) {
            const p = ease.outC(inv(.02, hit - .05, t)), a = (.55 + .45 * decay(t, hit, .7)) * (1 - inv(dur - .5, dur - .15, t));
            const R = 92, rot = t * .6;
            c.strokeStyle = ramp(pal, .8, a); c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(P.x, P.y, R, R * K, 0, -Math.PI / 2, -Math.PI / 2 + TAU * p); c.stroke();
            c.lineWidth = 1.5; c.beginPath(); c.ellipse(P.x, P.y, R * .74, R * .74 * K, 0, Math.PI / 2, Math.PI / 2 + TAU * p); c.stroke();
            for (let i = 0; i < 16; i++) { const an = i / 16 * TAU + rot; if (i / 16 > p) break; const q0 = gp(an, R * .78), q1 = gp(an, R * (i % 4 ? .88 : .96)); c.beginPath(); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); c.stroke(); }
            const hx = inv(.5, 1, p);
            if (hx > 0) {
              c.strokeStyle = ramp(pal, .9, a * hx); c.lineWidth = 1.6;
              for (const o of [0, Math.PI / 3]) { poly(c, arr(3, k => gp(-rot + o + k / 3 * TAU, R * .7))); c.stroke(); }
            }
            glow(c, P.x, P.y, R, col(pal, .7), .25 * a);
          },
        },
        {
          id: 'drops', name: 'Tia rơi xuống', role: 'Báo trước', blend: 'add', t: [hit - .32, hit],
          desc: 'Vài tia mảnh rơi từ trời xuống vòng phép ngay trước khi đánh: mắt được kéo theo hướng của đòn.',
          draw(c, t, S) {
            for (const p of S.drops) {
              const u = inv(p.t0, p.t0 + .14, t); if (u <= 0 || u >= 1) continue;
              const y = lerp(-20, P.y, ease.inQ(u)); c.fillStyle = ramp(pal, .95, .9); taper(c, [[p.x, y - 80], [p.x, y]], 0, 1.5, 2.5);
            }
          },
        },
        {
          id: 'godrays', name: 'Tia toả', role: 'Phụ', blend: 'add', back: true, t: [hit, hit + .95],
          desc: 'Các tia rộng mờ toả hình quạt lên trời, xoay rất chậm: tạo uy nghi phía sau cột.',
          draw(c, t, S) {
            const a = env(t, hit, hit + .95, .06, .5);
            for (const q of S.rays) {
              const an = q.a + Math.sin(t * .8) * .05, ex = P.x + Math.cos(an) * q.L, ey = P.y - 20 + Math.sin(an) * q.L, nx = -Math.sin(an) * q.w, ny = Math.cos(an) * q.w;
              const g = c.createLinearGradient(P.x, P.y - 20, ex, ey); g.addColorStop(0, ramp(pal, .8, .28 * a)); g.addColorStop(1, ramp(pal, .8, 0));
              c.fillStyle = g; poly(c, [[P.x, P.y - 20], [ex + nx, ey + ny], [ex - nx, ey - ny]]); c.fill();
            }
          },
        },
        {
          id: 'body', name: 'Mép vàng', role: 'Thân', blend: 'normal', t: [hit, hit + 1.05],
          desc: 'Hai dải vàng vẽ thường ở mép cột: cộng màu trên nền sáng sẽ thành trắng và mất màu, dải này giữ màu vàng trên mọi nền.',
          draw(c, t) {
            const w = bw(t); if (w < 2) return;
            const g = c.createLinearGradient(P.x - w * .95, 0, P.x + w * .95, 0);
            g.addColorStop(0, ramp(pal, .45, 0)); g.addColorStop(.18, ramp(pal, .5, .5)); g.addColorStop(.34, ramp(pal, .6, 0)); g.addColorStop(.66, ramp(pal, .6, 0)); g.addColorStop(.82, ramp(pal, .5, .5)); g.addColorStop(1, ramp(pal, .45, 0));
            c.fillStyle = g; c.fillRect(P.x - w * .95, -20, w * 1.9, P.y + 20);
          },
        },
        {
          id: 'beam', name: 'Cột sáng', role: 'Thân', blend: 'add', t: [hit - .1, hit + 1.05],
          desc: 'Thân chính: cột đứng mép mềm, vàng ra trắng vào trong. Mảnh như sợi chỉ, đập xuống rộng 96 px trong 0,09 s, thu về 60 rồi tắt.',
          draw(c, t, S) {
            const w = bw(t); if (w < .3) return;
            const g = c.createLinearGradient(P.x - w * .8, 0, P.x + w * .8, 0);
            g.addColorStop(0, ramp(pal, .5, 0)); g.addColorStop(.25, ramp(pal, .55, .35)); g.addColorStop(.5, ramp(pal, .82, .75)); g.addColorStop(.75, ramp(pal, .55, .35)); g.addColorStop(1, ramp(pal, .5, 0));
            c.fillStyle = g; c.fillRect(P.x - w * .8, -20, w * 1.6, P.y + 20);
            c.fillStyle = ramp(pal, .8, .6); ellipse(c, P.x, P.y, w * .8, w * .8 * K); c.fill();
            for (const d of S.dash) { const y = ((t * 1.6 + d.ph) % 1) * (P.y + 60) - 60; c.fillStyle = rgba(pal[6], .55); c.fillRect(P.x + d.x * w * .7 - .75, y, 1.5, d.L); }
          },
        },
        {
          id: 'core', name: 'Lõi trắng', role: 'Lõi', blend: 'add', t: [hit - .1, hit + 1.05],
          desc: 'Dải trắng hẹp ở giữa cột và đốm trắng nơi cột chạm đất: giá trị sáng nhất.',
          draw(c, t) {
            const w = bw(t); if (w < .3) return;
            c.fillStyle = rgba(pal[6], .95); c.fillRect(P.x - w * .14, -20, w * .28, P.y + 20);
            glow(c, P.x, P.y, w * .9, a => rgba(pal[6], a), .9);
          },
        },
        {
          id: 'cool', name: 'Viền lạnh', role: 'Quầng sáng', blend: 'add', t: [hit, hit + 1.05],
          desc: 'Viền xanh lạnh mảnh ở hai mép cột: màu bổ sung làm vàng trông ấm và sáng hơn.',
          draw(c, t) {
            const w = bw(t); if (w < 2) return;
            c.fillStyle = rgba(cool, .3); c.fillRect(P.x - w * .9, -20, 2, P.y + 20); c.fillRect(P.x + w * .9 - 2, -20, 2, P.y + 20);
            glow(c, P.x, P.y, w * 1.6, a => rgba(cool, a), .12);
          },
        },
        {
          id: 'flare', name: 'Lóa', role: 'Chớp', blend: 'add', t: [hit, hit + .22],
          desc: 'Quầng lớn, vệt lóa ngang dài và sao bốn cánh ở điểm chạm: khoảnh khắc chói nhất.',
          draw(c, t) {
            const u = inv(hit, hit + .22, t), a = 1 - ease.outQ(u);
            glow(c, P.x, P.y - 10, 150, col(pal, .9), .7 * a);
            c.fillStyle = rgba(pal[6], .8 * a); ellipse(c, P.x, P.y - 10, 220 * (.5 + .5 * u), 4 * a + .5); c.fill();
            c.fillStyle = rgba(pal[6], a); star(c, P.x, P.y - 10, 60 * (1 - u * .5), .08);
          },
        },
        {
          id: 'rings', name: 'Sóng thánh', role: 'Phụ', blend: 'add', t: [hit, hit + .8],
          desc: 'Hai vòng mảnh, sạch lan trên mặt đất cách nhau 0,1 s.',
          draw(c, t) {
            for (let i = 0; i < 2; i++) { const u = inv(hit + i * .1, hit + i * .1 + .6, t); if (u <= 0 || u >= 1) continue; ring(c, P.x, P.y, 30 + (150 - i * 30) * ease.outC(u), 2.5 * (1 - u) + .5, ramp(pal, .95, 1 - u)); }
          },
        },
        {
          id: 'motes', name: 'Hạt sáng', role: 'Hạt', blend: 'add', t: [hit, dur],
          desc: 'Sao nhỏ bốn cánh bay lên chậm và nhấp nháy: kết thúc êm, nhẹ.',
          draw(c, t, S) {
            for (const p of S.motes) {
              const a = age(t, p); if (a < 0) continue;
              const al = Math.min(a * 3, 1) * (1 - inv(dur - .5, dur, t)), tw = .5 + .5 * Math.sin(t * 12 + p.ph);
              const x = p.x + Math.sin(t * 2 + p.ph) * 6, y = p.y - p.vy * a;
              c.fillStyle = ramp(pal, .95, al * tw); star(c, x, y, p.s * (.6 + .4 * tw), .2);
              glow(c, x, y, p.s * 2, col(pal, .8), .4 * al);
            }
          },
        },
      ],
    });
  }

  /* ============================ SHADOW ============================ */
  {
    const hit = .65, dur = 2.3, RT = dur - .75;
    const pal = ['#020104', '#0b0614', '#1a0c2e', '#341458', '#6a2ca8', '#a865ea', '#e8cdff'];
    // body: near-black ink with faint violet veins; its silhouette carries a hot violet rim
    const LINK = lut([[.06, '#6a2ca8', 0], [.11, '#8f4fd4', .9], [.2, '#d9b6ff', 1], [.3, '#3a1666', 1], [.38, '#0b0614', .97], [.55, '#1d0c33', .97], [.72, '#3a1666', .97]], .025);
    const LRIM = lut([[.08, '#6a2ca8', 0], [.14, '#a865ea', .7], [.22, '#f1dcff', .9], [.3, '#6a2ca8', 0]], .03);
    const LSMOKE = lut([[.12, '#0b0614', 0], [.25, '#14091f', .35], [.45, '#1a0c2e', .55], [.65, '#2b1249', .62]], .08);
    // a tendril is a chain of metaballs along a spine whose bend travels up it (noise in s - t),
    // so it writhes like a living thing instead of swaying as a sine
    function spine(p, t) {
      const g = ease.outBack(inv(p.t0, p.t0 + .28, t), 1.3) * (1 - ease.inC(inv(RT + p.dl, RT + p.dl + .45, t)));
      if (g <= 0) return null;
      const [bx, by] = gp(p.a, p.R), L = p.h * g, N = 26, out = Math.cos(p.a);
      const pts = []; let x = bx, y = by, th = 0;
      for (let j = 0; j <= N; j++) {
        const s = j / N;
        pts.push([x, y, s]);
        th = out * .55 * s + p.curl * s * s * 1.1 * g + .6 * n2(s * 1.6 - t * 1.3, p.ph) * s;
        x += Math.sin(th) * L / N; y -= Math.cos(th) * L / N;
      }
      return { pts, g };
    }
    function ink(t, S, front) {
      const bl = [];
      // pool: a few flat lumps that grow (ease in) during the wind-up and shrink at the end
      const g = ease.inQ(inv(.02, hit, t)) * (1 - ease.inQ(inv(RT, dur, t)));
      if (g > 0 && !front) for (const q of S.pool) {
        const j = 1 + .2 * n2(t * 1.5 + q.seed, q.seed);
        bl.push({ x: P.x + q.dx * g, y: P.y + 4 + q.dz * g * K, r: q.r * g * j, st: 1, sy: .2 });
      }
      // the implosion: a lumpy dark mass that swells fast, then is pulled into the centre
      const m = t < hit + .05 ? ease.outE(inv(hit - .05, hit + .05, t)) : 1 - ease.inC(inv(hit + .05, hit + .4, t));
      if (m > .01 && front) for (const q of S.mass) {
        const a = q.a + t * 2.5, rr = 22 * m * (1 + .35 * n2(t * 4, q.seed));
        bl.push({ x: P.x + Math.cos(a) * rr, y: P.y - 40 + Math.sin(a) * rr, r: q.r * m, st: 1, sy: 1 });
      }
      for (const p of S.tendrils) {
        if (t < p.t0 || (Math.sin(p.a) > 0) !== front) continue;
        const sp = spine(p, t); if (!sp) continue;
        if (front) bl.push({ x: sp.pts[0][0], y: sp.pts[0][1] + 3, r: (p.w + 9) * Math.min(sp.g * 1.5, 1), st: 1, sy: .28 });
        for (const [x, y, s] of sp.pts) {
          const r = (p.w * Math.pow(1 - s, .9) + 2.6) * (1 + .25 * n2(s * 4 - t * 2.2, p.ph + 7)) * Math.min(sp.g * 1.5, 1);
          bl.push({ x, y, r, st: 1, sy: 1 });
        }
      }
      return metaballs(P.x - 200, P.y - 230, P.x + 200, P.y + 50, 2, bl);
    }
    function shade(Gd, t) {
      return (v, i, j) => {
        if (v < .4) return v < .3 ? 0 : (v - .3) / .1 * .08;
        if (v < .95) return lerp(.1, .28, (v - .4) / .55);
        const x = Gd.x0 + i * Gd.res, y = Gd.y0 + j * Gd.res;
        const vein = Math.pow(ridge(x * .028, y * .028 + t * .9, 3), 5);
        return lerp(.3, .4 + .32 * vein, smooth(.95, 1.5, v));
      };
    }
    ELEMENTS.push({
      id: 'shadow', name: 'Bóng tối', title: 'Hố bóng tối', dur, hit, pal, accent: '#a865ea',
      shape: 'Hướng vào trong: hút, co, sụp. Vũng tối, khối sụp và xúc tu là CÙNG một trường metaball nên xúc tu mọc liền ra từ vũng như mực đặc. Mỗi xúc tu là chuỗi khối dọc một sống lưng có độ cong chạy dần lên theo nhiễu: nó quằn quại, không lắc đều.',
      colour: 'Đảo giá trị: thân gần đen với gân tím mờ (nhiễu sống lưng) trôi bên trong; viền ngoài bóng là vành tím hồng sáng (ngược sáng), có lớp cộng màu riêng cho vành để phát sáng. Khói đen tím là trường nhiễu mờ, ăn vào nền.',
      timing: 'Báo trước dài 0,65 s, tăng tốc dần (sợi bóng bị hút vào nhanh dần, vũng lớn theo ease in), khối tối nở ra rồi sụp vào tâm, xúc tu vươn lên lệch nhịp, quằn quại, rút xuống mỗi cái một lúc, vũng co lại.',
      shake: t => 4 * decay(t, hit, .25),
      build(seed) {
        const r = rng(seed);
        const tendrils = arr(7, i => ({ a: i / 7 * TAU + r.r(-.25, .25), R: r.r(40, 72), h: skew(r, 80, 175, 1.2), w: r.r(4.5, 7.5), curl: r.s() * r.r(.6, 1.2), ph: r.r(0, 9), t0: hit + .02 + r.r(0, .16), dl: r.r(0, .2) }));
        return {
          tendrils,
          pool: arr(8, () => ({ dx: r.r(-62, 62), dz: r.r(-18, 18), r: r.r(22, 30), seed: r.r(0, 40) })),
          mass: arr(6, i => ({ a: i / 6 * TAU, r: r.r(20, 30), seed: r.r(0, 40) })),
          suck: arr(22, () => ({ a: r.r(0, TAU), R: r.r(90, 175), h: r.r(0, 130), t0: r.r(0, .35), w: skew(r, 1.2, 3.8, 1.5), seed: r.r(0, 30) })),
          smoke: arr(16, () => ({ x: P.x + r.r(-55, 55), y: P.y - r.r(10, 40), vx: r.r(-15, 15), vy: -r.r(25, 50), t0: hit + r.r(.1, .95), life: r.r(.9, 1.3), r0: skew(r, 12, 22, 1.3), seed: r.r(0, 40) })),
          orbit: arr(26, () => ({ a: r.r(0, TAU), R: r.r(50, 115), h: r.r(10, 130), t0: hit + r.r(-.05, 1.2), life: r.r(.45, .85), s: skew(r, 4, 9, 1.6), turns: r.r(2, 3.6), seed: r.r(0, 20) })),
        };
      },
      layers: [
        {
          id: 'backlight', name: 'Quầng tím sau', role: 'Quầng sáng', blend: 'add', back: true, t: [.2, dur - .1],
          desc: 'Quầng tím phía SAU các khối đen, nhấp nháy theo nhiễu: vật tối chỉ đọc được khi có nền sáng hơn sau lưng (ngược sáng).',
          draw(c, t) { const a = env(t, .2, dur - .1, hit - .2, .5) * (.85 + .2 * fbm(t * 2.2, 1, 2)); glow(c, P.x, P.y - 60, 150, col(pal, .62), .5 * a); },
        },
        {
          id: 'suck', name: 'Hút vào', role: 'Báo trước', blend: 'add', t: [0, hit + .05],
          desc: 'Sợi tím xoắn về tâm, nhanh dần (ease in), mỗi sợi một độ dày và độ cao, nét tơi theo nhiễu: ngược hẳn với lửa toả ra.',
          draw(c, t, S) {
            for (const p of S.suck) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const pts = arr(10, j => { const v = clamp(ease.inC(u) - (9 - j) / 9 * (.08 + .2 * u), 0, 1), rr = p.R * (1 - v) + 4, a = p.a + v * 1.8; return [P.x + Math.cos(a) * rr, P.y - p.h * (1 - v) - 10 + Math.sin(a) * rr * .4]; });
              c.fillStyle = ramp(pal, .85, Math.min(u * 2, 1)); ribbon(c, pts, v => p.w * v, p.seed, t, .5, -.8, 2);
            }
          },
        },
        {
          id: 'inkback', name: 'Vũng và xúc tu sau', role: 'Vết đất', blend: 'normal', back: true, t: [.02, dur],
          desc: 'Vũng tối lớn dần theo ease in và các xúc tu đứng sau nhân vật (metaball, cùng cách vẽ với lớp Thân), vẽ sau nhân vật để có chiều sâu.',
          draw(c, t, S) { const Gd = memo(S, 'inkB', t, () => ink(t, S, false)); paint(c, Gd, LINK, shade(Gd, t)); paint(c, Gd, LRIM, shade(Gd, t)); },
        },
        {
          id: 'ink', name: 'Mực tối', role: 'Thân', blend: 'normal', t: [hit - .05, dur],
          desc: 'Thân chính (metaball): khối sụp nở ra rồi bị kéo vào tâm, xúc tu phía trước vươn lên từ vũng, quằn quại và rút xuống lệch nhịp. Thân gần đen có gân tím trôi, viền là vành tím hồng.',
          draw(c, t, S) { const Gd = memo(S, 'ink', t, () => ink(t, S, true)); paint(c, Gd, LINK, shade(Gd, t)); },
        },
        {
          id: 'antiflash', name: 'Chớp tối', role: 'Chớp', blend: 'normal', t: [hit, hit + .14],
          desc: 'Cả khung tối sầm trong 0,14 s: "chớp" của bóng tối là bớt sáng, không phải thêm sáng.',
          draw(c, t) { c.fillStyle = `rgba(12,2,24,${(.5 * (1 - inv(hit, hit + .14, t))).toFixed(3)})`; c.fillRect(-20, -20, W + 40, H + 40); },
        },
        {
          id: 'rim', name: 'Viền sáng', role: 'Quầng sáng', blend: 'add', t: [hit - .05, dur - .2],
          desc: 'Cộng màu lên đúng vành ngoài của mực tối phía trước (cùng trường, chỉ lấy dải mép): viền phát sáng nên bóng tối đọc được trên mọi nền.',
          draw(c, t, S) { const Gd = memo(S, 'ink', t, () => ink(t, S, true)); paint(c, Gd, LRIM, shade(Gd, t)); },
        },
        {
          id: 'smoke', name: 'Khói đen', role: 'Khói', blend: 'normal', t: [hit + .1, dur],
          desc: 'Khói đen tím là trường mật độ: các cụm khí bốc lên theo dòng nhiễu xoáy, bị nhiễu fBm ăn mòn mép, đặc và mờ hơn khói lửa: bóng tối "ăn" nền.',
          draw(c, t, S) {
            const live = [];
            for (const p of S.smoke) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const q = advect(p, a, { drag: .6, turb: 30, sc: .016 }), u = a / p.life;
              live.push([q.x, q.y, p.r0 * (1 + 1.2 * ease.outQ(u)), Math.min(u / .25, 1) * (1 - u * u)]);
            }
            if (!live.length) return;
            const Gd = field(P.x - 170, P.y - 230, P.x + 170, P.y + 10, 3, (x, y) => {
              let d = 0;
              for (const L of live) { const dx = x - L[0], dy = y - L[1], e = (dx * dx + dy * dy) / (L[2] * L[2]); if (e < 4) d += L[3] * Math.exp(-e); }
              if (d < .02) return 0;
              return d * (.45 + .8 * fbm(x * .024, y * .024 + t * .7, 4));
            });
            paint(c, Gd, LSMOKE);
          },
        },
        {
          id: 'orbit', name: 'Hạt tím', role: 'Hạt', blend: 'add', t: [hit - .05, dur],
          desc: 'Hạt sáng cỡ lệch xoáy dần vào tâm theo đường xoắn có nhiễu, mỗi hạt một số vòng và tuổi thọ: hút vào vẫn tiếp tục sau va chạm.',
          draw(c, t, S) {
            for (const p of S.orbit) {
              const u = inv(p.t0, p.t0 + p.life, t); if (u <= 0 || u >= 1) continue;
              const rr = p.R * (1 - ease.inQ(u)) * (1 + .15 * n2(u * 3, p.seed)), a = p.a + u * p.turns;
              const x = P.x + Math.cos(a) * rr, y = P.y - p.h * (1 - u) + Math.sin(a) * rr * .35, k = Math.sin(Math.PI * u);
              glow(c, x, y, p.s, col(pal, .85), .9 * k); c.fillStyle = rgba(pal[6], k); c.beginPath(); c.arc(x, y, p.s * .18, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'pinch', name: 'Méo hút', role: 'Méo', blend: 'distort', t: [hit - .1, hit + .5],
          desc: 'Nền quanh tâm bị xô méo theo nhiễu lúc khối tối sụp.',
          draw(c, t) {
            const a = env(t, hit - .1, hit + .5, .1, .3);
            V.distortRows(c, P.y - 130, P.y + 20, P.x - 120, P.x + 120, y => a * 4 * fbm(y * .06, t * 6, 2) * (1 - Math.abs(y - (P.y - 50)) / 85));
          },
        },
      ],
    });
  }

  G.VFX_ELEMENTS = ELEMENTS;
})(typeof window !== 'undefined' ? window : globalThis);
