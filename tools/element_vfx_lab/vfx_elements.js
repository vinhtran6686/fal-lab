/* Element VFX Lab: one effect per element, built as layers.
 * Read docs/tools/element_vfx_lab/element-vfx-lab-guide.md for the why of each layer.
 * Layer: { id, name, role, blend, t:[a,b], back, desc, draw(c,t,S) }
 */
(function (G) {
  'use strict';
  const V = G.VFX;
  const { P, K, W, H, env, inv, ease, lerp, clamp, rng, noise, ramp, rgba, glow, puff, ellipse, ring, taper, tongue, bolt, polyline, poly, star, ball, ballVel } = V;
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

  const ELEMENTS = [];

  /* ============================ FIRE ============================ */
  {
    const hit = .42, dur = 2.0;
    const pal = ['#4a0c06', '#9a1d0c', '#d63d18', '#f2752a', '#ffad3a', '#ffde74', '#fff8e2'];
    const smoke = '#3a2a24';
    ELEMENTS.push({
      id: 'fire', name: 'Lửa', title: 'Cột lửa bùng', dur, hit, pal, accent: '#ff8a2a',
      shape: 'Giọt nước ngược và đường cong chữ S, mọi thứ đi lên. Lưỡi lửa nhọn ở đỉnh, tách ra thành mẩu nhỏ rồi tắt.',
      colour: 'Đỏ thẫm ở rìa, cam ở giữa, vàng rồi trắng ở lõi: càng sáng càng ngả vàng. Thân vẽ thường (không cộng màu) để còn đọc được trên nền sáng; lõi, quầng và tàn lửa mới cộng màu.',
      timing: 'Báo trước 0,42 s (tàn tụ về, mặt đất ấm lên), bùng nhanh trong 0,15 s, cháy rung rinh, tắt dần từ hai bên vào giữa, khói kéo dài sau cùng.',
      shake: t => 5 * decay(t, hit, .3) ** 2,
      build(seed) {
        const r = rng(seed);
        return {
          tongues: arr(9, i => { const u = (i - 4) / 4; return { x: P.x + u * 34 + r.r(-5, 5), h: 178 * (1 - Math.abs(u) * .55) * r.r(.85, 1.1), w: r.r(15, 21) * (1 - Math.abs(u) * .3), t0: hit + Math.abs(u) * .05 + r.r(0, .03), life: r.r(.85, 1.1) * (1 - Math.abs(u) * .25), bx: u * 22 + r.r(-8, 8), ph: r.r(0, 9) }; }),
          licks: arr(13, () => ({ x: P.x + r.r(-30, 30), t0: r.r(hit + .1, hit + .95), y0: r.r(70, 135), w: r.r(6, 11), h: r.r(22, 40), vy: r.r(110, 170), life: r.r(.3, .5), ph: r.r(0, 9) })),
          embers: arr(46, () => ({ x: P.x + r.r(-25, 25), y: P.y - r.r(5, 40), vx: r.r(-140, 140), vy: -r.r(120, 340), t0: hit + r.r(0, .55), life: r.r(.6, 1.3), s: r.r(1.5, 3.4) })),
          gather: arr(16, () => ({ a: r.r(0, TAU), r0: r.r(80, 150), t0: r.r(0, .15), sp: r.r(2, 4), s: r.r(2, 4) })),
          smoke: arr(12, () => ({ x: P.x + r.r(-30, 30), t0: r.r(hit + .3, hit + .95), vy: r.r(40, 75), vx: r.r(-14, 14), r0: r.r(12, 18), r1: r.r(38, 60), life: r.r(.9, 1.3), ph: r.r(0, 9) })),
        };
      },
      layers: [
        {
          id: 'scorch', name: 'Vết cháy', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Mảng đất cháy sẫm dưới chân: neo hiệu ứng xuống đất và tạo nền tối cho lửa sáng lên.',
          draw(c, t) {
            const g = ease.outC(inv(hit, hit + .25, t)), a = 1 - inv(dur - .5, dur, t);
            c.fillStyle = `rgba(22,8,4,${(.5 * a).toFixed(3)})`; ellipse(c, P.x, P.y, 78 * g, 78 * g * K); c.fill();
            c.globalCompositeOperation = 'lighter';
            glow(c, P.x, P.y, 46 * g, col(pal, .45), .45 * a * (1 - inv(hit + .3, dur - .3, t) * .6));
          },
        },
        {
          id: 'gather', name: 'Tàn tụ về', role: 'Báo trước', blend: 'add', t: [0, hit + .05],
          desc: 'Đốm tàn xoáy vào điểm nổ, mặt đất ấm dần: người chơi biết chỗ sắp cháy.',
          draw(c, t, S) {
            const u0 = inv(0, hit, t);
            glow(c, P.x, P.y - 6, 18 + 40 * u0, col(pal, .55), .55 * u0 * (1 - inv(hit, hit + .05, t)));
            for (const p of S.gather) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const rr = p.r0 * (1 - ease.inQ(u)), a = p.a + u * p.sp;
              const x = P.x + Math.cos(a) * rr, y = P.y - 30 + Math.sin(a) * rr * .55;
              glow(c, x, y, p.s * 3, col(pal, .8), Math.min(u * 3, 1));
              c.fillStyle = ramp(pal, .95, 1); c.beginPath(); c.arc(x, y, p.s * .5, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'smoke', name: 'Khói', role: 'Tan biến', blend: 'normal', back: true, t: [hit + .15, dur],
          desc: 'Khói nâu sẫm bốc lên sau lửa, độ mờ thấp, tương phản thấp: mang hiệu ứng ra đi mà không giành chú ý.',
          draw(c, t, S) {
            for (const p of S.smoke) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, x = p.x + p.vx * a + Math.sin(t * 2 + p.ph) * 6, y = P.y - 95 - p.vy * a;
              const rr = lerp(p.r0, p.r1, ease.outQ(u)), al = .55 * Math.min(u / .15, 1) * (1 - u);
              puff(c, x, y, rr, a2 => rgba(smoke, a2), al);
              puff(c, x + rr * .35, y - rr * .2, rr * .7, a2 => rgba(smoke, a2), al * .8);
            }
          },
        },
        {
          id: 'body', name: 'Thân lửa', role: 'Thân', blend: 'normal', t: [hit - .02, dur - .2],
          desc: 'Các lưỡi lửa hình giọt ngược: lớp đỏ thẫm bên ngoài, lớp cam bên trong. Lưỡi giữa cao nhất, tắt dần từ hai bên vào.',
          draw(c, t, S) {
            const shapes = [];
            for (const p of S.tongues) {
              const u = (t - p.t0) / p.life; if (u < 0 || u > 1) continue;
              const hf = (u < .18 ? ease.outBack(u / .18, 1.6) : 1 - ease.inQ(inv(.5, 1, u))) * (1 + .12 * noise(t * 9 + p.ph));
              const lift = inv(.62, 1, u) * p.h * .35;
              const w = p.w * (1 - .55 * inv(.55, 1, u)), sway = noise(t * 5 + p.ph, 3) * 10;
              shapes.push([p.x, P.y - lift, w, p.h * hf, p.bx + sway, noise(t * 11 + p.ph, 5) * 5]);
            }
            for (const p of S.licks) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, s = 1 - ease.inQ(u);
              shapes.push([p.x + Math.sin(t * 8 + p.ph) * 5, P.y - p.y0 - p.vy * a + p.h * s, p.w * s, p.h * s, 0, 2]);
            }
            c.fillStyle = ramp(pal, .2, .95);
            for (const s of shapes) { tongue(c, s[0], s[1], s[2], s[3], s[4], s[5]); c.fill(); }
            c.fillStyle = ramp(pal, .5, .95);
            for (const s of shapes) { tongue(c, s[0] + s[4] * .05, s[1] - s[3] * .02, s[2] * .72, s[3] * .8, s[4] * .8, s[5] * .6); c.fill(); }
          },
        },
        {
          id: 'core', name: 'Lõi nóng', role: 'Lõi', blend: 'add', t: [hit - .02, dur - .2],
          desc: 'Phần trong cùng vàng trắng, cộng màu: điểm sáng nhất, mắt nhìn vào đây đầu tiên.',
          draw(c, t, S) {
            for (const p of S.tongues) {
              const u = (t - p.t0) / p.life; if (u < 0 || u > .95) continue;
              const hf = (u < .18 ? ease.outBack(u / .18, 1.6) : 1 - ease.inQ(inv(.4, .95, u))) * (1 + .12 * noise(t * 9 + p.ph));
              const lift = inv(.62, 1, u) * p.h * .35, sway = noise(t * 5 + p.ph, 3) * 10;
              c.fillStyle = ramp(pal, .82, .75);
              tongue(c, p.x, P.y - lift, p.w * .42 * (1 - .5 * inv(.55, 1, u)), p.h * hf * .55, (p.bx + sway) * .5, 0); c.fill();
            }
            const a = env(t, hit, hit + .9, .02, .6);
            c.fillStyle = ramp(pal, 1, .85 * a); ellipse(c, P.x, P.y - 6, 34, 11); c.fill();
          },
        },
        {
          id: 'glow', name: 'Quầng sáng', role: 'Quầng sáng', blend: 'add', t: [hit - .12, dur - .3],
          desc: 'Ánh cam lớn, mờ, rung theo nhịp lửa: lửa phát sáng nên phải soi sáng xung quanh.',
          draw(c, t) {
            const a = env(t, hit - .12, dur - .3, .14, .6), f = .82 + .18 * noise(t * 13, 2);
            glow(c, P.x, P.y - 60, 165, col(pal, .5), .5 * a * f);
          },
        },
        {
          id: 'ring', name: 'Sóng xung kích', role: 'Phụ', blend: 'add', t: [hit, hit + .4],
          desc: 'Vòng cam chạy nhanh trên mặt đất lúc bùng: cho cú nổ có lực và kích thước.',
          draw(c, t) {
            const u = inv(hit, hit + .38, t), r = 20 + 125 * ease.outC(u);
            ring(c, P.x, P.y, r, 12 * (1 - u) + 1, ramp(pal, .6, (1 - u) * .9));
            ring(c, P.x, P.y, r * .92, 3 * (1 - u) + .5, ramp(pal, .95, (1 - u)));
          },
        },
        {
          id: 'embers', name: 'Tàn lửa', role: 'Hạt', blend: 'add', t: [hit, dur],
          desc: 'Tàn nhỏ bay lên (trọng lực âm), chậm dần vì lực cản, nguội từ vàng sang đỏ rồi tắt.',
          draw(c, t, S) {
            for (const p of S.embers) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = ball(p, a, 1.4, -40), [vx, vy] = ballVel(p, a, 1.4, -40);
              const wig = Math.sin(t * 14 + p.x) * 3;
              c.fillStyle = ramp(pal, 1 - u * .75, 1 - u * u);
              taper(c, [[x + wig, y], [x + wig - vx * .04, y - vy * .04]], p.s, p.s * .7, .2);
            }
          },
        },
        {
          id: 'flash', name: 'Chớp bùng', role: 'Chớp', blend: 'add', t: [hit, hit + .14],
          desc: 'Một chớp vàng trắng rất ngắn (0,14 s) đúng khung va chạm: đánh dấu giây phút mạnh nhất.',
          draw(c, t) {
            const u = inv(hit, hit + .14, t), a = 1 - ease.outQ(u);
            glow(c, P.x, P.y - 30, 70 + 60 * u, col(pal, .95), a);
            c.fillStyle = ramp(pal, 1, a * .8); ellipse(c, P.x, P.y - 30, 150 * (.6 + .4 * u), 6 * (1 - u) + .5); c.fill();
          },
        },
        {
          id: 'haze', name: 'Hơi nóng', role: 'Méo', blend: 'distort', t: [hit, dur - .2],
          desc: 'Không khí phía trên lửa gợn sóng nhẹ: chi tiết nhỏ nhưng làm lửa có nhiệt.',
          draw(c, t) {
            const a = env(t, hit, dur - .2, .1, .5);
            V.distortRows(c, P.y - 260, P.y - 10, P.x - 110, P.x + 110,
              y => a * 2.6 * Math.sin(y * .09 - t * 16) * inv(P.y - 10, P.y - 110, y) * (1 - inv(P.y - 200, P.y - 260, y)));
          },
        },
      ],
    });
  }

  /* ============================ WATER ============================ */
  {
    const hit = .5, dur = 2.1;
    const pal = ['#061a38', '#0c3b7c', '#1670c4', '#2ea4ea', '#7fd8ff', '#d2f5ff', '#ffffff'];
    const colH = t => { const u1 = inv(hit, hit + .22, t), c2 = ease.inQ(inv(hit + .42, hit + .85, t)); return 215 * ease.outC(u1) * (1 - c2); };
    const colW = y01 => lerp(30, 14, y01) * (1 - .7 * ease.inC(inv(.75, 1, y01)));
    ELEMENTS.push({
      id: 'water', name: 'Nước', title: 'Cột nước phun', dur, hit, pal, accent: '#2ea4ea',
      shape: 'Vòng cung và đường parabol, khối tròn. Nước nặng: đi lên rồi rơi xuống theo trọng lực, giọt kéo dài theo hướng bay, chạm đất thì bắn gợn nhỏ.',
      colour: 'Xanh dương đậm ở thân, sáng dần lên xanh nhạt và trắng ở bọt và chỗ phản chiếu. Nước không tự phát sáng: thân vẽ thường, chỉ ánh phản chiếu và gợn mới cộng màu, quầng sáng rất nhẹ.',
      timing: 'Báo trước 0,5 s (gợn sóng co vào, bọt sủi), phun lên trong 0,22 s, đứng 0,2 s, đổ sụp theo trọng lực, giọt rơi lả tả, vũng nước rút dần.',
      shake: t => 3 * decay(t, hit, .2) ** 2,
      build(seed) {
        const r = rng(seed), g = 980;
        const drops = arr(52, i => {
          const top = i < 30, t0 = top ? r.r(hit + .2, hit + .5) : hit + r.r(0, .06);
          const h = colH(t0);
          const p = { t0, x: P.x + r.r(-14, 14), y: top ? P.y - h + r.r(0, 20) : P.y - r.r(5, 25), vx: top ? r.r(-170, 170) : r.r(-220, 220), vy: top ? -r.r(60, 260) : -r.r(180, 420), s: r.r(2.5, 5.5), gy: P.y + r.r(-12, 26) };
          p.land = land(p, g); return p;
        });
        return {
          g, drops,
          crown: arr(14, i => ({ a: i / 14 * TAU + r.r(-.1, .1), L: r.r(40, 64) })),
          foam: arr(16, () => ({ a: r.r(0, TAU), t0: hit + r.r(0, .3), life: r.r(.6, 1), r0: r.r(8, 12), r1: r.r(18, 28), R: r.r(18, 48) })),
          bubbles: arr(9, () => ({ a: r.r(0, TAU), R: r.r(5, 45), t0: r.r(0, hit - .2), life: r.r(.25, .4), s: r.r(2, 4.5) })),
          mist: arr(10, () => ({ x: P.x + r.r(-60, 60), y: P.y - r.r(10, 80), t0: r.r(hit + .35, hit + .8), life: r.r(.8, 1.2), vx: r.r(-20, 20), r0: r.r(14, 22) })),
        };
      },
      layers: [
        {
          id: 'puddle', name: 'Vũng nước', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vũng nước loang rồi rút: cho thấy nước có khối lượng và ở lại một chút sau cú đánh.',
          draw(c, t) {
            const g = ease.outBack(inv(hit, hit + .3, t), 1.2), sh = 1 - .45 * inv(hit + .9, dur, t), a = 1 - inv(dur - .45, dur, t);
            const rx = 82 * g * sh;
            c.fillStyle = rgba(pal[1], .55 * a); ellipse(c, P.x, P.y, rx, rx * K); c.fill();
            c.strokeStyle = rgba(pal[4], .55 * a); c.lineWidth = 2; ellipse(c, P.x, P.y - 1, rx * .96, rx * K * .92); c.stroke();
          },
        },
        {
          id: 'pre', name: 'Gợn co và bọt sủi', role: 'Báo trước', blend: 'normal', t: [0, hit],
          desc: 'Vòng gợn co vào tâm và bọt nhỏ sủi lên: báo trước mà không cần ánh sáng.',
          draw(c, t, S) {
            const k = inv(0, .15, t) * (1 - inv(hit - .05, hit, t));
            for (let i = 0; i < 3; i++) {
              const ph = (t * 1.7 + i / 3) % 1, rr = 95 * (1 - ph) + 6;
              ring(c, P.x, P.y, rr, 2, rgba(pal[4], ph * .8 * k));
            }
            for (const p of S.bubbles) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y0] = gp(p.a, p.R), y = y0 - u * 22;
              c.strokeStyle = rgba(pal[5], .9 * (1 - u * u)); c.lineWidth = 1.5;
              c.beginPath(); c.arc(x, y, p.s * (.5 + u * .6), 0, TAU); c.stroke();
              c.fillStyle = rgba(pal[6], .9 * (1 - u)); c.beginPath(); c.arc(x - p.s * .3, y - p.s * .3, p.s * .25, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'column', name: 'Cột nước', role: 'Thân', blend: 'normal', t: [hit, hit + .9],
          desc: 'Thân chính: cột thon dần, mép gợn, viền xanh đậm để đọc được trên nền sáng, dải giữa nhạt hơn cho cảm giác trong.',
          draw(c, t) {
            const h = colH(t); if (h < 2) return;
            const L = [], R = [], N = 14;
            for (let i = 0; i <= N; i++) {
              const s = i / N, y = P.y - h * s, w = colW(s) * (1 + .25 * ease.inQ(inv(hit + .42, hit + .85, t)));
              L.push([P.x - w + noise(s * 4 + t * 7, 1) * 4, y]); R.push([P.x + w + noise(s * 4 + t * 7, 2) * 4, y]);
            }
            const pts = L.concat(R.reverse());
            const g = c.createLinearGradient(0, P.y, 0, P.y - h);
            g.addColorStop(0, rgba(pal[2], .92)); g.addColorStop(1, rgba(pal[4], .92));
            c.fillStyle = g; poly(c, pts); c.fill();
            c.strokeStyle = rgba(pal[1], .9); c.lineWidth = 2.5; c.stroke();
            const cr = ease.outC(inv(hit + .1, hit + .3, t)) * (1 - inv(hit + .45, hit + .65, t));
            if (cr > 0) for (let k = -2; k <= 2; k++) {
              const an = -Math.PI / 2 + k * .5, L = (16 + 6 * (2 - Math.abs(k))) * cr, x0 = P.x + k * 3, y0 = P.y - h + 6;
              c.fillStyle = ramp(pal, .62, .92); taper(c, [[x0, y0], [x0 + Math.cos(an) * L, y0 + Math.sin(an) * L]], 7, 4, 1.5);
              c.fillStyle = ramp(pal, .9, .95); c.beginPath(); c.arc(x0 + Math.cos(an) * (L + 3), y0 + Math.sin(an) * (L + 3), 2.4, 0, TAU); c.fill();
            }
            c.fillStyle = rgba(pal[5], .35);
            taper(c, [[P.x, P.y - 4], [P.x + noise(t * 5) * 3, P.y - h * .55], [P.x, P.y - h * .95]], 16, 10, 3);
          },
        },
        {
          id: 'crown', name: 'Vương miện bắn', role: 'Phụ', blend: 'normal', t: [hit, hit + .6],
          desc: 'Vành tia nước bắn ra quanh chân cột, đầu mỗi tia có giọt sắp tách. Tia phía sau tối hơn: độ sáng tạo chiều sâu.',
          draw(c, t, S) {
            const u = inv(hit, hit + .55, t), grow = ease.outC(inv(0, .35, u)) * (1 - ease.inQ(inv(.45, 1, u)));
            const list = S.crown.slice().sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
            for (const p of list) {
              const [x, y] = gp(p.a, 30 + 14 * u), L = p.L * grow; if (L < 1) continue;
              const dx = Math.cos(p.a) * .55, l = Math.hypot(dx, 1), tx = x + dx / l * L, ty = y - L / l;
              const back = Math.sin(p.a) < 0;
              c.fillStyle = ramp(pal, back ? .42 : .62, .92);
              taper(c, [[x, y], [(x + tx) / 2 + dx * 6, (y + ty) / 2], [tx, ty]], 9, 5, 2);
              c.fillStyle = ramp(pal, back ? .7 : .85, .95); c.beginPath(); c.arc(tx + dx * 4 * u, ty - 3 * u, 2.6, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'drops', name: 'Giọt nước', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Giọt bay theo parabol, kéo dài theo vận tốc, có chấm sáng; chạm đất thì nở thành gợn nhỏ.',
          draw(c, t, S) {
            for (const p of S.drops) {
              const a = age(t, p); if (a < 0) continue;
              if (a < p.land) {
                const [x, y] = ball(p, a, 0, S.g), [vx, vy] = ballVel(p, a, 0, S.g), sp = Math.hypot(vx, vy);
                c.save(); c.translate(x, y); c.rotate(Math.atan2(vy, vx));
                c.fillStyle = ramp(pal, .68, .95); ellipse(c, 0, 0, p.s * (1 + sp * .0028), p.s * .85); c.fill();
                c.fillStyle = rgba(pal[6], .9); c.beginPath(); c.arc(p.s * .3, -p.s * .3, p.s * .3, 0, TAU); c.fill();
                c.restore();
              } else if (a < p.land + .28) {
                const u = (a - p.land) / .28, x = p.x + p.vx * p.land;
                ring(c, x, p.gy, 2 + 12 * ease.outC(u), 1.5, rgba(pal[5], 1 - u));
              }
            }
          },
        },
        {
          id: 'foam', name: 'Bọt trắng', role: 'Phụ', blend: 'normal', t: [hit, hit + 1.3],
          desc: 'Bọt trắng mềm ở chân cột: giá trị sáng nhất của nước nằm ở đây, nơi va chạm.',
          draw(c, t, S) {
            for (const p of S.foam) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = gp(p.a, p.R * (.6 + .6 * ease.outC(u)));
              puff(c, x, y - 6 - u * 10, lerp(p.r0, p.r1, ease.outQ(u)), a2 => rgba('#effbff', a2), .85 * (1 - u));
            }
          },
        },
        {
          id: 'ripples', name: 'Gợn lan', role: 'Phụ', blend: 'add', t: [hit, hit + 1.2],
          desc: 'Bốn vòng gợn lan ra nối tiếp nhau trên mặt đất: nhịp đều, mỏng dần.',
          draw(c, t) {
            for (let i = 0; i < 4; i++) {
              const t0 = hit + i * .13, u = inv(t0, t0 + .75, t); if (u <= 0 || u >= 1) continue;
              ring(c, P.x, P.y, 22 + 140 * ease.outC(u), 4 * (1 - u) + .5, ramp(pal, .9, (1 - u) * .75));
            }
          },
        },
        {
          id: 'spec', name: 'Ánh phản chiếu', role: 'Lõi', blend: 'add', t: [hit, hit + .9],
          desc: 'Vệt sáng trắng mảnh chạy dọc cột: nước đọc ra "ướt" nhờ những điểm phản chiếu này, không nhờ quầng sáng.',
          draw(c, t) {
            const h = colH(t); if (h < 10) return;
            c.fillStyle = rgba(pal[6], .8);
            const xs = [-.5, .35];
            for (const k of xs) {
              const pts = arr(8, i => { const s = .08 + i / 7 * .8; return [P.x + colW(s) * k + noise(s * 4 + t * 7, 1) * 2, P.y - h * s]; });
              taper(c, pts, .5, 2.4, .5);
            }
            const s = (t * 2.2) % 1; glow(c, P.x - colW(s) * .4, P.y - h * s, 8, a => rgba(pal[6], a), .9);
          },
        },
        {
          id: 'glow', name: 'Ánh nước', role: 'Quầng sáng', blend: 'add', t: [hit - .05, hit + 1],
          desc: 'Quầng xanh rất nhẹ: nước không phát sáng, chỉ cần một chút để tách khỏi nền tối.',
          draw(c, t) { glow(c, P.x, P.y - 70, 130, col(pal, .55), .22 * env(t, hit - .05, hit + 1, .1, .5)); },
        },
        {
          id: 'flash', name: 'Chớp nước', role: 'Chớp', blend: 'add', t: [hit, hit + .1],
          desc: 'Chớp nhỏ, nhạt, ngắn: va chạm của nước mềm hơn lửa và sét.',
          draw(c, t) { const u = inv(hit, hit + .1, t); glow(c, P.x, P.y - 20, 80, col(pal, .95), .55 * (1 - u)); },
        },
        {
          id: 'refract', name: 'Khúc xạ', role: 'Méo', blend: 'distort', t: [hit, hit + 1],
          desc: 'Mặt đất quanh chân cột gợn méo như nhìn qua lớp nước.',
          draw(c, t) {
            const a = env(t, hit, hit + 1, .05, .5);
            V.distortRows(c, P.y - 60, P.y + 45, P.x - 170, P.x + 170, y => a * 3 * Math.sin(y * .25 - t * 25) * (1 - Math.abs(y - P.y) / 60));
          },
        },
        {
          id: 'mist', name: 'Hơi nước', role: 'Tan biến', blend: 'normal', t: [hit + .35, dur],
          desc: 'Hơi nước nhạt trôi đi, độ mờ thấp: kết thúc êm.',
          draw(c, t, S) {
            for (const p of S.mist) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life;
              puff(c, p.x + p.vx * a, p.y - 18 * a, p.r0 * (1 + u), a2 => rgba('#dff4ff', a2), .28 * Math.sin(Math.PI * u));
            }
          },
        },
      ],
    });
  }

  /* ============================ ICE ============================ */
  {
    const hit = .55, dur = 2.3, TS = dur - .8;
    const pal = ['#0a1730', '#1c4a8a', '#3a86cc', '#6ec4f0', '#b8ecff', '#e8fbff', '#ffffff'];
    const spikeGeom = (p, t) => {
      const g = ease.outBack(inv(p.t0, p.t0 + .12, t), 2.2);
      const dx = Math.sin(p.ang), dy = -Math.cos(p.ang), nx = Math.cos(p.ang), ny = Math.sin(p.ang);
      const B = [p.x, p.y], T = [p.x + dx * p.h * g, p.y + dy * p.h * g];
      return { g, B, T, Lb: [p.x - nx * p.w, p.y - ny * p.w], Rb: [p.x + nx * p.w, p.y + ny * p.w], M: [p.x + nx * p.w * .18, p.y + ny * p.w * .18], dx, dy };
    };
    ELEMENTS.push({
      id: 'ice', name: 'Băng', title: 'Gai băng trồi', dur, hit, pal, accent: '#8fdcff',
      shape: 'Góc cạnh, đường thẳng, tam giác. Gai mọc "bật" ra rồi đứng im (cứng), có hai mặt sáng tối như tinh thể; cuối cùng nứt và vỡ thành mảnh.',
      colour: 'Xanh lạnh, độ bão hoà thấp ở vùng sáng: xanh đậm, xanh lam, xanh nhạt, trắng. Mặt bên trái sáng, bên phải tối, viền xanh đậm: khối đọc rõ trên mọi nền. Lấp lánh trắng là điểm nhấn.',
      timing: 'Báo trước 0,55 s (sương giá lan trên đất, hơi lạnh hút vào), gai bật lên rất nhanh 0,12 s có vượt quá rồi dừng, đứng yên lâu, nứt 0,2 s rồi vỡ vụn và tuyết rơi.',
      shake: t => 3.5 * decay(t, hit, .15) + 2.5 * decay(t, TS, .2),
      build(seed) {
        const r = rng(seed);
        const spikes = [
          { x: P.x, y: P.y + 2, ang: 0, h: 192, w: 25 },
          { x: P.x - 30, y: P.y - 10, ang: -.32, h: 130, w: 19 }, { x: P.x + 32, y: P.y - 8, ang: .36, h: 142, w: 20 },
          { x: P.x - 58, y: P.y + 4, ang: -.6, h: 92, w: 15 }, { x: P.x + 60, y: P.y + 6, ang: .62, h: 84, w: 15 },
          { x: P.x - 18, y: P.y + 16, ang: -.15, h: 62, w: 13 }, { x: P.x + 22, y: P.y + 18, ang: .22, h: 70, w: 13 },
        ].map((s, i) => Object.assign(s, { t0: hit + [0, .03, .035, .07, .075, .1, .11][i], seed: r.i(1, 1e6) }));
        spikes.sort((a, b) => a.y - b.y);
        const shards = [];
        for (const s of spikes) for (let k = 0; k < 5; k++) {
          const f = r.r(.1, .9), x = s.x + Math.sin(s.ang) * s.h * f, y = s.y - Math.cos(s.ang) * s.h * f;
          const p = { t0: TS, x, y, vx: r.r(-150, 150) + Math.sin(s.ang) * 80, vy: -r.r(60, 260), s: r.r(5, 13), spin: r.r(-12, 12), rot: r.r(0, TAU), gy: P.y + r.r(-10, 26), lit: r() < .5 };
          p.land = land(p, 750); shards.push(p);
        }
        return {
          spikes, shards,
          frost: arr(11, i => ({ a: i / 11 * TAU + r.r(-.15, .15), L: r.r(70, 115), sub: r.r(.35, .6), sa: r.r(.4, .7) * r.s(), sl: r.r(.25, .4) })),
          motes: arr(16, () => ({ a: r.r(0, TAU), r0: r.r(100, 170), t0: r.r(0, .25), h: r.r(0, 90) })),
          glints: arr(14, i => ({ k: i % 7, t0: hit + .12 + r.r(0, 1.1), f: r.r(.55, .98) })),
          mist: arr(12, () => ({ a: r.r(0, TAU), t0: hit + r.r(0, .5), life: r.r(1, 1.5), r0: r.r(16, 24), R: r.r(30, 70) })),
          snow: arr(32, () => ({ x: P.x + r.r(-130, 130), y: P.y - r.r(60, 240), t0: hit + r.r(0, .6), vy: r.r(22, 45), ph: r.r(0, 9), s: r.r(1.2, 2.4) })),
          ringJ: arr(14, () => r.r(.9, 1.1)),
          cracks: spikes.map(s => arr(3, () => ({ f0: r.r(.15, .6), f1: r.r(.6, .95), o: r.r(-.6, .6) }))),
        };
      },
      layers: [
        {
          id: 'frost', name: 'Sương giá', role: 'Vết đất', blend: 'normal', back: true, t: [.05, dur],
          desc: 'Tinh thể băng lan nhánh trên mặt đất trong lúc chờ: vừa báo trước, vừa là vết đất ở lại.',
          draw(c, t, S) {
            const p = ease.outQ(inv(.05, hit + .05, t)), a = 1 - inv(dur - .45, dur, t);
            const g = c.createRadialGradient(P.x, P.y, 0, P.x, P.y, 110 * p + 1);
            g.addColorStop(0, rgba(pal[5], .45 * a)); g.addColorStop(1, rgba(pal[5], 0));
            c.save(); c.translate(P.x, P.y); c.scale(1, K); c.translate(-P.x, -P.y); c.fillStyle = g; c.beginPath(); c.arc(P.x, P.y, 110 * p + 1, 0, TAU); c.fill(); c.restore();
            c.strokeStyle = rgba(pal[5], .9 * a); c.lineWidth = 1.6; c.lineCap = 'round';
            for (const b of S.frost) {
              const L = b.L * p; if (L < 2) continue;
              const e = gp(b.a, L); c.beginPath(); c.moveTo(P.x, P.y); c.lineTo(e[0], e[1]);
              const m = gp(b.a, b.L * b.sub), sp = inv(b.sub, 1, p) * b.L * b.sl;
              if (sp > 1) { const q = [m[0] + Math.cos(b.a + b.sa) * sp, m[1] + Math.sin(b.a + b.sa) * sp * K]; c.moveTo(m[0], m[1]); c.lineTo(q[0], q[1]); }
              c.stroke();
            }
          },
        },
        {
          id: 'inhale', name: 'Hơi lạnh hút vào', role: 'Báo trước', blend: 'add', t: [0, hit + .02],
          desc: 'Hạt lạnh bị hút về tâm theo đường xoắn, lõi lạnh sáng dần: dồn năng lượng trước khi bật.',
          draw(c, t, S) {
            const u0 = inv(0, hit, t);
            glow(c, P.x, P.y - 20, 20 + 30 * u0, col(pal, .85), .6 * u0);
            for (const p of S.motes) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const rr = p.r0 * (1 - ease.inQ(u)) + 4, a = p.a + u * 2.2, y = P.y - p.h * (1 - u) - 10;
              const x = P.x + Math.cos(a) * rr, yy = y + Math.sin(a) * rr * .4;
              const x2 = P.x + Math.cos(a - .25) * (rr + 14), y2 = y + Math.sin(a - .25) * (rr + 14) * .4;
              c.fillStyle = ramp(pal, .9, Math.min(u * 3, 1)); taper(c, [[x2, y2], [x, yy]], 0, 1.5, 2.5);
            }
          },
        },
        {
          id: 'spikes', name: 'Gai băng', role: 'Thân', blend: 'normal', t: [hit, TS],
          desc: 'Thân chính: gai tam giác hai mặt (trái sáng, phải tối), viền xanh đậm, gai sau tối hơn gai trước. Bật ra có vượt quá rồi đứng yên, nứt trước khi vỡ.',
          draw(c, t, S) {
            S.spikes.forEach((p, i) => {
              if (t < p.t0) return;
              const G = spikeGeom(p, t), depth = (p.y - (P.y - 10)) / 30;
              c.fillStyle = ramp(pal, .7 + depth * .08, 1); poly(c, [G.Lb, G.T, G.M]); c.fill();
              c.fillStyle = ramp(pal, .33 + depth * .06, 1); poly(c, [G.M, G.T, G.Rb]); c.fill();
              c.strokeStyle = ramp(pal, .12, 1); c.lineWidth = 2.5; c.lineJoin = 'round'; poly(c, [G.Lb, G.T, G.Rb]); c.stroke();
              const ck = inv(TS - .2, TS, t);
              if (ck > 0) {
                c.strokeStyle = rgba(pal[6], .9); c.lineWidth = 1.4;
                for (const q of S.cracks[i]) {
                  const f = lerp(q.f0, q.f1, ck);
                  const a = [lerp(G.B[0], G.T[0], q.f0) + q.o * p.w * .6, lerp(G.B[1], G.T[1], q.f0)];
                  const b = [lerp(G.B[0], G.T[0], f) - q.o * p.w * .3, lerp(G.B[1], G.T[1], f)];
                  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo((a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2); c.lineTo(b[0], b[1]); c.stroke();
                }
              }
            });
          },
        },
        {
          id: 'facets', name: 'Cạnh sáng', role: 'Lõi', blend: 'add', t: [hit, TS],
          desc: 'Đường trắng trên cạnh được chiếu sáng và một dải loé bên trong: làm băng trong và sắc.',
          draw(c, t, S) {
            for (const p of S.spikes) {
              if (t < p.t0) continue;
              const G = spikeGeom(p, t);
              c.strokeStyle = rgba(pal[6], .85); c.lineWidth = 1.6; c.beginPath(); c.moveTo(G.Lb[0] + 2, G.Lb[1]); c.lineTo(G.T[0], G.T[1] + 3); c.stroke();
              const s = ((t - p.t0) * .9 + p.seed % 7 / 7) % 1;
              const q = [lerp(G.M[0], G.T[0], s), lerp(G.M[1], G.T[1], s)];
              glow(c, q[0] - p.w * .2 * (1 - s), q[1], 7, a => rgba(pal[6], a), .55);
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
          desc: 'Vòng xung kích có góc cạnh (đa giác, không tròn): cùng ngôn ngữ hình khối với gai.',
          draw(c, t, S) {
            const u = inv(hit, hit + .45, t), R = 20 + 125 * ease.outC(u);
            const pts = S.ringJ.map((j, i) => gp(i / S.ringJ.length * TAU, R * (i % 2 ? j : 1)));
            c.strokeStyle = ramp(pal, .85, 1 - u); c.lineWidth = 3.5 * (1 - u) + .5; c.lineJoin = 'miter'; poly(c, pts); c.stroke();
          },
        },
        {
          id: 'glints', name: 'Lấp lánh', role: 'Tia lửa', blend: 'add', t: [hit + .1, TS],
          desc: 'Sao bốn cánh loé lên trên gai, mỗi cái 0,22 s: lấp lánh là dấu hiệu của băng.',
          draw(c, t, S) {
            for (const q of S.glints) {
              const u = inv(q.t0, q.t0 + .22, t); if (u <= 0 || u >= 1) continue;
              const p = S.spikes[q.k], G = spikeGeom(p, t), x = lerp(G.B[0], G.T[0], q.f), y = lerp(G.B[1], G.T[1], q.f);
              const s = Math.sin(Math.PI * u) * 13;
              c.fillStyle = rgba(pal[6], 1); star(c, x, y, s); glow(c, x, y, s * 1.3, col(pal, .9), .5);
            }
          },
        },
        {
          id: 'mist', name: 'Khói lạnh', role: 'Khói', blend: 'normal', t: [hit, dur],
          desc: 'Sương lạnh bò sát đất và loang ra: khói của băng nằm thấp, không bốc lên như khói lửa.',
          draw(c, t, S) {
            for (const p of S.mist) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = gp(p.a, p.R * (.5 + .9 * ease.outQ(u)));
              puff(c, x, y - 8, p.r0 * (1 + u), a2 => rgba('#e4f7ff', a2), .35 * Math.sin(Math.PI * u));
            }
          },
        },
        {
          id: 'shards', name: 'Mảnh vỡ', role: 'Tan biến', blend: 'normal', t: [TS, dur],
          desc: 'Gai vỡ thành mảnh tam giác hai tông, xoay và rơi theo trọng lực: kết thúc có lực chứ không chỉ mờ đi.',
          draw(c, t, S) {
            for (const p of S.shards) {
              const a = Math.min(age(t, p), p.land); if (age(t, p) < 0) continue;
              const fade = 1 - inv(p.land, p.land + .35, age(t, p)); if (fade <= 0) continue;
              const [x, y] = ball(p, a, 0, 750), rot = p.rot + p.spin * a;
              c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = fade;
              c.fillStyle = ramp(pal, p.lit ? .75 : .4, 1); poly(c, [[-p.s * .5, p.s * .4], [0, -p.s * .6], [p.s * .45, p.s * .35]]); c.fill();
              c.strokeStyle = ramp(pal, .12, 1); c.lineWidth = 1.5; c.stroke();
              c.restore();
            }
          },
        },
        {
          id: 'snow', name: 'Tuyết rơi', role: 'Hạt', blend: 'add', t: [hit, dur],
          desc: 'Hạt tuyết nhỏ rơi chậm, lắc nhẹ: kéo dài cảm giác lạnh sau khi gai biến mất.',
          draw(c, t, S) {
            for (const p of S.snow) {
              const a = age(t, p); if (a < 0) continue;
              const y = p.y + p.vy * a; if (y > P.y + 20) continue;
              const x = p.x + Math.sin(t * 2 + p.ph) * 8, al = Math.min(a * 3, 1) * (1 - inv(dur - .4, dur, t));
              glow(c, x, y, p.s * 3, a2 => rgba(pal[5], a2), .7 * al);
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

  /* ============================ EARTH ============================ */
  {
    const hit = .6, dur = 2.4, TS = dur - .95;
    const pal = ['#1a120b', '#3b2a1b', '#5e4430', '#86643f', '#b18c5c', '#dcc191', '#f4e6c2'];
    const gold = '#ffc94a';
    const pillarShape = (p, r) => {
      const w = p.w, h = p.h, j = () => r.r(-.08, .08) * w;
      const pts = {
        bl: [-w + j(), 0], tl: [-w * .9 + j(), -h * .82], ta: [-w * .2 + j(), -h], tr: [w * .72 + j(), -h * .96], br0: [w * .95 + j(), -h * .86], fm: [w * .1 + j(), -h * .76], br: [w + j(), 0], sm: [w * .35 + j(), 0],
      };
      return pts;
    };
    ELEMENTS.push({
      id: 'earth', name: 'Đất', title: 'Trụ đá trồi', dur, hit, pal, accent: '#c9a066',
      shape: 'Khối to, nặng, góc vuông vức; vết nứt răng cưa. Đất chuyển động nặng nề: tích lực chậm, trồi lên nhanh, rơi theo trọng lực, rung màn hình mạnh.',
      colour: 'Nâu đất độ bão hoà thấp, ba mặt sáng tối rõ (mặt trên sáng, mặt trước vừa, mặt bên tối), viền nâu gần đen. Chỉ một màu nhấn: ánh vàng khoáng trong khe nứt. Chớp đục, không trắng.',
      timing: 'Báo trước 0,6 s dài nhất bộ (đất rung, nứt lan, sỏi nảy, khe sáng vàng dần), trụ trồi lên 0,16 s từ giữa ra ngoài, rung mạnh, đá văng, bụi lan sát đất, trụ lún xuống và bụi lắng chậm.',
      shake: t => 1.6 * inv(.1, hit, t) * (t < hit ? 1 : 0) + 10 * decay(t, hit, .45) ** 1.5 + 2 * env(t, TS, TS + .5, .05, .2),
      build(seed) {
        const r = rng(seed);
        const pillars = [
          { dx: -44, dy: -12, h: 104, w: 23, tilt: -.1 }, { dx: 46, dy: -10, h: 96, w: 22, tilt: .12 },
          { dx: 0, dy: 0, h: 152, w: 31, tilt: .02 },
          { dx: -80, dy: 12, h: 66, w: 19, tilt: -.24 }, { dx: 82, dy: 14, h: 72, w: 19, tilt: .22 },
        ].map(p => Object.assign(p, { t0: hit + Math.abs(p.dx) / 900, shape: null }));
        pillars.forEach(p => { p.shape = pillarShape(p, rng(r.i(1, 1e6))); });
        pillars.sort((a, b) => a.dy - b.dy);
        const cracks = arr(9, i => {
          const a = i / 9 * TAU + r.r(-.2, .2), L = r.r(80, 130);
          return arr(7, j => gp(a + (j ? r.r(-.18, .18) : 0), L * j / 6));
        });
        const debris = arr(28, () => { const p = { t0: hit + r.r(0, .05), x: P.x + r.r(-35, 35), y: P.y - r.r(10, 60), vx: r.r(-240, 240), vy: -r.r(250, 560), s: r.r(4, 11), spin: r.r(-10, 10), rot: r.r(0, TAU), gy: P.y + r.r(-8, 24), k: arr(5, () => r.r(.6, 1.1)) }; p.land = land(p, 1150); return p; });
        const crumble = arr(16, () => { const p = { t0: TS + r.r(0, .3), x: P.x + r.r(-80, 80), y: P.y - r.r(20, 120), vx: r.r(-60, 60), vy: -r.r(20, 120), s: r.r(4, 9), spin: r.r(-8, 8), rot: r.r(0, TAU), gy: P.y + r.r(-6, 20), k: arr(5, () => r.r(.6, 1.1)) }; p.land = land(p, 1150); return p; });
        return {
          pillars, cracks, debris, crumble,
          pebbles: arr(11, () => ({ a: r.r(0, TAU), R: r.r(15, 70), ph: r.r(0, 9), s: r.r(2.5, 5) })),
          dust: arr(20, () => ({ a: r.r(0, TAU), sp: r.r(90, 230), r0: r.r(14, 20), r1: r.r(40, 60), life: r.r(.8, 1.3), t0: hit + r.r(0, .06) })),
          cloud: arr(10, i => ({ x: P.x + (i / 9 - .5) * 190 + r.r(-10, 10), t0: hit + r.r(.2, .7), life: r.r(1.1, 1.5), r0: r.r(26, 36), vy: r.r(10, 22) })),
          glints: arr(10, () => ({ t0: hit + r.r(.05, .9), k: r.i(0, 4), f: r.r(.75, .98) })),
        };
      },
      layers: [
        {
          id: 'shadow', name: 'Bóng đè', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Bóng tối dưới chân trụ: vật nặng phải có bóng để ngồi lên mặt đất.',
          draw(c, t) { const a = .38 * ease.outC(inv(hit, hit + .15, t)) * (1 - inv(dur - .4, dur, t)); c.fillStyle = `rgba(20,12,6,${a.toFixed(3)})`; ellipse(c, P.x, P.y + 2, 112, 112 * K); c.fill(); },
        },
        {
          id: 'cracks', name: 'Nứt đất', role: 'Báo trước', blend: 'normal', back: true, t: [.05, dur],
          desc: 'Vết nứt răng cưa lan ra, nhanh dần (tăng tốc): đất đang chịu lực từ bên dưới.',
          draw(c, t, S) {
            const p = ease.inQ(inv(.05, hit, t)), a = 1 - inv(dur - .4, dur, t);
            c.strokeStyle = rgba(pal[0], .85 * a); c.lineWidth = 3; c.lineJoin = 'miter';
            for (const cr of S.cracks) { const n = Math.max(2, Math.ceil(cr.length * p)); polyline(c, cr.slice(0, n)); c.stroke(); }
          },
        },
        {
          id: 'seam', name: 'Khe sáng vàng', role: 'Báo trước', blend: 'add', back: true, t: [.1, hit + .6],
          desc: 'Ánh vàng khoáng chạy trong khe nứt, sáng nhất ngay trước khi trồi: màu nhấn duy nhất của đất.',
          draw(c, t, S) {
            const p = ease.inQ(inv(.05, hit, t)), a = (.25 + .75 * ease.inQ(inv(.1, hit, t))) * (1 - inv(hit, hit + .6, t));
            c.strokeStyle = rgba(gold, a); c.lineWidth = 1.4;
            for (const cr of S.cracks) { const n = Math.max(2, Math.ceil(cr.length * p)); polyline(c, cr.slice(0, n)); c.stroke(); }
            glow(c, P.x, P.y, 50, a2 => rgba(gold, a2), .5 * a);
          },
        },
        {
          id: 'pebbles', name: 'Sỏi nảy', role: 'Báo trước', blend: 'normal', t: [.1, hit],
          desc: 'Sỏi nhỏ nảy lên xuống nhanh dần: rung lắc hiện ra bằng vật thể.',
          draw(c, t, S) {
            const u = inv(.1, hit, t);
            for (const p of S.pebbles) {
              const [x, y] = gp(p.a, p.R), hop = Math.abs(Math.sin(t * 30 + p.ph)) * 7 * u;
              c.fillStyle = ramp(pal, .5, 1); c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = 1.2;
              ellipse(c, x, y - hop - p.s * .5, p.s, p.s * .75); c.fill(); c.stroke();
            }
          },
        },
        {
          id: 'pillars', name: 'Trụ đá', role: 'Thân', blend: 'normal', t: [hit, dur - .2],
          desc: 'Thân chính: trụ đá ba mặt (trên sáng, trước vừa, bên tối), viền nâu đen. Trồi từ dưới đất lên nhanh có vượt nhẹ, cuối cùng lún xuống.',
          draw(c, t, S) {
            for (const p of S.pillars) {
              if (t < p.t0) continue;
              const bx = P.x + p.dx, by = P.y + p.dy;
              const up = ease.outBack(inv(p.t0, p.t0 + .16, t), 1.5), sink = ease.inQ(inv(TS, TS + .55, t));
              const off = p.h * (1 - up) + p.h * 1.05 * sink; if (off >= p.h) continue;
              const s = p.shape;
              c.save(); c.beginPath(); c.rect(-20, -20, W + 40, by + 3 + 20); c.clip();
              c.translate(bx, by + off); c.rotate(p.tilt);
              c.lineJoin = 'round';
              c.fillStyle = ramp(pal, .5, 1); poly(c, [s.bl, s.tl, s.fm, s.br0, s.br]); c.fill();
              c.fillStyle = ramp(pal, .28, 1); poly(c, [s.fm, s.br0, s.br, s.sm]); c.fill();
              c.fillStyle = ramp(pal, .82, 1); poly(c, [s.tl, s.ta, s.tr, s.br0, s.fm]); c.fill();
              c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = 3; poly(c, [s.bl, s.tl, s.ta, s.tr, s.br0, s.br]); c.stroke();
              c.lineWidth = 1.6; c.beginPath(); c.moveTo(s.tl[0], s.tl[1]); c.lineTo(s.fm[0], s.fm[1]); c.lineTo(s.br0[0], s.br0[1]); c.moveTo(s.fm[0], s.fm[1]); c.lineTo(s.sm[0], s.sm[1]);
              c.moveTo(-p.w * .5, -p.h * .5); c.lineTo(-p.w * .2, -p.h * .38); c.lineTo(-p.w * .35, -p.h * .2); c.stroke();
              c.restore();
              const m = 1 - sink;
              c.fillStyle = ramp(pal, .3, 1); ellipse(c, bx, by + 1, p.w * 1.35 * m, p.w * .38 * m); c.fill();
              c.fillStyle = ramp(pal, .55, 1); ellipse(c, bx - p.w * .2, by - 2, p.w * .7 * m, p.w * .16 * m); c.fill();
            }
          },
        },
        {
          id: 'flash', name: 'Chớp đục', role: 'Chớp', blend: 'add', t: [hit, hit + .1],
          desc: 'Chớp ấm, đục và nhỏ: đất không phát sáng, cú va chạm dựa vào rung và bụi, không dựa vào ánh sáng.',
          draw(c, t) { const u = inv(hit, hit + .1, t); glow(c, P.x, P.y - 20, 90, col(pal, .95), .35 * (1 - u)); },
        },
        {
          id: 'wave', name: 'Sóng đất', role: 'Méo', blend: 'distort', t: [hit, hit + .55],
          desc: 'Mặt đất gợn lên theo vòng lan ra: nền nhô lên đúng chỗ sóng chạy qua.',
          draw(c, t) {
            const u = inv(hit, hit + .55, t), R = 20 + 220 * ease.outC(u);
            V.distortCols(c, P.x - 260, P.x + 260, P.y - 70, P.y + 80, x => -7 * (1 - u) * Math.exp(-((Math.abs(x - P.x) - R) ** 2) / 300));
          },
        },
        {
          id: 'dust', name: 'Bụi tung', role: 'Phụ', blend: 'normal', back: true, t: [hit, hit + 1.4],
          desc: 'Bụi lan ngang sát đất (không bốc lên cao), phanh nhanh: cho thấy lực đập xuống đất.',
          draw(c, t, S) {
            for (const p of S.dust) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, d = p.sp * (1 - Math.exp(-2.6 * a)) / 2.6;
              const [x, y] = gp(p.a, 25 + d), rr = lerp(p.r0, p.r1, ease.outQ(u));
              puff(c, x, y - rr * .45, rr, a2 => rgba('#b8986c', a2), .6 * (1 - u) ** 1.2 * Math.min(a / .05, 1));
            }
          },
        },
        {
          id: 'debris', name: 'Đá văng', role: 'Hạt', blend: 'normal', t: [hit, TS + 1],
          desc: 'Mảnh đá văng theo parabol, xoay, rơi nặng (trọng lực lớn), nằm lại rồi mờ đi.',
          draw(c, t, S) {
            const draw = (list, g) => {
              for (const p of list) {
                const a0 = age(t, p); if (a0 < 0) continue;
                const a = Math.min(a0, p.land), fade = 1 - inv(p.land + .3, p.land + .6, a0); if (fade <= 0) continue;
                const [x, y] = ball(p, a, 0, g), rot = p.rot + p.spin * a;
                c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = fade;
                const pts = p.k.map((k, i) => [Math.cos(i / 5 * TAU) * p.s * k, Math.sin(i / 5 * TAU) * p.s * k]);
                c.fillStyle = ramp(pal, .5, 1); poly(c, pts); c.fill();
                c.fillStyle = ramp(pal, .8, 1); poly(c, [pts[3], pts[4], [0, 0]]); c.fill();
                c.strokeStyle = ramp(pal, 0, 1); c.lineWidth = 1.5; poly(c, pts); c.stroke();
                c.restore();
              }
            };
            draw(S.debris, 1150); draw(S.crumble, 1150);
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
          id: 'cloud', name: 'Bụi lắng', role: 'Tan biến', blend: 'normal', t: [hit + .2, dur],
          desc: 'Đám bụi lớn bốc chậm rồi tan, độ mờ thấp: kết thúc kéo dài, nặng nề.',
          draw(c, t, S) {
            for (const p of S.cloud) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, rr = p.r0 * (1 + .9 * ease.outQ(u)), al = .3 * Math.sin(Math.PI * u), y = P.y - 30 - p.vy * a;
              puff(c, p.x, y, rr, a2 => rgba('#a88b62', a2), al); puff(c, p.x + rr * .5, y + rr * .2, rr * .7, a2 => rgba('#a88b62', a2), al * .8);
            }
          },
        },
      ],
    });
  }

  /* ============================ WIND ============================ */
  {
    const hit = .4, dur = 2.2, DS = dur - .75, NB = 11;
    const pal = ['#0c2b2a', '#1d6a61', '#36a594', '#69d6c1', '#a8f0de', '#dbfff5', '#ffffff'];
    const band = (i, t) => {
      const hb = i * 19, on = ease.outC(inv(hit + i * .022, hit + i * .022 + .15, t));
      const d = inv(DS - (NB - 1 - i) * .02, DS + .35 - (NB - 1 - i) * .02, t);
      const r = (16 + hb * .46) * (.4 + .6 * on) * (1 + d * .9);
      return { cx: P.x + Math.sin(t * 3.2 + i * .35) * hb * .1, y: P.y - hb, r, a: on * (1 - d), phi: -t * 10 - i * .6, w: 2.5 + i * .35 };
    };
    // split the arcs of one band into back (sin<0) or front (sin>0) runs
    const arcs = (b, front) => {
      const runs = [];
      for (let k = 0; k < 2; k++) {
        let run = [];
        for (let j = 0; j <= 18; j++) {
          const th = b.phi + k * Math.PI + j / 18 * 2.3, s = Math.sin(th);
          if ((s > 0) === front) run.push([b.cx + Math.cos(th) * b.r, b.y + s * b.r * .3]);
          else if (run.length) { runs.push(run); run = []; }
        }
        if (run.length) runs.push(run);
      }
      return runs.filter(r => r.length > 1);
    };
    ELEMENTS.push({
      id: 'wind', name: 'Gió', title: 'Lốc xoáy', dur, hit, pal, accent: '#69d6c1',
      shape: 'Đường cong, vòng cung, xoắn ốc, vệt dài mảnh. Gió vô hình: phải thấy nó qua vệt tốc độ và vật bị cuốn theo (lá, bụi).',
      colour: 'Xanh ngọc nhạt độ bão hoà thấp, phần lớn trong suốt. Chiều sâu bằng độ sáng: nửa vòng phía sau vẽ thường và tối, nửa phía trước cộng màu và sáng. Lá xanh vàng làm điểm nhấn.',
      timing: 'Báo trước 0,4 s (vệt gió cuốn vào), lốc hình thành từ dưới lên, chuyển động liên tục đều (vào ra mềm, không khựng), quay nhanh, cuối cùng nới ra từ trên xuống và kéo thành vệt ngang.',
      shake: t => 2 * decay(t, hit, .2),
      build(seed) {
        const r = rng(seed);
        return {
          drawIn: arr(14, () => ({ a: r.r(0, TAU), R: r.r(90, 170), h: r.r(0, 160), t0: r.r(0, .15) })),
          dust: arr(12, () => ({ a: r.r(0, TAU), R: r.r(32, 68), r0: r.r(12, 20), ph: r.r(0, 9) })),
          leaves: arr(14, i => ({ a: r.r(0, TAU), h0: r.r(0, 60), sp: r.r(30, 60), col: i % 3 ? '#9bc25a' : '#d8c25a', rot: r.r(0, TAU), s: r.r(6, 9) })),
          streaks: arr(26, () => ({ i: r.i(1, NB - 1), t0: r.r(hit, DS), off: r.r(0, TAU) })),
          unwind: arr(10, () => ({ h: r.r(20, 190), dir: r.s(), t0: DS + r.r(0, .25), L: r.r(120, 220) })),
        };
      },
      layers: [
        {
          id: 'shadow', name: 'Bóng lốc', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Bóng mờ dưới chân lốc: neo khối gió xuống đất.',
          draw(c, t) { const a = .28 * env(t, hit, dur, .2, .5); c.fillStyle = `rgba(10,30,28,${a.toFixed(3)})`; ellipse(c, P.x, P.y, 60, 60 * K); c.fill(); },
        },
        {
          id: 'drawin', name: 'Gió cuốn vào', role: 'Báo trước', blend: 'add', t: [0, hit + .1],
          desc: 'Vệt cong mảnh xoắn vào tâm: không khí bị hút trước khi thành lốc.',
          draw(c, t, S) {
            for (const p of S.drawIn) {
              const u = inv(p.t0, hit + .1, t); if (u <= 0 || u >= 1) continue;
              const pts = arr(8, j => { const v = clamp(u - .2 + j / 7 * .2, 0, 1), rr = p.R * (1 - ease.inQ(v)) + 12, a = p.a + v * 2.6; return [P.x + Math.cos(a) * rr, P.y - p.h * (1 - v) * .5 - 20 + Math.sin(a) * rr * .3]; });
              c.fillStyle = ramp(pal, .85, .8 * Math.sin(Math.PI * u)); taper(c, pts, 0, 2.5, .5);
            }
          },
        },
        {
          id: 'back', name: 'Vòng lốc sau', role: 'Thân', blend: 'normal', back: true, t: [hit, dur - .3],
          desc: 'Nửa sau của các vòng xoáy, vẽ thường và tối hơn: tạo chiều sâu, khối lốc tròn ra.',
          draw(c, t) {
            for (let i = 0; i < NB; i++) {
              const b = band(i, t); if (b.a <= 0) continue;
              c.fillStyle = ramp(pal, .45, .5 * b.a);
              for (const run of arcs(b, false)) taper(c, run, .5, b.w * .8, .5);
            }
          },
        },
        {
          id: 'front', name: 'Vòng lốc trước', role: 'Thân', blend: 'add', t: [hit, dur - .3],
          desc: 'Nửa trước: một nét xanh đậm vẽ thường bên dưới, nét sáng cộng màu và lõi trắng bên trên. Nét đậm giữ cho gió đọc được cả trên nền sáng.',
          draw(c, t) {
            for (let i = 0; i < NB; i++) {
              const b = band(i, t); if (b.a <= 0) continue;
              for (const run of arcs(b, true)) {
                c.globalCompositeOperation = 'source-over';
                c.fillStyle = ramp(pal, .3, .35 * b.a); taper(c, run, 1, b.w * 1.7, 1);
                c.globalCompositeOperation = 'lighter';
                c.fillStyle = ramp(pal, .78, .85 * b.a); taper(c, run, .5, b.w, .5);
                c.fillStyle = rgba(pal[6], .7 * b.a); taper(c, run, 0, b.w * .3, 0);
              }
            }
          },
        },
        {
          id: 'burst', name: 'Vòng nén khí', role: 'Chớp', blend: 'add', t: [hit - .02, hit + .25],
          desc: 'Gió không chớp sáng: thay vào đó là một vòng khí nén trắng mảnh bật ra.',
          draw(c, t) { const u = inv(hit - .02, hit + .25, t); ring(c, P.x, P.y - 10, 20 + 95 * ease.outC(u), 6 * (1 - u), rgba(pal[6], .8 * (1 - u))); },
        },
        {
          id: 'blades', name: 'Lưỡi gió', role: 'Phụ', blend: 'add', t: [hit, hit + .5],
          desc: 'Ba lưỡi gió hình trăng khuyết phóng ra: phần có lực sát thương, cùng ngôn ngữ đường cong.',
          draw(c, t) {
            const u = inv(hit, hit + .5, t), D = 40 + 250 * ease.outC(u), R = 34 * (1 - u * .3);
            for (const dir of [0, Math.PI, -.4]) {
              const cx = P.x + Math.cos(dir) * D, cy = P.y - 60 + Math.sin(dir) * D;
              const outer = arr(12, j => { const a = dir - 1.1 + j / 11 * 2.2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
              const inner = arr(12, j => { const a = dir + 1.1 - j / 11 * 2.2; return [cx - Math.cos(dir) * R * .28 + Math.cos(a) * R * .8, cy - Math.sin(dir) * R * .28 + Math.sin(a) * R * .8]; });
              c.fillStyle = ramp(pal, .75, .85 * (1 - u)); poly(c, outer.concat(inner)); c.fill();
              c.strokeStyle = rgba(pal[6], .9 * (1 - u)); c.lineWidth = 1.5; polyline(c, outer); c.stroke();
            }
          },
        },
        {
          id: 'dust', name: 'Bụi chân lốc', role: 'Khói', blend: 'normal', t: [hit, dur - .2],
          desc: 'Bụi sáng quay vòng quanh chân lốc rồi bị thổi ra: cho thấy gió có lực trên mặt đất.',
          draw(c, t, S) {
            const a0 = env(t, hit, dur - .2, .15, .5), out = inv(DS, dur, t);
            for (const p of S.dust) {
              const [x, y] = gp(p.a + t * 6, p.R * (1 + out * 1.4));
              puff(c, x, y - 6, p.r0 * (1 + out), a => rgba('#ddd5bc', a), .45 * a0);
            }
          },
        },
        {
          id: 'leaves', name: 'Lá cuốn', role: 'Hạt', blend: 'normal', t: [hit, dur],
          desc: 'Lá bay theo đường xoắn, lên cao dần rồi bị hất văng ra theo tiếp tuyến: vật thể làm gió hiện hình.',
          draw(c, t, S) {
            for (const p of S.leaves) {
              const a = t - hit, tt = Math.min(a, DS - hit), h = Math.min(p.h0 + tt * p.sp, 175), ang = p.a + tt * 7;
              const R = 16 + h * .46 + 6, cx = P.x + Math.sin(Math.min(t, DS) * 3.2 + h / 19 * .35) * h * .1;
              let x = cx + Math.cos(ang) * R, y = P.y - h + Math.sin(ang) * R * .3;
              const fl = Math.max(0, t - DS);
              if (fl > 0) { x += -Math.sin(ang) * 330 * fl; y += Math.cos(ang) * 60 * fl - 120 * fl + 200 * fl * fl; }
              const al = Math.min(a * 4, 1) * (1 - inv(dur - .35, dur, t));
              c.save(); c.translate(x, y); c.rotate(p.rot + t * 9); c.globalAlpha = al;
              c.fillStyle = p.col; c.beginPath(); c.moveTo(-p.s, 0); c.quadraticCurveTo(0, -p.s * .7, p.s, 0); c.quadraticCurveTo(0, p.s * .7, -p.s, 0); c.fill();
              c.strokeStyle = 'rgba(40,60,20,.8)'; c.lineWidth = 1; c.stroke();
              c.restore();
            }
          },
        },
        {
          id: 'streaks', name: 'Vệt tốc độ', role: 'Tia lửa', blend: 'add', t: [hit, DS + .2],
          desc: 'Vệt sáng ngắn chạy vòng trên mặt lốc rồi tắt: cảm giác quay nhanh.',
          draw(c, t) {
            for (let i = 1; i < NB; i++) {
              const b = band(i, t); if (b.a <= 0) continue;
              const ph = (t * 3 + i * .37) % 1, th0 = b.phi * 1.3 + i;
              const pts = arr(6, j => { const th = th0 + j * .12; return [b.cx + Math.cos(th) * (b.r + 6), b.y + Math.sin(th) * (b.r + 6) * .3]; });
              if (Math.sin(th0 + .3) > 0) { c.fillStyle = rgba(pal[5], .8 * b.a * Math.sin(Math.PI * ph)); taper(c, pts, 0, 2, 0); }
            }
          },
        },
        {
          id: 'unwind', name: 'Gió tan', role: 'Tan biến', blend: 'add', t: [DS, dur],
          desc: 'Lốc nới ra thành những vệt ngang dài, mỏng và mờ dần: ra đi cũng bằng đường cong.',
          draw(c, t, S) {
            for (const p of S.unwind) {
              const u = inv(p.t0, dur, t); if (u <= 0 || u >= 1) continue;
              const x0 = P.x + p.dir * 30, L = p.L * ease.outC(u), y = P.y - p.h;
              const pts = arr(8, j => [x0 + p.dir * L * j / 7, y + Math.sin(j / 7 * 3) * 6 - j * 2]);
              c.fillStyle = ramp(pal, .8, .7 * (1 - u)); taper(c, pts, 2, 1.5, 0);
            }
          },
        },
        {
          id: 'warp', name: 'Méo khí', role: 'Méo', blend: 'distort', t: [hit, DS + .3],
          desc: 'Nền sau lốc bị xoắn méo nhẹ: không khí đang chuyển động.',
          draw(c, t) {
            const a = env(t, hit, DS + .3, .15, .3);
            V.distortRows(c, P.y - 210, P.y, P.x - 110, P.x + 110, y => a * 2.4 * Math.sin(y * .12 + t * 22));
          },
        },
      ],
    });
  }

  /* ============================ POISON ============================ */
  {
    const hit = .55, dur = 2.4;
    const pal = ['#1d3a10', '#2f6a18', '#4fa82a', '#7fd43a', '#b6f25a', '#e6ff9e', '#fbffe6'];
    const pur = ['#14081f', '#2c1142', '#4a1d6a', '#6f2f96', '#9a52c4'];
    ELEMENTS.push({
      id: 'poison', name: 'Độc', title: 'Bùn độc nổ bọt', dur, hit, pal, accent: '#9be24a',
      shape: 'Tròn méo, bọt, khối nhão, giọt chảy. Không có cạnh sắc: mọi thứ phình, vỡ, nhỏ giọt.',
      colour: 'Cặp màu đối nhau: xanh lá độc và tím. Tím làm bóng và viền, xanh lá làm thân và chỗ sáng; chính sự đối màu làm nó trông "bệnh". Quầng sáng yếu, nhịp đập chậm.',
      timing: 'Nhịp chậm, đáng ngại: báo trước 0,55 s (bọt sủi, mặt đất phồng lên), vỡ toé không có chớp mạnh, khí độc bốc lên chậm và ở lại lâu nhất bộ, bọt cứ sủi rồi vỡ.',
      shake: t => 2 * decay(t, hit, .2),
      build(seed) {
        const r = rng(seed);
        const globs = arr(11, () => { const p = { t0: hit, x: P.x + r.r(-10, 10), y: P.y - r.r(15, 30), vx: r.r(-210, 210), vy: -r.r(150, 380), s: r.r(6, 12), gy: P.y + r.r(-12, 28) }; p.land = land(p, 900); return p; });
        const spray = arr(26, () => { const p = { t0: hit + r.r(0, .05), x: P.x, y: P.y - 20, vx: r.r(-260, 260), vy: -r.r(200, 480), s: r.r(1.5, 3), gy: P.y + r.r(-10, 30) }; p.land = land(p, 900); return p; });
        return {
          globs, spray,
          blob: arr(9, () => ({ x: r.r(-45, 45), y: r.r(-12, 12), r: r.r(18, 32) })),
          pre: arr(10, () => ({ a: r.r(0, TAU), R: r.r(4, 40), t0: r.r(0, hit - .2), life: r.r(.25, .45), s: r.r(3, 7) })),
          cloud: arr(14, () => ({ x: P.x + r.r(-70, 70), t0: hit + r.r(.05, .7), life: r.r(1.1, 1.6), r0: r.r(16, 24), vy: r.r(14, 32), vx: r.r(-12, 12) })),
          pops: arr(14, () => ({ x: P.x + r.r(-55, 55), y: P.y + r.r(-10, 12), t0: hit + r.r(.25, 1.5), s: r.r(4, 8) })),
          motes: arr(22, () => ({ x: P.x + r.r(-80, 80), y: P.y - r.r(0, 60), t0: hit + r.r(0, .9), vy: r.r(15, 35), ph: r.r(0, 9) })),
        };
      },
      layers: [
        {
          id: 'stain', name: 'Vũng độc', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
          desc: 'Vũng méo nhiều khối tròn, lõi tím sẫm, viền xanh: vùng nguy hiểm đọc rõ trên đất.',
          draw(c, t, S) {
            const g = ease.outBack(inv(hit, hit + .3, t), 1.3) * (1 - .3 * inv(hit + 1, dur, t)), a = 1 - inv(dur - .4, dur, t);
            c.save(); c.translate(P.x, P.y); c.scale(g, g * K * 2.2);
            c.fillStyle = rgba(pal[2], .55 * a); for (const b of S.blob) { c.beginPath(); c.arc(b.x, b.y, b.r + 5, 0, TAU); c.fill(); }
            c.fillStyle = rgba(pur[1], .85 * a); for (const b of S.blob) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); }
            c.restore();
          },
        },
        {
          id: 'pre', name: 'Bọt sủi, đất phồng', role: 'Báo trước', blend: 'normal', t: [0, hit + .02],
          desc: 'Bọt nhỏ sủi lên và một khối bùn phồng dần, rung rung: tích áp lực trước khi vỡ.',
          draw(c, t, S) {
            for (const p of S.pre) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, [x, y] = gp(p.a, p.R), rr = p.s * (.4 + u * .6);
              c.fillStyle = rgba(pal[2], .8); c.strokeStyle = rgba(pur[2], 1); c.lineWidth = 1.5;
              c.beginPath(); c.arc(x, y - rr - u * 8, rr, 0, TAU); c.fill(); c.stroke();
            }
            const u = ease.inQ(inv(.05, hit, t)), wob = 1 + .06 * Math.sin(t * 40) * u;
            c.fillStyle = rgba(pal[2], 1); c.strokeStyle = rgba(pur[2], 1); c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(P.x, P.y, (12 + 30 * u) * wob, (6 + 26 * u) / wob, 0, Math.PI, TAU); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = rgba(pal[5], .8); c.beginPath(); c.arc(P.x - 8 * u, P.y - 16 * u, 3 + 4 * u, 0, TAU); c.fill();
          },
        },
        {
          id: 'splat', name: 'Khối bùn nổ', role: 'Thân', blend: 'normal', t: [hit, dur],
          desc: 'Thân chính: cục bùn văng theo parabol, viền tím, có chấm sáng, chạm đất thì bẹt thành vũng nhỏ.',
          draw(c, t, S) {
            const pop = inv(hit, hit + .18, t);
            if (pop < 1) { c.fillStyle = rgba(pal[2], 1 - pop); c.beginPath(); c.ellipse(P.x, P.y - 10, 42 * (1 + pop * .5), 32 * (1 - pop), 0, 0, TAU); c.fill(); }
            const fade = 1 - inv(dur - .5, dur, t);
            for (const p of S.globs) {
              const a = age(t, p); if (a < 0) continue;
              c.strokeStyle = rgba(pur[2], fade); c.lineWidth = 2;
              if (a < p.land) {
                const [x, y] = ball(p, a, 0, 900), [vx, vy] = ballVel(p, a, 0, 900), sp = Math.hypot(vx, vy);
                c.save(); c.translate(x, y); c.rotate(Math.atan2(vy, vx));
                c.fillStyle = rgba(pal[3], 1); ellipse(c, 0, 0, p.s * (1 + sp * .002), p.s * .85); c.fill(); c.stroke();
                c.fillStyle = rgba(pal[5], .9); c.beginPath(); c.arc(p.s * .25, -p.s * .35, p.s * .28, 0, TAU); c.fill();
                c.restore();
              } else {
                const u = inv(p.land, p.land + .12, a), x = p.x + p.vx * p.land, sh = 1 - .4 * inv(p.land + .5, p.land + 1.6, a);
                c.fillStyle = rgba(pal[2], fade); ellipse(c, x, p.gy, p.s * (1 + .9 * ease.outBack(u)) * sh, p.s * .45 * sh); c.fill(); c.stroke();
              }
            }
          },
        },
        {
          id: 'spray', name: 'Giọt bắn', role: 'Hạt', blend: 'normal', t: [hit, hit + 1.2],
          desc: 'Giọt nhỏ bắn xa hơn cục bùn: lớp chi tiết nhỏ cho cú vỡ.',
          draw(c, t, S) {
            for (const p of S.spray) {
              const a = age(t, p); if (a < 0 || a > p.land) continue;
              const [x, y] = ball(p, a, 0, 900);
              c.fillStyle = rgba(pal[4], 1); c.beginPath(); c.arc(x, y, p.s, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'cloud', name: 'Khí độc', role: 'Khói', blend: 'normal', t: [hit + .05, dur],
          desc: 'Mây độc hai tông (đáy tím, trên xanh xám) bốc chậm, ở lại lâu: vùng nguy hiểm kéo dài.',
          draw(c, t, S) {
            for (const p of S.cloud) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life, x = p.x + p.vx * a, y = P.y - 25 - p.vy * a, rr = p.r0 * (1 + 1.3 * ease.outQ(u)), al = Math.min(u / .25, 1) * (1 - u);
              puff(c, x, y + rr * .3, rr * .9, a2 => rgba(pur[2], a2), .35 * al);
              puff(c, x, y, rr, a2 => rgba('#7fae4a', a2), .45 * al);
            }
          },
        },
        {
          id: 'glow', name: 'Lân quang', role: 'Quầng sáng', blend: 'add', t: [hit - .1, dur],
          desc: 'Ánh xanh yếu đập chậm như hơi thở: độc không chói, nó âm ỉ.',
          draw(c, t) { const pl = .7 + .3 * Math.sin(t * 5); glow(c, P.x, P.y - 25, 135, col(pal, .55), .32 * env(t, hit - .1, dur, .3, .6) * pl); },
        },
        {
          id: 'flash', name: 'Chớp vỡ', role: 'Chớp', blend: 'add', t: [hit, hit + .1],
          desc: 'Chớp xanh nhỏ và ngắn khi khối bùn vỡ.',
          draw(c, t) { glow(c, P.x, P.y - 20, 70, col(pal, .9), .5 * (1 - inv(hit, hit + .1, t))); },
        },
        {
          id: 'pops', name: 'Bọt vỡ', role: 'Tan biến', blend: 'normal', t: [hit + .25, dur],
          desc: 'Bọt phình trên vũng rồi vỡ thành vòng giọt nhỏ, cứ thế lặp lại: vũng còn "sống".',
          draw(c, t, S) {
            for (const p of S.pops) {
              const a = age(t, p); if (a < 0 || a > .5) continue;
              if (a < .35) {
                const rr = p.s * ease.outQ(a / .35);
                c.fillStyle = rgba(pal[3], .85); c.strokeStyle = rgba(pur[2], 1); c.lineWidth = 1.5;
                c.beginPath(); c.arc(p.x, p.y - rr * .7, rr, 0, TAU); c.fill(); c.stroke();
                c.fillStyle = rgba(pal[6], .9); c.beginPath(); c.arc(p.x - rr * .3, p.y - rr, rr * .25, 0, TAU); c.fill();
              } else {
                const u = (a - .35) / .15; c.fillStyle = rgba(pal[4], 1 - u);
                for (let k = 0; k < 6; k++) { const an = k / 6 * TAU; c.beginPath(); c.arc(p.x + Math.cos(an) * p.s * (1 + u * 1.5), p.y - p.s * .7 + Math.sin(an) * p.s * (1 + u * 1.5), 1.6, 0, TAU); c.fill(); }
              }
            }
          },
        },
        {
          id: 'motes', name: 'Bào tử', role: 'Tia lửa', blend: 'add', t: [hit, dur],
          desc: 'Đốm xanh nhỏ trôi lên trong mây, nhấp nháy chậm.',
          draw(c, t, S) {
            for (const p of S.motes) {
              const a = age(t, p); if (a < 0) continue;
              const al = Math.min(a * 2, 1) * (1 - inv(dur - .5, dur, t)) * (.5 + .5 * Math.sin(t * 6 + p.ph));
              glow(c, p.x + Math.sin(t * 2 + p.ph) * 8, p.y - p.vy * a - 20, 6, col(pal, .9), .8 * al);
            }
          },
        },
      ],
    });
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
    const tendril = (p, t) => {
      const g = ease.outBack(inv(p.t0, p.t0 + .22, t), 1.4) * (1 - ease.inC(inv(RT, RT + .4, t)));
      const [bx, by] = gp(p.a, p.R);
      return arr(13, j => { const s = j / 12; return [bx + Math.sin(s * 2.6 + t * 3.2 + p.ph) * 14 * s + p.curl * s * s * 30 * g, by - s * p.h * g]; });
    };
    ELEMENTS.push({
      id: 'shadow', name: 'Bóng tối', title: 'Hố bóng tối', dur, hit, pal, accent: '#a865ea',
      shape: 'Hướng vào trong: hút, co, sụp. Xúc tu cong uốn lượn, khói đen. Ngược với lửa và ánh sáng: chuyển động hướng vào tâm.',
      colour: 'Đảo giá trị: thân gần đen, chỉ viền và hạt mới sáng (tím hồng). Thân vẽ thường (đen không thể cộng màu), viền và hạt cộng màu. "Chớp" là chớp tối: khung tối sầm lại thay vì sáng lên.',
      timing: 'Báo trước dài 0,65 s, tăng tốc dần (hạt bị hút vào nhanh dần), khối tối nở ra rồi sụp vào tâm, xúc tu vươn lên quằn quại, rút xuống, vũng tối co lại.',
      shake: t => 4 * decay(t, hit, .25),
      build(seed) {
        const r = rng(seed);
        const tendrils = arr(7, i => ({ a: i / 7 * TAU + r.r(-.2, .2), R: r.r(18, 48), h: r.r(90, 180), curl: r.s() * r.r(.8, 1.3), ph: r.r(0, 9), t0: hit + .02 + r.r(0, .12) }));
        tendrils.sort((a, b) => Math.sin(a.a) - Math.sin(b.a));
        return {
          tendrils,
          suck: arr(24, () => ({ a: r.r(0, TAU), R: r.r(90, 170), h: r.r(0, 120), t0: r.r(0, .35) })),
          wisps: arr(12, () => ({ x: P.x + r.r(-45, 45), t0: hit + r.r(.15, .9), life: r.r(.8, 1.2), r0: r.r(12, 18), vy: r.r(30, 55) })),
          orbit: arr(26, () => ({ a: r.r(0, TAU), R: r.r(50, 110), h: r.r(10, 120), t0: hit + r.r(-.05, 1.2), life: r.r(.5, .8) })),
        };
      },
      layers: [
        {
          id: 'pool', name: 'Vũng tối', role: 'Vết đất', blend: 'normal', back: true, t: [.02, dur],
          desc: 'Vũng đen lớn dần nhanh dần trong lúc chờ, co lại khi hết: nơi mọi thứ bị hút vào.',
          draw(c, t) {
            const g = ease.inQ(inv(.02, hit, t)) * (1 - ease.inQ(inv(RT, dur, t))), R = 12 + 62 * g;
            const gr = c.createRadialGradient(P.x, P.y, 0, P.x, P.y, R);
            gr.addColorStop(0, rgba(pal[0], .95)); gr.addColorStop(.7, rgba(pal[1], .85)); gr.addColorStop(1, rgba(pal[2], 0));
            c.save(); c.translate(P.x, P.y); c.scale(1, K); c.translate(-P.x, -P.y); c.fillStyle = gr; c.beginPath(); c.arc(P.x, P.y, R, 0, TAU); c.fill(); c.restore();
          },
        },
        {
          id: 'backlight', name: 'Quầng tím sau', role: 'Quầng sáng', blend: 'add', back: true, t: [.2, dur - .1],
          desc: 'Quầng tím phía SAU các khối đen: vật tối chỉ đọc được khi có nền sáng hơn sau lưng (đổ bóng ngược sáng).',
          draw(c, t) { const a = env(t, .2, dur - .1, hit - .2, .5) * (.85 + .15 * Math.sin(t * 6)); glow(c, P.x, P.y - 60, 150, col(pal, .62), .5 * a); },
        },
        {
          id: 'suck', name: 'Hút vào', role: 'Báo trước', blend: 'add', t: [0, hit + .05],
          desc: 'Hạt tím bị hút về tâm, nhanh dần (ease in): ngược hẳn với lửa toả ra.',
          draw(c, t, S) {
            for (const p of S.suck) {
              const u = inv(p.t0, hit, t); if (u <= 0 || u >= 1) continue;
              const k = ease.inC(u), rr = p.R * (1 - k) + 4, a = p.a + k * 1.5, y = P.y - p.h * (1 - k) - 10;
              const x = P.x + Math.cos(a) * rr, yy = y + Math.sin(a) * rr * .4;
              const x2 = P.x + Math.cos(a) * (rr + 10 + 25 * k), y2 = y + Math.sin(a) * (rr + 10 + 25 * k) * .4;
              c.fillStyle = ramp(pal, .85, Math.min(u * 2, 1)); taper(c, [[x2, y2], [x, yy]], 0, 1.4, 2.4);
            }
          },
        },
        {
          id: 'implode', name: 'Khối sụp', role: 'Lõi', blend: 'normal', t: [hit - .05, hit + .4],
          desc: 'Quả cầu đen nở ra rất nhanh rồi sụp về tâm, viền tím sáng: va chạm hướng vào trong.',
          draw(c, t) {
            const r = t < hit + .05 ? 56 * ease.outE(inv(hit - .05, hit + .05, t)) : 56 * (1 - ease.inC(inv(hit + .05, hit + .4, t)));
            if (r < .5) return;
            c.fillStyle = rgba(pal[0], .96); c.beginPath(); c.arc(P.x, P.y - 40, r, 0, TAU); c.fill();
            c.globalCompositeOperation = 'lighter';
            c.strokeStyle = ramp(pal, .8, .9); c.lineWidth = 3; c.stroke();
            glow(c, P.x, P.y - 40, r * 1.5, col(pal, .7), .35, .6);
          },
        },
        {
          id: 'antiflash', name: 'Chớp tối', role: 'Chớp', blend: 'normal', t: [hit, hit + .14],
          desc: 'Cả khung tối sầm trong 0,14 s: "chớp" của bóng tối là bớt sáng, không phải thêm sáng.',
          draw(c, t) { c.fillStyle = `rgba(12,2,24,${(.5 * (1 - inv(hit, hit + .14, t))).toFixed(3)})`; c.fillRect(-20, -20, W + 40, H + 40); },
        },
        {
          id: 'tendrils', name: 'Xúc tu', role: 'Thân', blend: 'normal', t: [hit, dur - .3],
          desc: 'Thân chính: xúc tu đen vươn lên, uốn cong, quằn quại rồi rút xuống. Xúc tu phía sau vẽ trước.',
          draw(c, t, S) {
            for (const p of S.tendrils) {
              if (t < p.t0) continue;
              const pts = tendril(p, t);
              c.fillStyle = ramp(pal, .12, 1); taper(c, pts, 22, 12, 1);
              c.strokeStyle = ramp(pal, .45, 1); c.lineWidth = 1.5; c.stroke();
            }
          },
        },
        {
          id: 'rim', name: 'Viền sáng', role: 'Quầng sáng', blend: 'add', t: [hit, dur - .3],
          desc: 'Nét tím hồng chạy dọc một mép xúc tu và quanh vũng: bóng tối đọc được nhờ viền sáng.',
          draw(c, t, S) {
            for (const p of S.tendrils) {
              if (t < p.t0) continue;
              const pts = tendril(p, t).map(([x, y], j) => [x + 8 * (1 - j / 12), y]);
              c.fillStyle = ramp(pal, .85, .85); taper(c, pts, 2.5, 1.6, 0);
            }
            const g = 1 - ease.inQ(inv(RT, dur, t)), R = 74 * g;
            c.strokeStyle = ramp(pal, .72, .6); c.lineWidth = 2; ellipse(c, P.x, P.y, R, R * K); c.stroke();
          },
        },
        {
          id: 'wisps', name: 'Khói đen', role: 'Khói', blend: 'normal', t: [hit + .15, dur],
          desc: 'Khói đen tím bốc lên, độ mờ cao hơn khói lửa: bóng tối "ăn" nền.',
          draw(c, t, S) {
            for (const p of S.wisps) {
              const a = age(t, p); if (a < 0 || a > p.life) continue;
              const u = a / p.life; puff(c, p.x + Math.sin(t * 3 + p.x) * 6, P.y - 20 - p.vy * a, p.r0 * (1 + 1.4 * u), a2 => rgba(pal[2], a2), .55 * Math.sin(Math.PI * u));
            }
          },
        },
        {
          id: 'orbit', name: 'Hạt tím', role: 'Hạt', blend: 'add', t: [hit - .05, dur],
          desc: 'Hạt sáng xoáy dần vào tâm suốt hiệu ứng: hút vào vẫn tiếp tục sau va chạm.',
          draw(c, t, S) {
            for (const p of S.orbit) {
              const u = inv(p.t0, p.t0 + p.life, t); if (u <= 0 || u >= 1) continue;
              const rr = p.R * (1 - ease.inQ(u)), a = p.a + u * 3, x = P.x + Math.cos(a) * rr, y = P.y - p.h * (1 - u) + Math.sin(a) * rr * .35;
              glow(c, x, y, 7, col(pal, .85), .9 * Math.sin(Math.PI * u)); c.fillStyle = rgba(pal[6], Math.sin(Math.PI * u)); c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill();
            }
          },
        },
        {
          id: 'pinch', name: 'Méo hút', role: 'Méo', blend: 'distort', t: [hit - .1, hit + .5],
          desc: 'Nền quanh tâm gợn méo lúc khối tối sụp.',
          draw(c, t) {
            const a = env(t, hit - .1, hit + .5, .1, .3);
            V.distortRows(c, P.y - 130, P.y + 20, P.x - 120, P.x + 120, y => a * 3.2 * Math.sin(y * .2 + t * 30) * (1 - Math.abs(y - (P.y - 50)) / 85));
          },
        },
      ],
    });
  }

  G.VFX_ELEMENTS = ELEMENTS;
})(typeof window !== 'undefined' ? window : globalThis);
