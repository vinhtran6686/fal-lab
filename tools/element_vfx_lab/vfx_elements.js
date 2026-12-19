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

      const smokeLayers = (tag, cols = FIRE, ls = LS) => [
        {
          id: 'smoke', name: 'Khói', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
          desc: 'Hai lớp khói (tối dưới, sáng trên) dựng lại từ ảnh gốc; mỗi lớp được làm mượt cùng hai hình kề trước sau nên mép không giật.',
          draw(c, t) { fillSet(c, t, 'frames', [0, 1], cols); },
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
            paint(c, F, ls);
          },
        },
      ];
      const fireLayers = (cols = FIRE, hot = ['#ff5a14', '#b8300c', '#ffc060']) => [
        {
          id: 'fade', name: 'Viền nhạt dần', role: 'Quầng sáng', blend: 'add', t: [0, dur],
          desc: 'Viền ngoài của lửa đỏ nhạt dần ra nền: chính hình lửa làm nhòe thật (một dải chuyển màu liền, không chia vòng), đỏ cam sát mép, đỏ sẫm loang xa hơn.',
          draw(c, t) { const g = fadeEnd(t); soft(c, t, 'frames', [2], [[hot[0], .7 * g, 14], [hot[1], .5 * g, 40]]); },
        },
        {
          id: 'core', name: 'Lõi lửa', role: 'Lõi', blend: 'normal', t: [0, dur],
          desc: 'Ba lớp lõi lồng nhau (dải đỏ cam chứa lõi cam chứa phần kem vàng), nên giữa hai tông chỉ có một đường mép mượt, không còn vụn răng cưa.',
          draw(c, t) { fillSet(c, t, 'frames', [2, 3, 4], cols); },
        },
        {
          id: 'heat', name: 'Lõi sáng', role: 'Quầng sáng', blend: 'add', t: [0, dur],
          desc: 'Phần kem vàng phát sáng nhẹ vào lớp cam quanh nó, cũng là nhòe liền một dải.',
          draw(c, t) { soft(c, t, 'frames', [4], [[hot[2], .45 * fadeEnd(t), 10]]); },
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
      // Bóng tối 2 (2026-12-18): the approved "Lửa tái tạo 2" exactly (same shapes, smoothing, nesting, timing), only
      // recoloured dark: near-black violet smoke, deep purple rim, violet core, pale lilac heart, purple glow.
      const DARK = ['#1c1128', '#3a2650', '#4b1a8a', '#8f4ae8', '#ecdcff'];
      const LSD = lut([[0, '#1c1128', 0], [.2, '#2a1c3a', .24], [.45, '#3a2850', .38]], .14);
      ELEMENTS.push(Object.assign({}, common, {
        id: 'shadow2', name: 'Bóng tối 2', title: 'Lửa bóng tối (y hệt Lửa tái tạo 2, đổi màu tối)',
        pal: ['#1c1128', '#3a2650', '#4b1a8a', '#6a2cc0', '#8f4ae8', '#c79cff', '#ecdcff'], accent: '#8f4ae8',
        shape: 'Y hệt "Lửa tái tạo 2": cùng hình dựng lại từ ảnh tham khảo, ba lớp lõi lồng nhau làm mượt theo hình kề, khói hai lớp và khói mềm lúc cuối. Chỉ đổi màu.',
        colour: 'Khói đen tím (#1c1128 dưới, #3a2650 trên), lõi tím sẫm #4b1a8a chứa tím #8f4ae8 chứa phần tím nhạt gần trắng #ecdcff. Viền ngoài tím nhòe liền ra nền (tím #7a2cff sát mép, tím than #3a0c78 xa hơn), lõi nhạt phát sáng tím hồng nhẹ; khói mềm lúc cuối đen tím.',
        timing: timing + ' Như "Lửa tái tạo 2": bùng từ hình 24, khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60.',
        shake: t => 4 * decay(t, 24 / fps, .3) ** 2,
        layers: [...smokeLayers('d', DARK, LSD), ...fireLayers(DARK, ['#7a2cff', '#3a0c78', '#c08cff'])],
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
    let LDUST = lut([[.1, '#a88b62', 0], [.22, '#9c7f58', .3], [.4, '#b39468', .5], [.6, '#c9ad80', .62], [.8, '#dcc6a0', .7]], .07);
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
      let RC = {   // rock colours, light from the upper left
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
        // ice (Ice 2 to 5): the body is translucent; sharp kinds keep their tips (almost no corner rounding)
        if (RC.alpha) c.globalAlpha *= RC.alpha;
        const k0 = sl.sharp ? .12 : .5, k1 = sl.sharp ? .12 : .4, k2 = sl.sharp ? .12 : .45;
        // silhouette as the front face: a hard stepped gradient, no outline
        c.fillStyle = vgrad(c, R.tb, 0, [[0, RC.fr0], [.42, RC.fr1], [.43, RC.fr2], [1, RC.fr2]]);
        if (RC.halo) { c.shadowColor = rgba(RC.halo, .55); c.shadowBlur = 10; }
        round(c, R.out, k0); c.fill(); c.shadowBlur = 0;
        c.save(); round(c, R.out, k0); c.clip();
        c.fillStyle = vgrad(c, -h * .7, 0, [[0, RC.sd0], [.5, RC.sd1], [.51, RC.sd2], [1, RC.sd2]]); round(c, R.side, k1); c.fill();
        c.fillStyle = vgrad(c, -h, R.tb, [[0, RC.top0], [.6, RC.top0], [.61, RC.top1], [1, RC.top1]]); round(c, R.top, k2); c.fill();
        if (RC.shine) {   // a pale diagonal band through the body, like light refracted inside ice
          const w = sl.w; c.fillStyle = rgba('#ffffff', .28);
          poly(c, [[-w * .62, R.tb + 2], [-w * .34, R.tb + 2], [w * .12, -h * .08], [-w * .16, -h * .08]]); c.fill();
          c.fillStyle = rgba('#ffffff', .16);
          poly(c, [[-w * .22, R.tb + 6], [-w * .12, R.tb + 6], [w * .3, -h * .2], [w * .2, -h * .2]]); c.fill();
        }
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
        if (m > .02) { c.fillStyle = RC.mound0 || RC.sd1; lumpy(c, bx, by + 3, sl.w * 1.02 * m, sl.seed, .3, 24, .2); c.fill(); c.fillStyle = RC.mound1 || RC.fr2; lumpy(c, bx - 3, by + 1, sl.w * .84 * m, sl.seed + 2, .25, 20, .18); c.fill(); }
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
      let CR = { dark: '#24140a', wall: '#6b4227', lip: '#d8b07f', hot: '#ffe08a', glow: '#ff9a2e', ember: '#c2481a' };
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
      /* ---- Ice 2 to 5 (review of 2026-12-18): the approved Earth 2 and Earth 3, the very same cards (layout, motion,
         cracks, timing), only the rocks recoloured as translucent ice and the cracks, soil heave and dust turned icy.
         Ice 4 and 5 are the same two cards with sharp rocks: three pointed kinds picked from the same reference sheet
         (the triangular rock, the pointed rock and the tall prism), drawn with sharp tips (no rounded corners). ---- */
      {
        const ICE_RC = {   // ice colours, light from the upper left; the body is drawn at 80 % so it reads as translucent
          top0: '#f6fdff', top1: '#d8f3ff', fr0: '#aee4fb', fr1: '#82caf1', fr2: '#56a3db', sd0: '#4a8fcb', sd1: '#3570ae', sd2: '#27548f',
          vein: '#ffffff', groove: '#1f4c84', foot: '#163f70', mound0: '#bfe0f0', mound1: '#e6f6fd', alpha: .8, halo: '#9fe6ff', shine: 1,
        };
        const ICE_CR = { dark: '#10243a', wall: '#3d709a', lip: '#e2f7ff', hot: '#ffffff', glow: '#7fdcff', ember: '#2f86e0' };
        const ICE_DUST = lut([[.1, '#b8dff2', 0], [.22, '#b0daef', .3], [.4, '#c9e9f8', .5], [.6, '#e0f4fc', .62], [.8, '#f4fcff', .7]], .07);
        // sharp kinds from the reference sheet: the triangular rock (fang), the pointed rock leaning to one side
        // (horn) and the tall prism with a pointed top (crystal); `top` is the lit left facet of the tip
        KIND.fang = { out: [[-1, 0], [-.72, -.5], [-.16, -1], [.22, -.9], [.8, -.4], [1, 0]],
          top: [[-.72, -.5], [-.16, -1], [.04, -.68], [-.36, -.44]],
          side: [[.04, -.68], [-.16, -1], [.22, -.9], [.8, -.4], [1, 0], [.36, 0], [.2, -.38]], sharp: 1 };
        KIND.horn = { out: [[-.9, 0], [-.95, -.4], [-.55, -.78], [.3, -1], [.4, -.82], [.9, -.3], [.95, 0]],
          top: [[-.95, -.4], [-.55, -.78], [.3, -1], [.1, -.7], [-.4, -.5]],
          side: [[.1, -.7], [.3, -1], [.4, -.82], [.9, -.3], [.95, 0], [.3, 0], [.22, -.4]], sharp: 1 };
        KIND.crystal = { out: [[-.78, 0], [-.88, -.66], [-.14, -1], [.62, -.72], [.84, 0]],
          top: [[-.88, -.66], [-.14, -1], [-.02, -.7], [-.5, -.6]],
          side: [[-.02, -.7], [-.14, -1], [.62, -.72], [.84, 0], [.26, 0], [.2, -.62]], sharp: 1 };
        const theme = (src, extra, descs, sharpMap) => {
          const out = Object.assign({}, src, extra);
          if (sharpMap) out.build = seed => {
            const S = src.build(seed), r = rng(seed + 919), list = S.slabs || S.rocks;
            for (const sl of list) {
              const kind = sharpMap[sl.kind] || 'crystal';
              sl.kind = kind; sl.sharp = 1; sl.flip = 0;
              if (kind === 'crystal') { sl.w *= .82; sl.h *= 1.08; }
              sl.sh = rockShape(rng(r.i(1, 1e6)), sl.w, sl.h, kind, 0);
            }
            return S;
          };
          out.layers = src.layers.map(L => Object.assign({}, L, descs[L.id] ? { desc: descs[L.id] } : {}, {
            draw(c, t, S) {
              const o = [RC, CR, LDUST]; RC = ICE_RC; CR = ICE_CR; LDUST = ICE_DUST;
              try { L.draw(c, t, S); } finally { [RC, CR, LDUST] = o; }
            },
          }));
          return out;
        };
        const E2 = ELEMENTS.find(e => e.id === 'earth2'), E3 = ELEMENTS.find(e => e.id === 'earth3');
        const pal2 = ['#0f2238', '#24508f', '#3d86c8', '#7cc8f0', '#aee4fb', '#d8f3ff', '#ffffff'];
        const iceCol = 'Không có viền đen. Khối băng dùng đúng ba mặt tô cứng có bậc của đá Đất, đổi sang màu băng và vẽ trong suốt 80 % (thấy mờ nền và mục tiêu phía sau): mặt đỉnh trắng xanh (#f6fdff xuống #d8f3ff), mặt trước xanh băng (#aee4fb, #82caf1, #56a3db), mặt bên xanh đậm (#4a8fcb xuống #27548f); quầng xanh nhạt quanh khối, một dải sáng chéo trong thân như ánh khúc xạ, vân và mẻ sáng trắng, rãnh xanh đậm; chân khối xanh đậm dần vào đất. Vết nứt: lòng xanh đen, thành xa xanh xám, môi trắng xanh, lòng rãnh sáng trắng rồi xanh lơ thay cho cam. Đất đội ở chân là tuyết sương hai tông, bụi thành sương băng.';
        const d2 = {
          cracks: 'Rãnh nứt hình nêm như Đất 2 (to ở tâm, nhọn ở đầu, gãy góc, có nhánh); lòng rãnh xanh đen, thành xa xanh xám, môi trắng xanh; gần tâm lòng rãnh sáng trắng rồi xanh lơ, tắt trong 0,6 s sau khi băng trồi.',
          pebbles: 'Mảnh băng nhỏ nảy lệch nhịp trước cú đập, cùng kiểu khối băng (ba tông, không viền).',
          dust: 'Sương băng: trường nhiễu xanh trắng lan sát đất rồi tan.',
          debris: 'Mảnh băng văng cỡ lệch, ba tông băng (nền xanh băng, mặt sáng trắng, mặt tối xanh đậm), không viền; xoay, rơi nặng, nảy một lần rồi nằm lại; thêm hạt băng nhỏ.',
        };
        const d3 = {
          slam: 'Chỗ nhân vật đập xuống (bên trái): một vòng sóng xanh băng nở ra sát mặt đất và một vòng sương thấp.',
          crack: 'Như Đất 3: rãnh nứt chính chạy theo đường dư chấn và chùm rãnh hình nêm dưới chân mỗi khối, to dần về cuối; lòng rãnh sáng trắng rồi xanh lơ lúc băng trồi rồi tắt còn rãnh xanh đen có thành xanh xám.',
          glow: 'Một quầng xanh lơ nhỏ trên đất ở chân mỗi khối lúc nó trồi (0,4 s), to dần về cuối.',
          dust: 'Mỗi khối trồi tung một cụm sương băng thấp, dẹt, lan ngang và tan trong 0,8 đến 1,3 s.',
          stones: 'Vài mảnh băng nhỏ cùng kiểu (không viền) văng lên từ chân mỗi khối, nhiều và to hơn về cuối, rơi nặng, nảy một lần rồi nằm lại.',
        };
        ELEMENTS.push(theme(E2, { id: 'ice2', name: 'Băng 2', title: 'Núi băng trồi (như Đất 2)', pal: pal2, accent: '#8fdcff',
          shape: 'Giống hệt Đất 2: chín khối, bốn dáng đá tù chọn từ bộ đá mẫu (trụ đỉnh bằng, đá nhọn tù, khối dẹt có bậc, đá tròn), góc bo, xếp thành ngọn núi nhỏ; mỗi khối giữ nguyên hình, trồi thẳng lên chậm dần, cuối cùng lún xuống. Đất nứt thành rãnh hình nêm có nhánh.',
          colour: iceCol }, Object.assign({}, d2, { pillars: 'Thân chính: chín khối băng của Đất 2 (trụ, nhọn tù, khối dẹt, tròn; góc bo), trong suốt 80 %, ba mặt tô cứng màu băng, quầng xanh nhạt, dải sáng chéo trong thân; trồi thẳng lên khỏi đất, chậm dần, không đổi dáng; chân đội tuyết sương lên.' })));
        ELEMENTS.push(theme(E3, { id: 'ice3', name: 'Băng 3', title: 'Dư chấn băng trồi theo đường (như Đất 3)', pal: pal2, accent: '#8fdcff',
          shape: 'Giống hệt Đất 3: nhân vật đập xuống bên trái, đường nứt chạy sang phải, mười một cụm băng trồi lần lượt dọc đường, nhỏ ở đầu và to dần, khoảng cách dãn theo cỡ, nghiêng về phía trước và trượt ra theo trục của chúng; dáng đá tù như Đất 3 (tròn, nhọn tù, mảnh dài).',
          colour: iceCol }, Object.assign({}, d3, { rocks: 'Thân chính: các khối băng dáng Đất 3 (tròn, nhọn tù, mảnh dài; góc bo), trong suốt 80 %, ba mặt tô cứng màu băng, nghiêng 18 đến 29 độ về phía trước, lần lượt trượt ra khỏi đất, nhỏ ở đầu, to dần, giữ nguyên hình; lún xuống theo cùng thứ tự.' })));
        ELEMENTS.push(theme(E2, { id: 'ice4', name: 'Băng 4 (nhọn)', title: 'Núi băng nhọn trồi', pal: pal2, accent: '#8fdcff',
          shape: 'Bố cục và chuyển động như Băng 2 (Đất 2) nhưng mọi khối là băng nhọn, ba dáng chọn từ bộ đá mẫu: lăng trụ cao đỉnh nhọn (thay trụ và khối dẹt, hẹp hơn và cao hơn một chút), đá tam giác (thay đá nhọn tù) và đá sừng nhọn lệch một bên (thay đá tròn); góc ở đỉnh nhọn sắc, không bo.',
          colour: iceCol }, Object.assign({}, d2, { pillars: 'Thân chính: chín khối băng nhọn (lăng trụ đỉnh nhọn, tam giác, sừng lệch), đỉnh sắc, trong suốt 80 %, ba mặt tô cứng màu băng (mặt sáng là mặt vát bên trái đỉnh), quầng xanh nhạt, dải sáng chéo; trồi thẳng lên chậm dần, không đổi dáng; chân đội tuyết sương.' }),
          { column: 'crystal', block: 'crystal', spire: 'fang', boulder: 'horn' }));
        ELEMENTS.push(theme(E3, { id: 'ice5', name: 'Băng 5 (nhọn)', title: 'Dư chấn băng nhọn theo đường', pal: pal2, accent: '#8fdcff',
          shape: 'Đường dư chấn như Băng 3 (Đất 3) nhưng mọi khối là băng nhọn: hai cụm đầu là sừng nhọn nhỏ, sau đó xen kẽ lăng trụ đỉnh nhọn và đá tam giác; viên phụ bên cạnh là sừng nhọn. Nghiêng về phía trước và trượt ra theo trục, đỉnh sắc như mũi giáo băng.',
          colour: iceCol }, Object.assign({}, d3, { rocks: 'Thân chính: khối băng nhọn (sừng, lăng trụ đỉnh nhọn, tam giác), đỉnh sắc, trong suốt 80 %, ba mặt tô cứng màu băng, nghiêng về phía trước, lần lượt trượt ra khỏi đất, nhỏ ở đầu, to dần; lún xuống theo cùng thứ tự.' }),
          { boulder: 'horn', shard: 'crystal', spire: 'fang' }));
      }
    }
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
  // Review of 2026-12-18: a skull-headed comet from a sheet of grey poison concept sketches (ref/vfx/poison/poison-sketches.png),
  // trailing flame tongues and dark smoke, bursting into a spiky star and leaving a pool as big as the approved "Độc" pool.
  // Drawn the way the approved effects are: smooth vector shapes, two stacked flat tones with smooth linear gradients,
  // NO dark outline, glow = the shape itself blurred and added. One green family, no purple.
  // (The spike-crown and bubbling-pool cards of the same round were dropped by the user.)
  {
    const PZ = { deep: '#0f3d24', dark: '#1f7034', mid: '#3aae46', body: '#76da4e', light: '#b8f46a', pale: '#eeffc8', glow: '#7dff52', smoke: '#173f2a' };
    const pal = ['#0f3d24', '#1f7034', '#3aae46', '#76da4e', '#b8f46a', '#eeffc8', '#ffffff'];
    const OFF = 6000;
    const LPOOL2 = lut([[.06, '#5cc04a', 0], [.18, '#4aa83f', .55], [.4, '#2f8236', .68], [.7, '#276f30', .72]], .1);   // same ramp as the approved "Độc" pool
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

    function drawDrops(c, list, t, G = 1100) {
      for (const p of list) {
        const a = t - p.t0; if (a < 0) continue;
        const x = p.x + p.vx * a, y = p.y + p.vy * a + .5 * G * a * a, vy = p.vy + G * a;
        if (y > p.gy) { const b = a - (p.gy - p.y > 0 ? 0 : 0); const st = Math.max(0, 1 - (y - p.gy) / 30); if (st > 0) { c.fillStyle = rgba(PZ.mid, .6 * st); c.beginPath(); c.ellipse(x, p.gy, p.r * 1.8, p.r * .6, 0, 0, TAU); c.fill(); } continue; }
        drop(c, x, y, p.vx, vy, p.r, 1);
      }
    }
    /* ---- Độc: đầu lâu bay ---- */
    // the sticky goo of the approved "Độc", copied as is: a glob flies on a parabola with a tail of smaller blobs a
    // moment behind it, lands, squashes into a slow thick blob and stays; same ramp and the same top-left lighting
    const GG = 900;
    const LGOO2 = lut([[.06, '#3f9e3c', 0], [.2, '#45a83e', .96], [.4, '#62c447', 1], [.6, '#8fdf58', 1], [.8, '#c4f57a', 1], [.95, '#efffd0', 1]], .1);
    function gooAt(b, t, lag) {
      const a = t - b.t0 - lag; if (a < 0) return null;
      const tl = b.land;
      if (a < tl) { const vy = b.vy + GG * a; return { x: b.x + b.vx * a, y: b.y + b.vy * a + .5 * GG * a * a, vx: b.vx, vy, st: 1 + Math.min(Math.hypot(b.vx, vy) * .0012, .7) }; }
      const u = smooth(0, .35, a - tl);
      return { x: b.x + b.vx * tl, y: b.gy, vx: 1, vy: 0, st: 1, sy: lerp(1, .38, u), spread: 1 + .7 * u, sink: a - tl };
    }
    function gooField(t, globs, fade) {
      const bl = [];
      for (const b of globs) for (let k = 0; k <= b.tail; k++) {
        const q = gooAt(b, t, k * .035); if (!q) continue;
        if (q.sink != null && k) continue;
        const sink = q.sink != null ? Math.exp(-.35 * q.sink) : 1;
        bl.push({ x: q.x, y: q.y, vx: q.vx, vy: q.vy, st: q.st, sy: q.sy || 1, r: b.r * (1 - k * .22) * (q.spread || 1) * sink, w: fade });
      }
      return bl.length ? metaballs(P.x - 220, P.y - 260, P.x + 220, P.y + 50, 2, bl) : null;
    }
    function gooShade(Gd) {
      const g = Gd.g, C = Gd.cols, R = Gd.rows, cap = v => v > 2.2 ? 2.2 : v;
      return (v, i, j) => {
        if (v < .72) return v < .55 ? 0 : (v - .55) / .17 * .12;
        const a = cap(g[Math.max(j - 2, 0) * C + Math.max(i - 2, 0)]), b = cap(g[Math.min(j + 2, R - 1) * C + Math.min(i + 2, C - 1)]);
        return lerp(.17, .46 + clamp((b - a) * .34, -.2, .46), smooth(.98, 1.3, v));
      };
    }
    {
      const dur = 2.4, t0 = .05, fl = .6, hit = t0 + fl, A = [30, 250], B = [P.x - 6, P.y - 42], LAG = .016, NT = 14;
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
            globs: arr(11, () => { const p = { t0: hit + r.r(0, .04), x: B[0] + r.r(-10, 10), y: B[1] + r.r(-6, 6), vx: r.r(-210, 230) + 40, vy: -skew(r, 120, 340, 1.3), r: skew(r, 5, 11, 1.4), gy: P.y + r.r(-14, 30), tail: r.i(1, 3) }; p.land = land({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, gy: p.gy }, GG); return p; })
              .concat(arr(12, () => { const p = { t0: hit + r.r(0, .05), x: B[0], y: B[1], vx: r.r(-260, 280), vy: -r.r(180, 420), r: skew(r, 2.5, 4.5, 1.6), gy: P.y + r.r(-12, 32), tail: 0 }; p.land = land({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, gy: p.gy }, GG); return p; })),
          };
        },
        layers: [
          { id: 'pool', name: 'Vũng độc', role: 'Vết đất', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Vũng độc to như vũng của thẻ "Độc": trường nhiễu quanh chân mục tiêu, mép loang theo nhiễu và trôi chậm, lòng xanh rêu trong mờ, mép sáng hơn nhạt dần. Loang ra có vượt quá ngay khi trúng, co lại một phần tư rồi tan ở cuối.',
            draw(c, t) {
              const g = ease.outBack(inv(hit, hit + .4, t), 1.2) * (1 - .25 * inv(hit + .6, dur, t)), a = 1 - inv(dur - .35, dur, t);
              if (g <= 0) return;
              const Gd = field(P.x - 150, P.y - 50, P.x + 150, P.y + 55, 2, (x, y) => {
                const dx = (x - P.x) / (110 * g), dy = (y - P.y - 4) / (110 * g * K * 1.05), d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
                return (1 - d + .3 * fbm(Math.cos(th) * 1.6 + t * .15, Math.sin(th) * 1.6 + d * 1.2, 2)) * 1.3 * a;
              });
              paint(c, Gd, LPOOL2);
            } },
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
          { id: 'goo', name: 'Cục độc văng', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Như thẻ "Độc": cục bùn độc to nhỏ văng ra từ chỗ trúng theo đường parabol, mỗi cục kéo đuôi dính rồi đứt; chạm đất thì bẹt chậm, nằm lại trên vũng và teo dần, tan ở cuối. Cùng dải màu và ánh sáng giả từ trên trái.',
            draw(c, t, S) { const Gd = memo(S, 'goo', t, () => gooField(t, S.globs, 1 - inv(dur - .5, dur, t))); if (Gd) paint(c, Gd, LGOO2, gooShade(Gd)); } },
          { id: 'drops', name: 'Giọt độc', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Giọt hình giọt lệ văng ra từ chỗ trúng, rơi xuống đất thành vệt nhỏ.',
            draw(c, t, S) { drawDrops(c, S.drops, t, 900); } },
        ],
      });
    }
    /* ---- Dải độc: một dải độc chảy loang sát mặt đất (theo concept "Poison Projectile", không đầu lâu) ---- */
    // Review of 2026-12-18: the longest strip of ref/vfx/poison/poison-stream-concept.png laid on the ground for the
    // side view: a long puddle of poison flows from the left past the target, its front a round liquid lobe (not a
    // flying spear). Lime rim, darker mottled patches flowing inside, small flame tongues and bubbles rising from it,
    // drops splashing at the front; it stays like a puddle, then dries from the tail and fades. No outline.
    {
      const dur = 2.4, t0 = .08, run = .6, XS = 6, XE = P.x + 170, WM = 140, F0 = 1.55, NQ = 32;
      const fH = x => clamp((x - XS) / (XE - XS), 0, 1);
      const headX = t => lerp(XS, XE, ease.outC(inv(t0, t0 + run, t)));
      const headAt = x => t0 + run * (1 - Math.cbrt(1 - fH(x) * .999));          // when the front passes x
      const hit = headAt(P.x);
      const yAt = x => P.y + 6 + 5 * Math.sin(x * .013 + 1.2);                    // centre on the ground, a gentle meander in depth
      const prof = q => lerp(.55, 1, smooth(0, .3, q)) * (1 - .25 * smooth(.75, 1, q));
      // the puddle at time t: world half-width per point (screen height = width * K), outline with a round front lobe
      function strip(S, t) {
        return memo(S, 'strip', t, () => {
          if (t < t0 || t > dur) return null;
          const xh = headX(t), xt = XS, len = xh - xt; if (len < 6) return null;
          const dry = inv(F0, dur, t), shrink = 1 - .4 * dry, a = 1 - dry;
          const cl = [], w = [];
          for (let i = 0; i <= NQ; i++) {
            const q = i / NQ, x = lerp(xt, xh, q), sp = smooth(0, .5, t - headAt(x));
            cl.push([x, yAt(x)]); w.push(WM / 2 * prof(q) * (.5 + .5 * sp) * shrink * Math.min(1, len / 60));
          }
          const edge = (k, ph) => {
            const far = [], near = [], s = t * 2.5;
            for (let i = 0; i < NQ; i++) {
              const q = i / NQ, n1 = n2(q * 8 - s + ph, 1.3), n0 = n2(q * 7 - s + ph, 7.7);
              far.push([cl[i][0], cl[i][1] - w[i] * K * k * (1 + .35 * n1)]); near.push([cl[i][0], cl[i][1] + w[i] * K * k * (1 + .25 * n0)]);
            }
            // round front lobe: half an ellipse on the ground (radius = half-width, flattened by K), wobbling
            const W = w[NQ] * k, cap = [];
            for (let j = 1; j < 8; j++) {
              const th = -Math.PI / 2 + j / 8 * Math.PI, wob = 1 + .12 * n2(j * .9 + ph, t * 3);
              cap.push([cl[NQ][0] + Math.cos(th) * W * 1.3 * wob, cl[NQ][1] + Math.sin(th) * W * K * wob]);
            }
            return smoothPath(far.concat(cap, near.reverse()));
          };
          return { cl, w, xh, a, outer: edge(1, 0), inner: edge(.72, 3.1), core: edge(.36, 6.2) };
        });
      }
      function blob(cx, cy, rx, ry, sd, t) {
        const pts = [], n = 9;
        for (let i = 0; i < n; i++) { const th = i / n * TAU, k = 1 + .28 * n2(Math.cos(th) * 1.3 + sd, Math.sin(th) * 1.3 + t * .6); pts.push([cx + Math.cos(th) * rx * k, cy + Math.sin(th) * ry * k]); }
        return smoothPath(pts);
      }
      ELEMENTS.push({
        id: 'poison_stream', name: 'Dải độc', title: 'Dải độc chảy loang sát mặt đất như vũng nước (theo concept, không đầu lâu)', dur, hit, pal, accent: PZ.light,
        shape: 'Một dải độc dài nằm sát mặt đất như vũng nước: chảy từ bên trái qua chân mục tiêu, đầu dải là một thùy tròn của chất lỏng (không nhọn, không bay lên), mép hai bên gợn và trôi. Mép ngoài xanh chanh, lòng xanh lá có mảng xanh sẫm loang trôi về phía trước, lõi sáng dọc giữa. Trên mặt vũng bốc lên lưỡi lửa độc nhỏ và bọt, giọt độc toé lên ở đầu dải khi nó chảy tới. Dải nằm lại rồi khô dần và tan.',
        colour: 'Cùng họ xanh của "Độc" và "Đầu lâu độc", không tím, không viền tối: mép xanh chanh #b8f46a, lòng #3aae46, mảng loang #1f7034, lõi #eeffc8; quầng là chính dải làm nhòe #7dff52; vết đất thấm quanh vũng cùng dải màu vũng của "Độc".',
        timing: 'Chảy từ 0,08 s, đầu dải lan tới trong 0,6 s và chậm dần, qua chân mục tiêu ở ' + hit.toFixed(2).replace('.', ',') + ' s; mỗi đoạn nở rộng ra trong 0,5 s sau khi đầu dải đi qua. Nằm yên tới 1,55 s rồi co lại và tan tới 2,4 s.',
        shake: t => 2 * decay(t, hit, .2),
        build(seed) {
          const r = rng(seed + 733);
          const along = (n, a, b) => arr(n, i => lerp(a, b, (i + r.r(.1, .9)) / n));
          return {
            mott: arr(9, i => ({ q0: i / 9 + r.r(0, .06), side: r.r(-.45, .45), rx: r.r(16, 30), ry: r.r(.22, .38), sd: r.r(0, 50) })),
            tongues: along(13, XS + 50, XE - 10).map(x => ({ x, side: r.r(-.6, .4), len: r.r(20, 40), w: r.r(7, 12), ph: r.r(0, 1), sp: r.r(1.4, 2.4), cur: r.r(-.5, .5) })),
            wisps: along(8, XS + 60, XE - 20).map(x => ({ x, t0: r.r(.6, 1.5), vx: -r.r(15, 40), vy: -r.r(30, 55), len: r.r(16, 26), w: r.r(5, 8), cur: r.r(-.8, .8) })),
            drops: along(20, XS + 60, XE + 10).map(x => { const th = headAt(Math.min(x, XE)); return { t0: th + r.r(0, .05), x: Math.min(x, XE) + r.r(-4, 8), y: yAt(x) - r.r(2, 8), vx: r.r(40, 170), vy: -r.r(110, 270), r: r.r(1.8, 3.6), gy: yAt(x) + r.r(-10, 14) }; }),
            beads: along(10, XS + 60, XE - 20).map(x => ({ t0: r.r(.3, 1.6), x, y: yAt(x) + r.r(-8, 4), vx: -r.r(4, 14), vy: -r.r(14, 30), rx: r.r(3.5, 6.5), ry: r.r(2.5, 4), life: r.r(.6, 1) })),
          };
        },
        layers: [
          { id: 'stain', name: 'Đất thấm độc', role: 'Vết đất', blend: 'normal', back: true, t: [t0 + .05, dur],
            desc: 'Vết đất thấm quanh vũng, rộng hơn vũng một chút: hiện ngay sau khi đầu dải chảy qua từng đoạn, mép loang theo nhiễu, cùng dải màu vũng của "Độc"; còn lại sau khi vũng khô rồi tan ở 0,4 s cuối.',
            draw(c, t) {
              const a = 1 - inv(dur - .4, dur, t); if (a <= 0) return;
              const Gd = field(0, P.y - 30, XE + 70, P.y + 44, 2, (x, y) => {
                const g = smooth(0, .5, t - headAt(Math.min(x, XE)) - .03); if (g <= 0) return 0;
                const ends = smooth(XS + 20, XS + 80, x) * (1 - smooth(XE + 20, XE + 62, x));
                const hh = (WM * .62 * K + 6 * fbm(x * .02, 3.3, 2)) * (.55 + .45 * g);
                return ((1 - Math.abs(y - yAt(x)) / hh) * 1.3 + .22 * fbm(x * .025 + t * .1, y * .05, 2)) * g * ends * a;
              });
              paint(c, Gd, LPOOL2);
            } },
          { id: 'glow', name: 'Quầng độc', role: 'Phát sáng', blend: 'normal', back: true, t: [t0, dur],
            desc: 'Quầng xanh chanh mềm quanh vũng: chính hình vũng làm nhòe.',
            draw(c, t, S) { const s = strip(S, t); if (s) soft(c, s.outer, PZ.glow, .45 * s.a, 12); } },
          { id: 'body', name: 'Vũng dải độc', role: 'Thân', blend: 'normal', back: true, t: [t0, dur],
            desc: 'Thân vũng nằm sát đất: mép ngoài xanh chanh, lớp trong xanh lá 72 % bề ngang; đuôi bên trái nhạt dần, sáng dần về đầu dải. Mép xa gợn mạnh hơn mép gần, đầu dải là thùy tròn lắc nhẹ như chất lỏng đang chảy.',
            draw(c, t, S) {
              const s = strip(S, t); if (!s) return;
              const x0 = XS, x1 = s.xh + 20, y = P.y;
              c.fillStyle = grad(c, x0, y, x1, y, [[0, PZ.mid, 0], [.15, PZ.body, .8 * s.a], [.7, PZ.light, .95 * s.a], [1, PZ.light, s.a]]); c.fill(s.outer);
              c.fillStyle = grad(c, x0, y, x1, y, [[0, PZ.dark, 0], [.18, PZ.mid, .9 * s.a], [.75, PZ.body, .95 * s.a], [1, PZ.body, s.a]]); c.fill(s.inner);
            } },
          { id: 'mottle', name: 'Mảng loang', role: 'Chi tiết', blend: 'normal', back: true, t: [t0, dur],
            desc: 'Mảng xanh sẫm hình hữu cơ trong lòng vũng (cắt theo lớp trong), dẹt theo mặt đất, trôi chậm về phía đầu dải và biến dạng; nhạt dần ở đuôi và ở đầu.',
            draw(c, t, S) {
              const s = strip(S, t); if (!s) return;
              c.save(); c.clip(s.inner);
              for (const m of S.mott) {
                const q = (m.q0 + t * .12) % 1, i = Math.min(NQ, Math.round(q * NQ)), w = s.w[i];
                const a = smooth(.06, .2, q) * (1 - smooth(.82, .97, q)) * .95 * s.a;
                if (a <= .02 || w < 6) continue;
                const cx = s.cl[i][0], cy = s.cl[i][1] + m.side * w * K;
                const p = blob(cx, cy, m.rx, w * K * m.ry * 2, m.sd, t);
                c.fillStyle = grad(c, cx, cy - w * K * .4, cx, cy + w * K * .4, [[0, PZ.deep, a * .8], [1, PZ.dark, a * .7]]); c.fill(p);
              }
              c.restore();
            } },
          { id: 'core', name: 'Lõi sáng', role: 'Lõi', blend: 'normal', back: true, t: [t0, dur],
            desc: 'Dải sáng trắng xanh hẹp dọc giữa vũng, rõ nhất gần đầu dải như mặt chất lỏng phản sáng, cộng một vệt sáng mảnh dọc mép xa.',
            draw(c, t, S) {
              const s = strip(S, t); if (!s) return;
              c.fillStyle = grad(c, XS, P.y, s.xh + 20, P.y, [[0, PZ.light, 0], [.4, PZ.light, .25 * s.a], [.85, PZ.pale, .7 * s.a], [1, PZ.pale, .8 * s.a]]); c.fill(s.core);
              const cl = [], ws = [], i0 = Math.round(NQ * .25);
              for (let i = i0; i <= NQ - 2; i++) { cl.push([s.cl[i][0], s.cl[i][1] - s.w[i] * K * .55]); ws.push(2.2 * Math.sin(Math.PI * (i - i0) / (NQ - 2 - i0)) + .2); }
              if (cl.length > 2) { c.fillStyle = rgba(PZ.pale, .6 * s.a); c.fill(ribbonPath(cl, ws)); }
            } },
          { id: 'tongues', name: 'Lưỡi lửa độc', role: 'Viền', blend: 'normal', t: [t0, dur - .3],
            desc: 'Lưỡi lửa độc nhỏ bốc lên từ mặt vũng ở chỗ đầu dải đã chảy qua, nghiêng về sau (ngược chiều chảy), mọc rồi rút theo nhịp riêng, nhỏ dần khi vũng khô. Màu xanh lá ở gốc ra trong suốt ở ngọn.',
            draw(c, t, S) {
              const s = strip(S, t); if (!s) return;
              for (const g of S.tongues) {
                if (g.x > s.xh - 6) continue;
                const q = (g.x - XS) / (s.xh - XS), i = Math.min(NQ, Math.round(q * NQ)), w = s.w[i];
                const grow = smooth(0, .25, t - headAt(g.x)), u = (t * g.sp + g.ph) % 1, L = g.len * Math.sin(Math.PI * u) * grow * s.a;
                if (L < 3) continue;
                const bx = g.x, by = yAt(g.x) + g.side * w * K, cl = [], ws = [];
                for (let k = 0; k <= 6; k++) {
                  const v = k / 6, bend = g.cur * v * v + Math.sin(t * 9 + k * .7 + g.ph * 9) * .18 * v;
                  cl.push([bx - Math.sin(.45 + bend) * L * v, by - Math.cos(.45 + bend) * L * v]); ws.push(g.w * (1 - v) ** 1.2 + .3);
                }
                const e = cl[6];
                c.fillStyle = grad(c, bx, by, e[0], e[1], [[0, PZ.body, .9], [.5, PZ.mid, .65], [1, PZ.mid, 0]]); c.fill(ribbonPath(cl, ws));
              }
            } },
          { id: 'wisps', name: 'Lưỡi bay tàn', role: 'Hạt', blend: 'normal', t: [.5, dur],
            desc: 'Thỉnh thoảng một lưỡi lửa tách khỏi mặt vũng, bay lên và về sau, cong, thu nhỏ và tan trong 0,6 s.',
            draw(c, t, S) {
              for (const g of S.wisps) {
                const a = t - g.t0; if (a < 0 || a > .6) continue;
                const k = 1 - a / .6, bx = g.x + g.vx * a, by = yAt(g.x) - 10 + g.vy * a, L = g.len * (.5 + .5 * k), cl = [], ws = [];
                for (let j = 0; j <= 5; j++) { const v = j / 5, bend = g.cur * v * v; cl.push([bx - Math.sin(.4 + bend) * L * v, by - Math.cos(.4 + bend) * L * v]); ws.push(g.w * k * (1 - v) ** 1.2 + .2); }
                const e = cl[5];
                c.fillStyle = grad(c, bx, by, e[0], e[1], [[0, PZ.body, .85 * k], [1, PZ.mid, 0]]); c.fill(ribbonPath(cl, ws));
              }
            } },
          { id: 'beads', name: 'Bọt độc', role: 'Hạt', blend: 'normal', t: [.3, dur],
            desc: 'Giọt bầu dục có chấm sáng nổi lên từ mặt vũng, trôi chậm lên và về sau, nhỏ dần rồi tan.',
            draw(c, t, S) {
              for (const b of S.beads) {
                const a = t - b.t0; if (a < 0 || a > b.life) continue;
                const k = Math.sin(Math.PI * a / b.life), x = b.x + b.vx * a, y = b.y + b.vy * a, rx = b.rx * (.6 + .4 * k), ry = b.ry * (.6 + .4 * k);
                const p = new Path2D(); p.ellipse(x, y, rx, ry, -.2, 0, TAU);
                c.fillStyle = grad(c, x, y - ry, x, y + ry, [[0, PZ.light, k], [1, PZ.mid, k]]); c.fill(p);
                c.fillStyle = rgba(PZ.pale, .7 * k); c.beginPath(); c.ellipse(x - rx * .3, y - ry * .3, rx * .3, ry * .3, -.2, 0, TAU); c.fill();
              }
            } },
          { id: 'drops', name: 'Giọt toé', role: 'Hạt', blend: 'normal', t: [t0, dur],
            desc: 'Giọt độc hình giọt lệ toé lên từ đầu dải khi nó chảy tới, bay về phía trước theo parabol rồi rơi lại xuống thành vệt nhỏ.',
            draw(c, t, S) { drawDrops(c, S.drops, t, 900); } },
        ],
      });
    }
  }

  /* ============================ WIND ============================ */
  // Four trial wind styles (2026-12-18), each built from an approved drawing recipe (see
  // docs/tools/element_vfx_lab/element-vfx-lab-stroke-techniques.md): A = rebuilt from a reference (fire's method),
  // B = flat vector projectile (water ball + poison tongues), C = bands wrapped on a cylinder with back and front
  // halves (lightning wrap), D = ground strip (rain strip, Earth 3 line). One family of colours, no dark outlines:
  // teal tones in normal blend so the wind reads on a light background, glow only as the blurred shape.
  {
    const OFF = 6000;
    const WD = { deep: '#2a8a7a', mid: '#4fc0a8', cyan: '#9ee8d2', ice: '#effff9', glow: '#8dffe0', far: '#2fc9a6',
      pale: '#d8fff2', dust0: '#b9c9b2', dust1: '#dfe8d6', leaf0: '#5f9a3a', leaf1: '#9fd45a' };
    const pal = ['#1f5f56', '#2a8a7a', '#4fc0a8', '#7fdcc4', '#9ee8d2', '#d8fff2', '#ffffff'];
    // the house glow: the path drawn far off-canvas so only its blurred shadow lands (blur in lab px)
    function soft(c, path, colr, a, blur) {
      if (a <= .002 || !path) return;
      const m = c.getTransform(), sc = Math.hypot(m.a, m.b) || 1;
      c.save(); c.translate(-OFF / sc, 0); c.fillStyle = '#000';
      c.shadowColor = rgba(colr, Math.min(1, a)); c.shadowBlur = blur * sc; c.shadowOffsetX = OFF * m.a / sc; c.shadowOffsetY = OFF * m.b / sc;
      c.fill(path); c.restore();
    }
    // a smooth path through points (Catmull-Rom as Bezier); indices in `sharp` stay as corners (blade tips)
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
    // a tapered ribbon along a centreline (one width per point), as one smooth closed path with pointed ends
    function ribbonPath(cl, ws) {
      const n = cl.length, L = [], R = [];
      for (let i = 0; i < n; i++) {
        const a = cl[Math.max(0, i - 1)], b = cl[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = ws[i] / 2;
        L.push([cl[i][0] - dy / l * w, cl[i][1] + dx / l * w]); R.push([cl[i][0] + dy / l * w, cl[i][1] - dx / l * w]);
      }
      return smoothPath(L.concat(R.reverse()), new Set([0, n]));
    }
    const lens = (n, w, p = 1) => arr(n, i => w * Math.sin(Math.PI * i / (n - 1)) ** p);
    // a wind streak: outer teal band + thinner pale core, fading from head to tail (head = last point)
    function streak(c, cl, ws, a, core = .45) {
      if (cl.length < 3 || a <= .01) return;
      const h = cl[cl.length - 1], e = cl[0];
      c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.mid, .85], [.6, WD.mid, .55], [1, WD.mid, 0]], a); c.fill(ribbonPath(cl, ws));
      c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.ice, .95], [.5, WD.pale, .6], [1, WD.pale, 0]], a); c.fill(ribbonPath(cl, ws.map(w => w * core)));
    }
    // a curl hook: a short line that rolls into a spiral at its end (the tip of an eddy)
    function hook(x, y, ang, len, r0, turn, n = 22) {
      const pts = []; let px = x, py = y, a = ang;
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1), r = s < .45 ? 1e9 : r0 * (1.6 - s);
        const step = len / n; a += r > 1e8 ? 0 : turn * step / r;
        px += Math.cos(a) * step; py += Math.sin(a) * step; pts.push([px, py]);
      }
      return pts;
    }
    // small leaf: a two-tone lens with a light half, no outline
    function leaf(c, x, y, s, rot, a) {
      if (a <= .01) return;
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, .55 + .45 * Math.abs(Math.cos(rot * 1.7)));
      const p = new Path2D(); p.moveTo(-s, 0); p.quadraticCurveTo(0, -s * .62, s, 0); p.quadraticCurveTo(0, s * .62, -s, 0); p.closePath();
      c.fillStyle = rgba(WD.leaf0, a); c.fill(p);
      c.fillStyle = rgba(WD.leaf1, a); const q = new Path2D(); q.moveTo(-s, 0); q.quadraticCurveTo(0, -s * .62, s, 0); q.quadraticCurveTo(0, -s * .1, -s, 0); c.fill(q);
      c.restore();
    }
    // soft dust puff at ground level (two pale flat tones with soft edges, squashed by K)
    function dust(c, x, y, r, a) {
      if (a <= .01 || r <= 1) return;
      for (const [cl, k, al] of [[WD.dust0, 1, .42], [WD.dust1, .75, .22]]) {
        const g = c.createRadialGradient(x, y - r * .25 * k, 0, x, y - r * .25 * k, r * k);
        g.addColorStop(0, rgba(cl, al * a)); g.addColorStop(.45, rgba(cl, al * a * .75)); g.addColorStop(1, rgba(cl, 0));
        c.fillStyle = g; c.save(); c.translate(x, y - r * .25 * k); c.scale(1, .55); c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.restore(); c.fill();
      }
    }

    /* ---- shared kit for the layered wind (2026-12-19, after Vinh picked C as the best): every swirl is a set of
       tapered bands on 3D rings, split into a near half (bright, in front) and a far half (dark, behind), exactly
       like the tornado bands of C; small ripples, rolling eddies and lagged wake streaks add the detail ---- */
    // points of a ring of radius r around an axis that points along screen angle th, seen slightly from the side:
    // the axis component is flattened by f; depth (cos a) > 0 is the near side. Each point: [x, y, depth, s]
    function ringAt(cx, cy, th, r, f, a0, span, M = 22) {
      const ct = Math.cos(th), st = Math.sin(th), out = [];
      for (let k = 0; k <= M; k++) {
        const a = a0 + span * k / M, p = f * r * Math.cos(a), q = r * Math.sin(a);
        out.push([cx + p * ct - q * st, cy + p * st + q * ct, Math.cos(a), k / M]);
      }
      return out;
    }
    // one band, drawn only where it is on the asked side (near or far), keeping the taper of the whole band
    function band(c, pts, w, al, front, prof = s => Math.sin(Math.PI * s) ** .7) {
      if (al <= .01) return;
      let cur = [];
      const flush = () => {
        if (cur.length > 2) {
          const cl = cur.map(q => [q[0], q[1]]), ws = cur.map(q => w * prof(q[3]) + .4), h = cl[cl.length - 1], e = cl[0];
          if (front) {
            c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.mid, .95], [1, WD.mid, .5]], al); c.fill(ribbonPath(cl, ws));
            c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.ice, .95], [1, WD.pale, .35]], al); c.fill(ribbonPath(cl, ws.map(x => x * .42)));
          } else {
            c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.deep, .7], [1, WD.deep, .3]], al); c.fill(ribbonPath(cl, ws));
            c.fillStyle = rgba(WD.mid, .45 * al); c.fill(ribbonPath(cl, ws.map(x => x * .35)));
          }
        }
        cur = [];
      };
      for (const q of pts) { if ((q[2] > 0) === front) cur.push(q); else flush(); }
      flush();
    }
    // a ripple (small comma of air) on an arc of radius r, from angle rot over span
    function ripple(c, x, y, r, rot, span, w, al, n = 12) {
      const cl = arr(n, k => { const a = rot + span * k / (n - 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
      streak(c, cl, lens(n, w, .8), al);
    }
    // a rolling eddy: three nested partial arcs turning together, like a curl of air rolling forward
    function eddy(c, x, y, R, rot, al, w = 6, sy = 1) {
      for (let i = 0; i < 3; i++) {
        const r = R * (1 - .3 * i), a0 = rot + i * 2.1, n = 16;
        const cl = arr(n, k => { const a = a0 + (2.2 - .3 * i) * k / (n - 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r * sy]; });
        streak(c, cl, lens(n, w * (1 - .25 * i), .8), al * (1 - .2 * i));
      }
    }
    // ripples that a moving thing sheds: each is born at the source at its own time, drifts and turns, then fades
    function shed(c, list, posAt, t, life = .38) {
      for (const p of list) {
        const a = t - p.t0; if (a < 0 || a > life) continue;
        const o = posAt(p.t0); if (!o) continue;
        const k = a / life, x = o.x + p.ox + p.vx * a, y = o.y + p.oy + p.vy * a;
        ripple(c, x, y, p.r * (1 + .6 * k), p.rot + p.spin * a, 1.3 + .6 * k, p.w * (1 - .5 * k), Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k));
      }
    }

    /* ---- A. Gió xoáy chém: the swirl blade rebuilt from ref/vfx/swirl-slash (frost drawings) with the fire recipe ---- */
    {
      const D = G.VFX_WINDSWIRL;
      if (D) {
        const hit = .3, FPS = 20, S0 = .42, N = D.n, life = N / FPS, dur = 1.5, C = [P.x, P.y - 48];
        const cache = {};
        const pathOf = (i, l) => { const k = i + ':' + l; if (k in cache) return cache[k]; const d = D.frames[i] && D.frames[i][l]; return (cache[k] = d ? new Path2D(d) : null); };
        const cols = [WD.deep, WD.mid, WD.cyan, WD.ice];
        const fi = (t, t0) => Math.floor((t - t0) * FPS);
        const swirl = (c, t, t0, sx, sy, dx, dy, a, ids = [0, 1, 2, 3]) => {
          const i = fi(t, t0); if (i < 0 || i >= N) return;
          c.save(); c.translate(C[0] + dx, C[1] + dy); c.scale(sx, sy); c.globalAlpha = a;
          for (const l of ids) { const p = pathOf(i, l); if (p) { c.fillStyle = cols[l]; c.fill(p); } }
          c.restore();
        };
        const swirlGlow = (c, t, t0, sx, sy, dx, dy, a) => {
          const i = fi(t, t0); if (i < 0 || i >= N) return; const p = pathOf(i, 0); if (!p) return;
          const f = a * (1 - smooth(N * .55, N, i));
          c.save(); c.translate(C[0] + dx, C[1] + dy); c.scale(sx, sy);
          soft(c, p, WD.glow, .55 * f, 10); soft(c, p, WD.far, .4 * f, 30); c.restore();
        };
        const E2 = hit + .12, S2 = .3;
        ELEMENTS.push({
          id: 'wind_a', name: 'Gió A: xoáy chém', title: 'Lưỡi gió xoáy quanh mục tiêu (dựng lại từ ảnh)', dur, hit, pal, accent: WD.mid,
          shape: 'Hình xoáy chém dựng lại từ ảnh tham khảo bằng đúng cách đã duyệt của "Lửa tái tạo 2": bốn tông lồng nhau, làm mượt theo hình kề trước sau, nhòe rồi lấy viền Bezier, bỏ các nét băng nứt mảnh. Một vòng xoáy lớn ôm quanh người, rồi một vòng nhỏ quay ngược bay sau ("nhiều mảnh hơn, không to hơn" như nước). Trước đó có vài sợi gió cuộn vào, sau đó còn mấy móc xoáy nhỏ trôi ra.',
          colour: 'Một họ xanh ngọc bạc hà: lớp ngoài #2a8a7a, giữa #4fc0a8, trong #9ee8d2, lõi gần trắng #effff9; không viền tối. Quầng sáng là chính hình xoáy làm nhòe (xanh ngọc sáng sát mép, xanh ngọc đậm loang xa). Bụi đất xám xanh nhạt.',
          timing: 'Báo trước 0,3 s (sợi gió cuộn vào tâm), xoáy lớn chạy đúng nhịp ảnh gốc, 12 hình ở 20 hình mỗi giây (0,6 s), xoáy nhỏ chậm 0,12 s, móc xoáy trôi ra và tan trong 0,6 s cuối.',
          shake: t => 3 * decay(t, hit + .1, .3) ** 2,
          build(seed) {
            const r = rng(seed);
            return {
              inflow: arr(6, i => ({ a0: i / 6 * TAU + r.r(-.3, .3), r0: r.r(130, 170), w: r.r(5, 8), sp: r.r(4, 6) * (i % 2 ? 1 : 1) })),
              hooks: arr(5, i => ({ a: -.6 + i / 5 * TAU * .9 + r.r(-.2, .2), rr: r.r(70, 100), t0: hit + .4 + i * .04, len: r.r(65, 90), r0: r.r(11, 16), w: r.r(6, 8), turn: r.s() > .3 ? 1 : -1 })),
              puffs: arr(5, i => ({ x: P.x + (i - 2) * 18 + r.r(-6, 6), vx: (i - 2) * r.r(30, 46), r: r.r(26, 36), t0: hit + .05 + r.r(0, .1) })),
            };
          },
          layers: [
            { id: 'inflow', name: 'Sợi gió cuộn vào', role: 'Báo trước', blend: 'normal', t: [0, hit + .1],
              desc: 'Sáu sợi gió cong (dải thon hai đầu nhọn, viền xanh ngọc, lõi trắng) xoáy vào tâm người, bán kính co dần và đậm dần tới lúc xoáy bung.',
              draw(c, t, S) {
                const k = smooth(0, hit, t), a = smooth(0, .15, t) * (1 - smooth(hit, hit + .1, t));
                for (const f of S.inflow) {
                  const R = f.r0 * (1 - .55 * k), a0 = f.a0 + t * f.sp, cl = arr(16, j => { const s = j / 15, an = a0 + s * 1.3; return [C[0] + Math.cos(an) * R * (1 + .15 * (1 - s)), C[1] + Math.sin(an) * R * .55]; });
                  streak(c, cl, lens(16, f.w, .8), a * .8);
                }
              } },
            { id: 'dust', name: 'Bụi chân', role: 'Hạt', blend: 'normal', back: true, t: [hit, dur],
              desc: 'Năm đám bụi mềm xám xanh nhạt bị gió hất ra hai bên sát đất, phanh dần, phình to và nhạt đi.',
              draw(c, t, S) {
                for (const p of S.puffs) { const a = t - p.t0; if (a < 0) continue; const u = 1 - Math.exp(-a * 3); dust(c, p.x + p.vx * u, P.y, p.r * (.6 + .9 * u), (1 - smooth(.2, 1, a)) * .9); }
              } },
            { id: 'glow', name: 'Quầng xoáy', role: 'Quầng sáng', blend: 'add', t: [hit, E2 + life],
              desc: 'Chính hình xoáy làm nhòe thật hai tầng (xanh ngọc sáng 10 px, xanh ngọc đậm 30 px), nhạt dần ở nửa sau.',
              draw(c, t) { swirlGlow(c, t, hit, S0, S0, 0, 0, 1); swirlGlow(c, t, E2, -S2, S2, 6, -16, .7); } },
            { id: 'swirl', name: 'Xoáy chém', role: 'Thân', blend: 'normal', t: [hit, hit + life],
              desc: 'Hình dựng lại: bốn tông lồng nhau (ngoài chứa giữa chứa trong chứa lõi), nên giữa hai tông chỉ có một đường mép mượt. Thu nhỏ 0,42 lần, tâm ở ngực mục tiêu.',
              draw(c, t) { swirl(c, t, hit, S0, S0, 0, 0, 1); } },
            { id: 'echo', name: 'Xoáy nhỏ ngược', role: 'Thân', blend: 'normal', t: [E2, E2 + life],
              desc: 'Cùng hình xoáy, lật ngang, nhỏ 0,3 lần, chậm 0,12 s và hơi lệch lên: thêm một mảnh cắt chiều ngược.',
              draw(c, t) { swirl(c, t, E2, -S2, S2, 6, -16, .9); } },
            { id: 'hooks', name: 'Móc xoáy tan', role: 'Tan biến', blend: 'normal', t: [hit + .4, dur],
              desc: 'Năm móc xoáy (đường thẳng cuộn tròn ở đầu) sinh trên vòng xoáy, trôi ra ngoài và lên, mọc dài rồi rút đuôi lại và tan.',
              draw(c, t, S) {
                for (const h of S.hooks) {
                  const a = t - h.t0; if (a < 0 || a > .6) continue;
                  const x = C[0] + Math.cos(h.a) * (h.rr + a * 50), y = C[1] + Math.sin(h.a) * (h.rr + a * 50) * .6 - a * 30;
                  const pts = hook(x, y, h.a + Math.PI / 2 * h.turn, h.len, h.r0, h.turn);
                  const g = smooth(0, .25, a), q = smooth(.3, .6, a), n = pts.length, i0 = Math.floor(q * (n - 3)), i1 = Math.max(i0 + 3, Math.floor(g * n));
                  const cl = pts.slice(i0, i1); streak(c, cl, lens(cl.length, h.w, .7), 1 - smooth(.45, .6, a) * .5);
                }
              } },
          ],
        });
      }
    }

    /* ---- B. Lưỡi gió bay (bản 2, 2026-12-19): the crescent blade inside a corkscrew of wind bands, with many
       layers of wake streaks and shed ripples, bursting into rings of air on the target ---- */
    {
      const hit = .5, dur = 1.7, Y = P.y - 52, X0 = 20, T0 = .06;
      function crescent(hh, th, k = 1) {
        const n = 14, pts = [];
        for (let i = 0; i < n; i++) { const s = i / (n - 1), y = (s - .5) * 2 * hh, x = th * (1 - (y / hh) ** 2) ** .75; pts.push([x, y * k]); }
        for (let i = n - 2; i > 0; i--) { const s = i / (n - 1), y = (s - .5) * 2 * hh, x = th * .22 * (1 - (y / hh) ** 2); pts.push([x, y * k * .9]); }
        return smoothPath(pts, new Set([0, n - 1]));
      }
      // flight: a shallow arc to the target, then straight on past it
      const fly = t => {
        const u = (t - T0) / (hit - T0); if (u < 0) return null;
        const x = X0 + (P.x - X0) * u, y = Y - 18 * Math.sin(Math.PI * Math.min(u, 1));
        return { x, y, u };
      };
      const dirAt = t => { const a = fly(t - .012), b = fly(t); return a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0; };
      const HH = 56, TH = 34;
      const fadeOf = u => u > 1 ? 1 - smooth(1, 1.5, u) : smooth(0, .1, u);
      // the corkscrew: helical strands wound round the path the blade has just flown (each point is where the
      // blade was a moment ago), turning fast, widening behind it like a trailing vortex; split near and far
      const TL = .3, NS = 44, STR = [[0, 1, 13], [Math.PI, 1, 10], [Math.PI / 2, 1.35, 5]];
      function spiral(c, t, front) {
        const g = fly(t); if (!g) return; const past = g.u > 1 ? g.u - 1 : 0;
        const al = smooth(0, .15, g.u) * (1 - smooth(.05, .45, past));
        for (const [ph, kr, w] of STR) {
          const pts = [];
          for (let j = NS; j >= 0; j--) {
            const tau = j / NS * TL, tt = t - .015 - tau, f = fly(tt); if (!f || f.u > 1.05 + past * .5) continue;
            const th = dirAt(tt), r = HH * kr * (.62 + .55 * tau / TL) * (1 + 1.4 * past), phi = -t * 18 + tau * 26 + ph;
            const a = f.x + Math.cos(th) * .6 * r * Math.cos(phi) - Math.sin(th) * r * Math.sin(phi), b = f.y + Math.sin(th) * .6 * r * Math.cos(phi) + Math.cos(th) * r * Math.sin(phi);
            pts.push([a, b, Math.cos(phi), 1 - j / NS]);
          }
          band(c, pts, w * (1 - .5 * smooth(0, .4, past)), al, front, s => s ** .9 * (1 - smooth(.92, 1, s) * .7));
        }
      }
      function impactRings(c, t, front) {
        for (let j = 0; j < 3; j++) {
          const a = t - hit - j * .06; if (a < 0 || a > .5) continue;
          const k = a / .5, r = 18 + 115 * (1 - Math.exp(-a * 6)) * (1 - .15 * j);
          band(c, ringAt(P.x + 8 + 30 * k, P.y - 52, 0, r, .32, front ? -Math.PI / 2 + j : Math.PI / 2 + j, Math.PI), 11 * (1 - k), 1 - k, front);
        }
      }
      ELEMENTS.push({
        id: 'wind_b', name: 'Gió B: lưỡi gió bay', title: 'Lưỡi gió bay trong vòng gió cuốn, nổ thành vòng khí khi trúng (bản 2)', dur, hit, pal, accent: WD.mid,
        shape: 'Lưỡi trăng khuyết ba tông nằm trong một lò xo gió: ba sợi gió thon xoắn quanh đường bay (cách vẽ dải của Gió C), mỗi điểm ở chỗ lưỡi vừa đi qua nên lò xo uốn theo đường bay và nở rộng dần về sau; nửa gần sáng vẽ trước, nửa xa tối vẽ sau. Phía sau có nhiều tầng: bảy vệt gió bám đường bay dài ngắn khác nhau, một dải khí rộng mờ, và các gợn gió nhỏ hình dấu phẩy bong ra, trôi về sau, xoay rồi tan. Phía trước là làn khí bị đẩy ôm mép. Trúng thì lò xo nở rộng và tan, ba vòng khí bùng quanh người, vệt chém, móc xoáy và bụi.',
        colour: 'Họ xanh ngọc của Gió C: nửa gần #4fc0a8 lõi #effff9, nửa xa #2a8a7a lõi #4fc0a8 mờ; lưỡi #4fc0a8, #9ee8d2, #effff9; quầng là chính lưỡi làm nhòe. Không viền tối.',
        timing: 'Bay 0,44 s theo cung thấp, lò xo quay khoảng 2,5 vòng mỗi giây; trúng ở 0,5 s: ba vòng khí nở cách nhau 0,06 s trong 0,5 s, lưỡi đi tiếp 0,2 s rồi tắt cả khối, móc xoáy và bụi tan trong khoảng 0,8 s.',
        shake: t => 5 * decay(t, hit, .3) ** 2,
        build(seed) {
          const r = rng(seed);
          return {
            wakes: arr(7, i => ({ oy: -.9 + i * .3 + r.r(-.05, .05), k0: r.i(1, 6), n: r.i(9, 18), w: r.r(3, 6.5), ph: r.r(0, TAU) })),
            rips: arr(30, i => ({ t0: T0 + .04 + i * (hit - T0) / 30 + r.r(0, .01), ox: r.r(-14, 6), oy: r.r(-1, 1) * HH * 1.05, vx: r.r(-140, -60), vy: r.r(-30, 30), r: r.r(6, 12), rot: r.r(0, TAU), spin: r.r(-9, 9), w: r.r(2.5, 4.2) })),
            cuts: arr(3, i => ({ ang: -.45 + i * .4 + r.r(-.08, .08), len: r.r(120, 160), w: r.r(9, 13), t0: hit + i * .04, dy: r.r(-20, 15) })),
            hooks: arr(6, i => ({ ang: -.9 + i * .36 + r.r(-.1, .1), d: r.r(40, 60), t0: hit + .06 + i * .03, len: r.r(70, 100), r0: r.r(12, 17), w: r.r(6, 8), turn: i < 3 ? -1 : 1 })),
            puffs: arr(4, i => ({ x: P.x + r.r(-10, 30), vx: r.r(20, 90), r: r.r(22, 32), t0: hit + r.r(0, .08) })),
          };
        },
        layers: [
          { id: 'dust', name: 'Bụi chân', role: 'Hạt', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Bụi mềm xám xanh bị hất về phía lưỡi gió bay tiếp, sát đất, phanh dần và tan.',
            draw(c, t, S) { for (const p of S.puffs) { const a = t - p.t0; if (a < 0) continue; const u = 1 - Math.exp(-a * 3); dust(c, p.x + p.vx * u, P.y, p.r * (.6 + u), (1 - smooth(.25, 1, a)) * .85); } } },
          { id: 'ringsB', name: 'Vòng khí (sau)', role: 'Va chạm', blend: 'normal', back: true, t: [hit, hit + .65],
            desc: 'Nửa xa của ba vòng khí bùng quanh người khi trúng, vẽ sau người.',
            draw(c, t) { impactRings(c, t, false); } },
          { id: 'coilB', name: 'Lò xo gió (sau)', role: 'Chuyển động', blend: 'normal', back: true, t: [0, hit + .4],
            desc: 'Nửa xa của ba sợi gió xoắn quanh đường bay: tối, mờ, vẽ sau người và sau lưỡi.',
            draw(c, t) { spiral(c, t, false); } },
          { id: 'wake', name: 'Vệt gió nhiều tầng', role: 'Chuyển động', blend: 'normal', t: [0, hit + .35],
            desc: 'Bảy vệt gió bám đường bay ở bảy độ cao, dài ngắn khác nhau và lượn nhẹ, cộng một dải khí rộng mờ ở giữa: mỗi điểm là chỗ lưỡi đã đi qua 0,016 s trước.',
            draw(c, t, S) {
              const g = fly(t); if (!g) return; const fd = fadeOf(g.u);
              const wide = []; for (let k = 16; k >= 0; k--) { const q = fly(t - k * .016); if (q && q.u <= 1.05) wide.push([q.x, q.y]); }
              if (wide.length > 3) { const h = wide[wide.length - 1], e = wide[0]; c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.pale, .35], [1, WD.pale, 0]], fd); c.fill(ribbonPath(wide, wide.map((_, i) => HH * 1.5 * (i / (wide.length - 1)) ** 1.5))); }
              for (const w of S.wakes) {
                const cl = [];
                for (let k = w.n + w.k0; k >= w.k0; k--) { const q = fly(t - k * .016); if (!q || q.u > 1.05) continue; const oy = w.oy + .1 * Math.sin(k * .55 + t * 9 + w.ph) * (k / (w.n + w.k0)); cl.push([q.x + TH * .1 * (1 - Math.abs(oy)), q.y + oy * HH * .95]); }
                if (cl.length > 3) streak(c, cl, cl.map((_, i) => w.w * (i / (cl.length - 1)) ** 1.2), fd * (g.u > 1 ? .6 : 1), .4);
              }
            } },
          { id: 'glow', name: 'Quầng lưỡi', role: 'Quầng sáng', blend: 'add', t: [0, hit + .35],
            desc: 'Chính hình lưỡi làm nhòe hai tầng.',
            draw(c, t) { const f = fly(t); if (!f) return; const fd = fadeOf(f.u); c.save(); c.translate(f.x, f.y); c.rotate(dirAt(t)); const p = crescent(HH, TH); soft(c, p, WD.glow, .6 * fd, 9); soft(c, p, WD.far, .35 * fd, 26); c.restore(); } },
          { id: 'blade', name: 'Lưỡi gió', role: 'Thân', blend: 'normal', t: [0, hit + .35],
            desc: 'Trăng khuyết ba tông chồng lệch về mép trước, nghiêng theo đường bay; qua người thì dài ra, mỏng đi và tắt cả khối.',
            draw(c, t) {
              const f = fly(t); if (!f) return; const fd = fadeOf(f.u); if (fd <= .01) return;
              const past = f.u > 1, hh = HH * (past ? 1 + .4 * (f.u - 1) : 1), th = TH * (past ? 1 - .6 * smooth(1, 1.5, f.u) : 1);
              c.save(); c.translate(f.x, f.y); c.rotate(dirAt(t));
              c.fillStyle = rgba(WD.mid, .9 * fd); c.fill(crescent(hh, th));
              c.fillStyle = rgba(WD.cyan, .95 * fd); c.save(); c.translate(th * .2, 0); c.fill(crescent(hh * .88, th * .78)); c.restore();
              c.fillStyle = rgba(WD.ice, fd); c.save(); c.translate(th * .45, 0); c.fill(crescent(hh * .72, th * .52)); c.restore();
              c.restore();
            } },
          { id: 'coilF', name: 'Lò xo gió (trước)', role: 'Chuyển động', blend: 'normal', t: [0, hit + .4],
            desc: 'Nửa gần của ba sợi gió xoắn (hai sợi chính, một sợi mảnh vòng ngoài): sáng, có lõi trắng, vẽ trước lưỡi; dày ở gần lưỡi, mảnh và rộng dần về sau, quay gần 3 vòng mỗi giây; qua người thì lò xo nở rộng rồi tan.',
            draw(c, t) { spiral(c, t, true); } },
          { id: 'air', name: 'Khí bị đẩy', role: 'Chuyển động', blend: 'normal', t: [0, hit],
            desc: 'Năm làn khí trắng xanh ôm mép trước, sinh sát mép, trượt về sau và rộng ra, nhọn hai đầu.',
            draw(c, t) {
              const f = fly(t); if (!f || f.u > 1) return; const fd = fadeOf(f.u);
              c.save(); c.translate(f.x, f.y); c.rotate(dirAt(t));
              for (let i = 0; i < 5; i++) {
                const p = ((t - T0) * 3.2 + i / 5) % 1, side = i % 2 ? 1 : -1, L = HH * (1.1 + .5 * p), vx = TH + 12 - 34 * p, al = .6 * Math.sin(Math.PI * p) * fd;
                const cl = arr(14, k => { const v = side * (k / 13) * L * .95; return [vx - v * v / (2 * HH * 1.1), v]; });
                c.fillStyle = rgba(WD.pale, al); c.fill(ribbonPath(cl, lens(14, 3.6)));
              }
              c.restore();
            } },
          { id: 'ripples', name: 'Gợn gió', role: 'Hạt', blend: 'normal', t: [0, hit + .5],
            desc: 'Ba mươi gợn gió nhỏ hình dấu phẩy bong ra từ lưỡi suốt đường bay, trôi về sau, xoay, nở ra rồi tan trong 0,38 s.',
            draw(c, t, S) { shed(c, S.rips, fly, t); } },
          { id: 'cuts', name: 'Vệt chém', role: 'Va chạm', blend: 'normal', t: [hit, hit + .45],
            desc: 'Ba vệt chém xéo qua người, mọc nhanh từ một đầu rồi rút đuôi lại, lệch nhịp 0,04 s.',
            draw(c, t, S) {
              for (const k of S.cuts) {
                const a = t - k.t0; if (a < 0 || a > .32) continue;
                const g = ease.outC(smooth(0, .08, a)), q = smooth(.12, .32, a), x = P.x, y = P.y - 50 + k.dy;
                const ca = Math.cos(k.ang), sa = Math.sin(k.ang), cl = arr(14, i => { const s = q + (g - q) * i / 13, d = (s - .5) * k.len; return [x + ca * d + sa * 10 * (s - .5) ** 2 * 4, y + sa * d - ca * 10 * (s - .5) ** 2 * 4]; });
                streak(c, cl, lens(14, k.w, .7), 1, .5);
              }
            } },
          { id: 'ringsF', name: 'Vòng khí (trước)', role: 'Va chạm', blend: 'normal', t: [hit, hit + .65],
            desc: 'Nửa gần của ba vòng khí: dải gió đứng quanh ngực mục tiêu, nở nhanh rồi chậm lại, trôi theo hướng lưỡi bay, mỏng và nhạt dần.',
            draw(c, t) { impactRings(c, t, true); } },
          { id: 'hooks', name: 'Móc xoáy', role: 'Tan biến', blend: 'normal', t: [hit, dur],
            desc: 'Sáu móc xoáy bắn ra sau người theo hướng lưỡi bay, cuộn tròn ở đầu, rút đuôi và tan.',
            draw(c, t, S) {
              for (const h of S.hooks) {
                const a = t - h.t0; if (a < 0 || a > .7) continue;
                const x = P.x + 10 + Math.cos(h.ang) * (h.d + a * 70), y = P.y - 50 + Math.sin(h.ang) * (h.d + a * 70) * .7;
                const pts = hook(x, y, h.ang, h.len, h.r0, h.turn), n = pts.length, i0 = Math.floor(smooth(.3, .7, a) * (n - 3)), i1 = Math.max(i0 + 3, Math.floor(smooth(0, .2, a) * n));
                const cl = pts.slice(i0, i1); streak(c, cl, lens(cl.length, h.w, .7), 1);
              }
            } },
        ],
      });
    }

    /* ---- C. Lốc xoáy 2: clean tapered bands on rings around a swaying axis, back half behind the target ---- */
    {
      const hit = .45, dur = 2.4, Ht = 210, R0 = 16, END = 1.75;
      const axis = (h, t) => P.x + 10 * Math.sin(h * .022 - t * 2.4) * (h / Ht) + 6 * Math.sin(t * 1.3) * (h / Ht) ** 2;
      const rad = h => R0 + .42 * h + 8 * (h / Ht) ** 2;
      // which part of the funnel is alive: grows up from the ground, then lifts off and thins from the bottom up
      const top = t => Ht * ease.outC(smooth(0, hit, t));
      const bot = t => Ht * .9 * ease.inQ(smooth(END, dur - .15, t));
      function bandPieces(b, t) {
        const h = b.h + (t > END ? (t - END) * 90 : 0); if (h > top(t) || h < bot(t)) return null;
        const r = rad(h) * (1 + .1 * Math.sin(t * 3 + b.ph)), cx = axis(h, t), cy = P.y - h, w = b.w * (.6 + .4 * h / Ht);
        const om = 7.5 - 3 * h / Ht, a0 = b.ph + t * om, M = 22, pts = [];
        for (let k = 0; k <= M; k++) { const an = a0 + b.span * k / M; pts.push([cx + Math.cos(an) * r, cy + Math.sin(an) * r * .26, Math.sin(an), k / M]); }
        const al = (1 - smooth(END - .1, dur - .15, t) * .9) * smooth(0, .12, top(t) - h + 1e-3 > 0 ? (top(t) - h) / 60 : 0);
        return { pts, w, al };
      }
      // split a band into runs on the near side (sin > 0) and the far side, keeping the taper of the whole band
      function runs(B, front) {
        const out = []; let cur = [];
        for (const q of B.pts) { if ((q[2] > 0) === front) cur.push(q); else { if (cur.length > 2) out.push(cur); cur = []; } }
        if (cur.length > 2) out.push(cur); return out;
      }
      const drawBands = (c, t, S, front) => {
        for (const b of S.bands) {
          const B = bandPieces(b, t); if (!B || B.al <= .01) continue;
          for (const run of runs(B, front)) {
            const cl = run.map(q => [q[0], q[1]]), ws = run.map(q => B.w * Math.sin(Math.PI * q[3]) ** .7 + .4);
            const h = cl[cl.length - 1], e = cl[0];
            if (front) {
              c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.mid, .95], [1, WD.mid, .5]], B.al); c.fill(ribbonPath(cl, ws));
              c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.ice, .95], [1, WD.pale, .35]], B.al); c.fill(ribbonPath(cl, ws.map(w => w * .42)));
            } else {
              c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.deep, .7], [1, WD.deep, .3]], B.al); c.fill(ribbonPath(cl, ws));
              c.fillStyle = rgba(WD.mid, .45 * B.al); c.fill(ribbonPath(cl, ws.map(w => w * .35)));
            }
          }
        }
      };
      const leafAt = (L, t) => {
        const a = t - L.t0; if (a < 0) return null;
        const h = Math.min(Ht * .95, a * L.vz), an = L.ph + a * (7.5 - 3 * h / Ht), r = rad(h) * L.k + 6;
        return { x: axis(h, t) + Math.cos(an) * r, y: P.y - h + Math.sin(an) * r * .26, front: Math.sin(an) > 0, rot: an * 2 + L.ph, al: (1 - smooth(END, dur - .2, t)) * smooth(0, .1, a) };
      };
      ELEMENTS.push({
        id: 'wind_c', name: 'Gió C: lốc xoáy 2', title: 'Lốc xoáy bằng các dải gió quấn vòng', dur, hit, pal, accent: WD.mid,
        shape: 'Không còn là ống nhiễu: phễu được dựng bằng khoảng 16 dải gió thon (dày giữa, nhọn hai đầu như làn khí quanh quả cầu nước) chạy trên các vòng elip quanh một trục lắc nhẹ, vòng càng cao càng rộng. Mỗi dải tách làm hai phần: nửa gần vẽ trước người (sáng, có lõi trắng), nửa xa vẽ sau người (tối, mờ), đúng cách quấn quanh hình trụ của sét. Lá và bụi bị cuốn quanh chân.',
        colour: 'Nửa gần #4fc0a8 lõi #effff9, nửa xa #2a8a7a lõi #4fc0a8 mờ, lá xanh lá hai tông, bụi xám xanh nhạt. Không viền tối, không quầng chói để lốc trông như khí chứ không như lửa.',
        timing: 'Lốc mọc từ đất lên trong 0,45 s, giữ và quay tới 1,75 s (vòng dưới quay nhanh hơn vòng trên), rồi nhấc khỏi mặt đất, dải thưa và nhạt dần từ dưới lên trong 0,5 s.',
        shake: t => 1.5 * env(t, .1, END, .2, .3),
        build(seed) {
          const r = rng(seed);
          return {
            bands: arr(20, i => ({ h: 6 + (i / 19) ** 1.15 * (Ht - 14) + r.r(-3, 3), ph: r.r(0, TAU), span: r.r(1.8, 2.8), w: r.r(8, 13) })),
            leaves: arr(9, i => ({ t0: .15 + i * .12 + r.r(0, .1), vz: r.r(60, 110), ph: r.r(0, TAU), k: r.r(.9, 1.25), s: r.r(6, 9) })),
            puffs: arr(7, i => ({ ph: i / 7 * TAU + r.r(-.3, .3), r: r.r(26, 38), k: r.r(.9, 1.3) })),
          };
        },
        layers: [
          { id: 'dustB', name: 'Bụi chân (sau)', role: 'Hạt', blend: 'normal', back: true, t: [.05, dur],
            desc: 'Vòng bụi mềm quay quanh chân lốc, nửa phía sau.',
            draw(c, t, S) { const a = smooth(.05, .4, t) * (1 - smooth(END - .2, END + .3, t)); for (const p of S.puffs) { const an = p.ph + t * 5; if (Math.sin(an) > 0) continue; const R = 34 * p.k; dust(c, axis(0, t) + Math.cos(an) * R, P.y + Math.sin(an) * R * .3, p.r, a * .8); } } },
          { id: 'back', name: 'Dải gió (sau)', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
            desc: 'Nửa xa của mỗi dải gió, vẽ sau người: tông tối #2a8a7a có lõi xanh ngọc mờ.',
            draw(c, t, S) { drawBands(c, t, S, false); } },
          { id: 'leavesB', name: 'Lá (sau)', role: 'Hạt', blend: 'normal', back: true, t: [0, dur],
            desc: 'Lá bị cuốn lên theo vòng xoáy, lúc ở phía sau thì vẽ sau người.',
            draw(c, t, S) { for (const L of S.leaves) { const q = leafAt(L, t); if (q && !q.front) leaf(c, q.x, q.y, L.s, q.rot, q.al * .8); } } },
          { id: 'front', name: 'Dải gió (trước)', role: 'Thân', blend: 'normal', t: [0, dur],
            desc: 'Nửa gần của mỗi dải, vẽ trước người: xanh ngọc #4fc0a8 với lõi trắng, đầu dải đậm, đuôi nhạt.',
            draw(c, t, S) { drawBands(c, t, S, true); } },
          { id: 'leavesF', name: 'Lá (trước)', role: 'Hạt', blend: 'normal', t: [0, dur],
            desc: 'Lá lúc ở phía trước vòng xoáy, xoay lật theo góc quay.',
            draw(c, t, S) { for (const L of S.leaves) { const q = leafAt(L, t); if (q && q.front) leaf(c, q.x, q.y, L.s, q.rot, q.al); } } },
          { id: 'dustF', name: 'Bụi chân (trước)', role: 'Hạt', blend: 'normal', t: [.05, dur],
            desc: 'Nửa trước của vòng bụi quanh chân.',
            draw(c, t, S) { const a = smooth(.05, .4, t) * (1 - smooth(END - .2, END + .3, t)); for (const p of S.puffs) { const an = p.ph + t * 5; if (Math.sin(an) <= 0) continue; const R = 34 * p.k; dust(c, axis(0, t) + Math.cos(an) * R, P.y + Math.sin(an) * R * .3, p.r, a * .9); } } },
        ],
      });
    }

    /* ---- D. Gió quét (bản 2, 2026-12-19): a layered gust along the ground: a far layer of streams behind the
       target, a sideways corkscrew carried by the gust, rolling eddies at its front, many streams and ripples ---- */
    {
      const hit = .54, dur = 2, V0 = 560, Y0 = P.y - 85, Y1 = P.y + 6, HY = P.y - 48;
      const xf = t => -60 + V0 * t;
      function lineOf(s) {
        const pts = []; const n = 60;
        for (let i = 0; i <= n; i++) { const x = s.x0 + (s.x1 - s.x0) * i / n; pts.push([x, s.y + s.amp * Math.sin(x * s.f + s.ph)]); }
        if (s.curl) { const e = pts[pts.length - 1]; pts.push(...hook(e[0], e[1], -.15 * s.curl, s.cl, s.cr, -s.curl, 18)); }
        const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        return { pts, acc, L: acc[acc.length - 1] };
      }
      const cut = (Ln, u0, u1) => { const out = []; for (let i = 0; i < Ln.pts.length; i++) if (Ln.acc[i] >= u0 && Ln.acc[i] <= u1) out.push(Ln.pts[i]); return out; };
      const mkLine = (r, y, far) => {
        const s = { t0: r.r(0, .55), y, amp: r.r(5, 12), f: r.r(.008, .016), ph: r.r(0, TAU), len: r.r(170, 270) * (far ? .8 : 1), w: r.r(7, 12) * (far ? .6 : 1),
          x0: r.r(-60, 40), x1: r.r(300, 440), curl: r.s() > .35 ? (r.s() > .4 ? 1 : -1) : 0, cl: r.r(70, 100), cr: r.r(13, 19) };
        return Object.assign(s, { line: lineOf(s) });
      };
      function streams(c, t, list, far) {
        for (const s of list) {
          const a = t - s.t0; if (a < 0) continue;
          const Ln = s.line, uh = Math.min(Ln.L, a * V0 * (1 - .25 * smooth(Ln.L * .7, Ln.L, a * V0))), ut = a * V0 - s.len;
          if (ut >= Ln.L - 4) continue;
          const cl = cut(Ln, Math.max(0, ut), uh); if (cl.length < 3) continue;
          const ws = cl.map((_, i) => s.w * Math.sin(Math.PI * (i / (cl.length - 1)) ** .8) + .3), al = 1 - smooth(Ln.L * .85, Ln.L, ut) * .6;
          if (far) { const h = cl[cl.length - 1], e = cl[0]; c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.deep, .65], [1, WD.deep, 0]], al); c.fill(ribbonPath(cl, ws)); c.fillStyle = grad(c, h[0], h[1], e[0], e[1], [[0, WD.mid, .5], [1, WD.mid, 0]], al); c.fill(ribbonPath(cl, ws.map(w => w * .35))); }
          else streak(c, cl, ws, al, .42);
        }
      }
      // the corkscrew the gust carries: helical strands along the strip, axis horizontal, from its tail to its front
      function coil(c, t, front) {
        const head = Math.min(W + 40, xf(t)), tail = xf(t) - 330; if (head < tail + 30) return;
        const al = smooth(.05, .3, t) * (1 - smooth(1.1, 1.6, t));
        for (const [ph, kr, w, yo] of [[0, 1, 11, 0], [Math.PI, .85, 8, -6], [Math.PI / 2, 1.4, 4, -10]]) {
          const pts = [], N = 50;
          for (let j = 0; j <= N; j++) {
            const s = j / N, x = tail + (head - tail) * s, r = 40 * kr * (.55 + .45 * s), phi = -t * 13 + x * .03 + ph;
            pts.push([x + .55 * r * Math.cos(phi), HY + yo + r * Math.sin(phi), Math.cos(phi), s]);
          }
          band(c, pts, w, al, front, s => s ** .8 * (1 - smooth(.94, 1, s) * .8));
        }
      }
      ELEMENTS.push({
        id: 'wind_d', name: 'Gió D: gió quét', title: 'Luồng gió quét sát đất nhiều tầng, cuốn lò xo gió qua mục tiêu (bản 2)', dur, hit, pal, accent: WD.mid,
        shape: 'Một luồng gió chạy sát mặt đất từ trái qua phải với nhiều tầng có chiều sâu: tầng xa là các dòng khí tối mảnh vẽ sau người; tầng giữa là ba sợi gió xoắn lò xo nằm ngang chạy theo luồng (cách vẽ dải của Gió C, nửa gần trước người, nửa xa sau người); tầng gần là 13 dòng khí lượn sóng viền xanh ngọc lõi trắng, nhiều dòng cuộn thành móc xoáy ở cuối. Ở mép trước có ba xoáy cuộn tròn lăn theo, gợn gió nhỏ bong ra khắp dải, bốn làn khí ôm uốn quanh người, lá bị hất và bụi cuộn theo mép gió.',
        colour: 'Tầng gần #4fc0a8 lõi #effff9, tầng xa #2a8a7a lõi #4fc0a8, lò xo như Gió C, khí ôm người #d8fff2, lá xanh lá hai tông, bụi xám xanh nhạt. Không viền tối.',
        timing: 'Mép gió chạy khoảng 560 px mỗi giây, tới người ở 0,54 s; các dòng nối nhau trong 0,6 s, lò xo quay khoảng 2 vòng mỗi giây và tan từ 1,1 s; móc xoáy cuộn ở cuối dòng rồi tan; lá rơi lại trong khoảng 1 s.',
        shake: t => 2.5 * env(t, hit - .1, hit + .6, .1, .3),
        build(seed) {
          const r = rng(seed);
          return {
            near: arr(13, i => mkLine(r, Math.min(P.y + 4, lerp(Y0, Y1, (i + r.r(0, 1)) / 13)), false)),
            far: arr(7, i => mkLine(r, lerp(P.y - 150, P.y - 70, (i + r.r(0, 1)) / 7), true)),
            eddies: arr(3, i => ({ y: P.y - 18 - i * 42 + r.r(-6, 6), lag: 10 + i * 22 + r.r(0, 10), R: r.r(16, 24) * (1 - .15 * i), ph: r.r(0, TAU) })),
            rips: arr(36, i => ({ t0: i * .035 + r.r(0, .02), ox: r.r(-40, 0), oy: r.r(-95, 5), vx: r.r(60, 160), vy: r.r(-40, 10), r: r.r(6, 12), rot: r.r(0, TAU), spin: r.r(4, 10), w: r.r(2.5, 4) })),
            leaves: arr(12, i => ({ x: r.r(100, 430), s: r.r(6, 9), vx: r.r(160, 340), vy: r.r(-300, -150), spin: r.r(6, 14) * (r.s() > .5 ? 1 : -1), ph: r.r(0, TAU) })),
            puffs: arr(8, i => ({ x: 50 + i * 52 + r.r(-12, 12), r: r.r(24, 36) })),
          };
        },
        layers: [
          { id: 'dust', name: 'Bụi cuộn', role: 'Hạt', blend: 'normal', back: true, t: [0, dur],
            desc: 'Bụi mềm sát đất bung ra khi mép gió đi qua, bị kéo về bên phải, phình to, hơi bốc lên và nhạt.',
            draw(c, t, S) { for (const p of S.puffs) { const a = t - (p.x + 60) / V0; if (a < 0) continue; const u = 1 - Math.exp(-a * 2.5); dust(c, p.x + 80 * u, P.y + 2 - 10 * u, p.r * (.5 + u), (1 - smooth(.3, 1.1, a)) * .85); } } },
          { id: 'far', name: 'Dòng gió xa', role: 'Chuyển động', blend: 'normal', back: true, t: [0, dur],
            desc: 'Bảy dòng khí mảnh, tối, cao hơn, vẽ sau người: tầng xa cho luồng gió có chiều sâu.',
            draw(c, t, S) { streams(c, t, S.far, true); } },
          { id: 'coilB', name: 'Lò xo gió (sau)', role: 'Chuyển động', blend: 'normal', back: true, t: [0, dur],
            desc: 'Nửa xa của ba sợi gió xoắn nằm ngang theo luồng, vẽ sau người.',
            draw(c, t) { coil(c, t, false); } },
          { id: 'streams', name: 'Dòng gió gần', role: 'Thân', blend: 'normal', t: [0, dur],
            desc: 'Mười ba dòng khí dài lượn sóng nhẹ chạy sang phải cùng tốc độ, đầu đậm có lõi trắng, đuôi nhọn nhạt; dòng có móc thì đầu cuộn tròn ở cuối đường, đuôi đuổi theo rút vào rồi tắt.',
            draw(c, t, S) { streams(c, t, S.near, false); } },
          { id: 'coilF', name: 'Lò xo gió (trước)', role: 'Chuyển động', blend: 'normal', t: [0, dur],
            desc: 'Nửa gần của ba sợi gió xoắn: dày và đậm ở mép trước luồng, mảnh dần về đuôi, quay quanh trục nằm ngang ngang hông người.',
            draw(c, t) { coil(c, t, true); } },
          { id: 'eddies', name: 'Xoáy lăn', role: 'Chuyển động', blend: 'normal', t: [0, 1.3],
            desc: 'Ba xoáy cuộn (ba cung lồng nhau cùng quay theo chiều kim đồng hồ) lăn ngay sau mép gió ở ba độ cao.',
            draw(c, t, S) { const al = smooth(0, .15, t) * (1 - smooth(1, 1.3, t)); for (const e of S.eddies) eddy(c, xf(t) - e.lag, e.y, e.R, t * 11 + e.ph, al, 6); } },
          { id: 'wrap', name: 'Khí ôm người', role: 'Va chạm', blend: 'normal', t: [hit - .1, hit + .6],
            desc: 'Lúc gió đi qua, bốn làn khí trắng xanh uốn cong ôm quanh thân (trên đầu, ngang ngực, ngang hông, sát chân), trượt ra sau người rồi tan: gió bị vật cản tách dòng.',
            draw(c, t) {
              const a = t - (hit - .1); if (a < 0 || a > .7) return;
              for (const [y, ww, d, hgt] of [[P.y - 96, 5, 0, 24], [P.y - 62, 7, .04, 18], [P.y - 34, 6, .08, 16], [P.y - 8, 5, .12, 10]]) {
                const q = clamp((a - d) / .45, 0, 1); if (q <= 0 || q >= 1) continue;
                const cl = arr(16, k => { const s = k / 15, x = P.x - 40 + 100 * (s * .6 + q * .6); return [x, y - hgt * Math.sin(Math.PI * clamp((x - P.x + 40) / 90, 0, 1))]; });
                c.fillStyle = rgba(WD.pale, .8 * Math.sin(Math.PI * q)); c.fill(ribbonPath(cl, lens(16, ww)));
                c.fillStyle = rgba(WD.mid, .45 * Math.sin(Math.PI * q)); c.fill(ribbonPath(cl.map(p => [p[0], p[1] + ww * .55]), lens(16, ww * .45)));
              }
            } },
          { id: 'ripples', name: 'Gợn gió', role: 'Hạt', blend: 'normal', t: [0, dur],
            desc: 'Ba mươi sáu gợn gió nhỏ hình dấu phẩy sinh ở mép trước luồng khắp chiều cao dải, trôi theo gió, xoay, nở rồi tan.',
            draw(c, t, S) { shed(c, S.rips, t0 => ({ x: xf(t0), y: P.y }), t, .45); } },
          { id: 'leaves', name: 'Lá bị hất', role: 'Hạt', blend: 'normal', t: [0, dur],
            desc: 'Lá nằm trên đất bị hất lên khi mép gió tới, bay theo parabol về bên phải, xoay lật, rơi lại và nằm yên.',
            draw(c, t, S) {
              for (const L of S.leaves) {
                const t0 = (L.x + 60) / V0, a = Math.max(0, t - t0), g = 520;
                const T = (-L.vy) * 2 / g, b = Math.min(a, T), x = L.x + L.vx * b * (1 - b / (T * 2.2)), y = P.y + 2 + L.vy * b + .5 * g * b * b;
                leaf(c, x, Math.min(P.y + 2, y), L.s, a > T ? .2 : L.ph + L.spin * b, 1 - smooth(1.1, 1.4, a));
              }
            } },
        ],
      });
    }

    /* ---- E. Cầu gió (2026-12-19): a ball of wind made of tilted spinning bands (an orb of C's bands), gathered,
       thrown, then bursting into rings, radial streaks and a ground shock ---- */
    {
      const T1 = .38, hit = .64, dur = 1.8, CS = [92, P.y - 74], CT = [P.x, P.y - 56], RB = 40;
      const pos = t => {
        if (t < T1) return { x: CS[0], y: CS[1] };
        const u = Math.min(1, (t - T1) / (hit - T1)), e = ease.inQ(u);
        return { x: lerp(CS[0], CT[0], e), y: lerp(CS[1], CT[1], e) - 26 * Math.sin(Math.PI * u) };
      };
      const NB = 6;
      function orb(c, t, front) {
        const p = pos(t), g = smooth(0, T1, t), burst = t > hit ? t - hit : 0;
        if (burst > .5) return;
        const R = (t < T1 ? lerp(95, RB, ease.outC(g)) : RB) * (1 + 3.2 * ease.outC(clamp(burst / .5, 0, 1)));
        const al = smooth(0, .12, t) * (1 - smooth(0, .5, burst));
        for (let i = 0; i < NB; i++) {
          const th = i * Math.PI / NB + .3, spin = -t * (13 + 2 * i) + i * 1.7;
          band(c, ringAt(p.x, p.y, th, R * (1 - .04 * i), .38, spin, Math.PI * 1.55, 30), (9 - .6 * i) * (1 - .6 * smooth(0, .5, burst)), al, front);
        }
      }
      ELEMENTS.push({
        id: 'wind_e', name: 'Gió E: cầu gió', title: 'Quả cầu gió từ các dải xoắn nghiêng, nổ thành vòng khí (hiệu ứng mới)', dur, hit, pal, accent: WD.mid,
        shape: 'Quả cầu gió làm từ sáu dải gió thon quay trên sáu vòng nghiêng khác nhau (dải của Gió C xếp thành quả cầu), nửa gần sáng trước, nửa xa tối sau; lõi khí nén trắng xanh ở giữa. Lúc đầu các dải co từ vòng lớn vào thành cầu, gợn gió bị hút vào; rồi cầu bay tới theo cung, để lại vệt và gợn gió. Trúng thì các dải nở bung thành vòng khí quanh người, mười bốn vệt gió bắn ra mọi hướng cuộn móc ở đầu, một vòng sóng gió lan trên mặt đất, bụi và lá bay.',
        colour: 'Họ xanh ngọc của Gió C; lõi khí nén #effff9 nhòe ra #9ee8d2, quầng là chính lõi làm nhòe. Không viền tối.',
        timing: 'Tụ 0,38 s (dải co vào, gợn hút vào), bay 0,26 s, trúng ở 0,64 s: dải nở và tan trong 0,5 s, vệt gió bắn ra trong 0,45 s, sóng đất lan 0,6 s, bụi tan trong khoảng 1 s.',
        shake: t => 6 * decay(t, hit, .3) ** 2 + .8 * env(t, 0, T1, .1, .05),
        build(seed) {
          const r = rng(seed);
          return {
            inRips: arr(16, i => ({ a: r.r(0, TAU), d: r.r(60, 110), t0: r.r(0, T1 - .15), r: r.r(6, 11), w: r.r(2.5, 4) })),
            rips: arr(18, i => ({ t0: T1 + i * (hit - T1) / 18, ox: r.r(-20, 0), oy: r.r(-30, 30), vx: r.r(-120, -50), vy: r.r(-30, 30), r: r.r(6, 11), rot: r.r(0, TAU), spin: r.r(-9, 9), w: r.r(2.5, 4) })),
            rays: arr(14, i => ({ ang: i / 14 * TAU + r.r(-.15, .15), len: r.r(110, 160), w: r.r(6, 10), d: r.r(.0, .06), turn: r.s() > .5 ? 1 : -1 })),
            puffs: arr(4, i => ({ x: P.x + (i - 1.5) * 20, vx: (i - 1.5) * r.r(34, 50), r: r.r(28, 38) })),
            leaves: arr(6, i => ({ a: r.r(-.3, Math.PI + .3) + Math.PI, v: r.r(160, 260), s: r.r(6, 9), spin: r.r(-12, 12), ph: r.r(0, TAU) })),
          };
        },
        layers: [
          { id: 'dust', name: 'Bụi chân', role: 'Hạt', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Bụi mềm hất ra hai bên khi cầu nổ, phanh dần và nhạt.',
            draw(c, t, S) { const a = t - hit; if (a < 0) return; const u = 1 - Math.exp(-a * 3); for (const p of S.puffs) dust(c, p.x + p.vx * u, P.y, p.r * (.6 + u), (1 - smooth(.25, .9, a)) * .85); } },
          { id: 'shockB', name: 'Sóng đất (sau)', role: 'Va chạm', blend: 'normal', back: true, t: [hit, hit + .7],
            desc: 'Nửa xa của vòng sóng gió lan trên mặt đất.',
            draw(c, t) { const a = t - hit; if (a < 0 || a > .6) return; const k = a / .6; band(c, ringAt(P.x, P.y, Math.PI / 2, 30 + 190 * ease.outC(k), K, Math.PI / 2, Math.PI, 40), 12 * (1 - k), 1 - k, false); } },
          { id: 'orbB', name: 'Dải cầu (sau)', role: 'Thân', blend: 'normal', back: true, t: [0, hit + .5],
            desc: 'Nửa xa của sáu dải gió quanh cầu: tối, mờ, vẽ sau lõi và sau người.',
            draw(c, t) { orb(c, t, false); } },
          { id: 'trail', name: 'Vệt cầu bay', role: 'Chuyển động', blend: 'normal', t: [T1, hit],
            desc: 'Năm vệt gió bám đường bay của cầu ở năm độ cao.',
            draw(c, t) { for (let i = 0; i < 5; i++) { const oy = (i - 2) * 11, cl = []; for (let k = 12; k >= 0; k--) { const q = pos(t - k * .016); cl.push([q.x, q.y + oy * (1 + k * .03)]); } streak(c, cl, cl.map((_, j) => (7 - Math.abs(i - 2) * 1.5) * (j / 12) ** 1.3), smooth(T1, T1 + .05, t)); } } },
          { id: 'glow', name: 'Quầng lõi', role: 'Quầng sáng', blend: 'add', t: [0, hit + .3],
            desc: 'Lõi khí nén làm nhòe hai tầng, sáng nhất lúc trúng.',
            draw(c, t) { const p = pos(t), b = t > hit ? t - hit : 0, a = smooth(0, T1, t) * (1 - smooth(0, .3, b)), q = new Path2D(); q.arc(p.x, p.y, RB * .55 * (1 + 2 * b), 0, TAU); soft(c, q, WD.glow, .6 * a, 12); soft(c, q, WD.far, .4 * a, 34); } },
          { id: 'core', name: 'Lõi khí nén', role: 'Lõi', blend: 'normal', t: [0, hit + .25],
            desc: 'Lõi tròn mềm trắng xanh nhòe ra xanh ngọc nhạt, to dần khi tụ, chớp to rồi tắt khi nổ.',
            draw(c, t) {
              const p = pos(t), b = t > hit ? t - hit : 0, a = smooth(.05, T1, t) * (1 - smooth(0, .25, b)), R = RB * .7 * (1 + 2.5 * b);
              const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.addColorStop(0, rgba(WD.ice, .95 * a)); g.addColorStop(.5, rgba(WD.cyan, .7 * a)); g.addColorStop(1, rgba(WD.mid, 0));
              c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill();
            } },
          { id: 'orbF', name: 'Dải cầu (trước)', role: 'Thân', blend: 'normal', t: [0, hit + .5],
            desc: 'Nửa gần của sáu dải gió quay trên sáu vòng nghiêng (mỗi vòng quay nhanh chậm khác nhau): co từ vòng lớn vào thành cầu lúc tụ, nở bung thành vòng khí khi trúng.',
            draw(c, t) { orb(c, t, true); } },
          { id: 'inflow', name: 'Gợn hút vào', role: 'Báo trước', blend: 'normal', t: [0, T1],
            desc: 'Mười sáu gợn gió nhỏ sinh quanh cầu rồi bị hút vào tâm, vừa bay vừa xoay.',
            draw(c, t, S) { for (const q of S.inRips) { const a = t - q.t0; if (a < 0 || a > .3) continue; const k = a / .3, d = q.d * (1 - ease.inQ(k)), an = q.a + k * 2; ripple(c, CS[0] + Math.cos(an) * d, CS[1] + Math.sin(an) * d * .7, q.r, an + Math.PI / 2, 1.4, q.w, Math.sin(Math.PI * k)); } } },
          { id: 'ripples', name: 'Gợn gió', role: 'Hạt', blend: 'normal', t: [T1, hit + .5],
            desc: 'Gợn gió bong ra từ cầu khi bay, trôi về sau, xoay rồi tan.',
            draw(c, t, S) { shed(c, S.rips, pos, t); } },
          { id: 'rays', name: 'Vệt gió bắn ra', role: 'Va chạm', blend: 'normal', t: [hit, hit + .6],
            desc: 'Mười bốn vệt gió bắn ra mọi hướng từ chỗ nổ (dẹt theo chiều dọc vì mặt đất), mọc nhanh, đầu cuộn móc, đuôi rút lại rồi tắt.',
            draw(c, t, S) {
              for (const y of S.rays) {
                const a = t - hit - y.d; if (a < 0 || a > .45) continue;
                const pts = hook(CT[0] + Math.cos(y.ang) * 22, CT[1] + Math.sin(y.ang) * 16, y.ang, y.len, 34, y.turn, 20).map(([x, yy]) => [x, CT[1] + (yy - CT[1]) * .7]);
                const n = pts.length, i0 = Math.floor(smooth(.15, .45, a) * (n - 3)), i1 = Math.max(i0 + 3, Math.floor(ease.outC(smooth(0, .15, a)) * n));
                const cl = pts.slice(i0, i1); streak(c, cl, lens(cl.length, y.w, .7), 1);
              }
            } },
          { id: 'shockF', name: 'Sóng đất (trước)', role: 'Va chạm', blend: 'normal', t: [hit, hit + .7],
            desc: 'Nửa gần của vòng sóng gió lan trên mặt đất, mỏng và nhạt dần.',
            draw(c, t) { const a = t - hit; if (a < 0 || a > .6) return; const k = a / .6; band(c, ringAt(P.x, P.y, Math.PI / 2, 30 + 190 * ease.outC(k), K, -Math.PI / 2, Math.PI, 40), 12 * (1 - k), 1 - k, true); } },
          { id: 'leaves', name: 'Lá bay', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Sáu chiếc lá bị thổi bung ra khi cầu nổ, bay theo parabol, xoay và rơi.',
            draw(c, t, S) { const a = t - hit; if (a < 0) return; for (const L of S.leaves) { const x = P.x + Math.cos(L.a) * L.v * a, y = P.y - 50 + Math.sin(L.a) * L.v * a * .8 + 300 * a * a; leaf(c, x, Math.min(P.y + 2, y), L.s, L.ph + L.spin * a, 1 - smooth(.8, 1.1, a)); } } },
        ],
      });
    }

    /* ---- F. Rồng gió (2026-12-19): a braided serpent of wind that flows in, coils twice around the target
       while climbing (near coils in front, far coils behind), then shoots up into the sky ---- */
    {
      const dur = 2.3, V = 520, R0 = 64, TURN = 2.1, BL = 380;
      // the path, sampled once: S-curve in, a climbing helix round the target, then out up-right
      const PATH = (() => {
        const pts = [];
        for (let i = 0; i <= 60; i++) { const s = i / 60; pts.push([lerp(-50, P.x - R0, s), P.y - 120 + 100 * ease.inOut(s) + 22 * Math.sin(s * Math.PI * 2), 1]); }
        const N = 160;
        for (let i = 1; i <= N; i++) { const s = i / N, a = Math.PI + s * TURN * TAU, y = P.y - 20 - 150 * s, r = R0 * (1 - .15 * s); pts.push([P.x + r * Math.cos(a), y + .3 * r * Math.sin(a), Math.sin(a)]); }
        const e = pts[pts.length - 1];
        for (let i = 1; i <= 40; i++) { const s = i / 40; pts.push([e[0] + 160 * s, e[1] - 240 * s * s - 20 * s, 1]); }
        const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        return { pts, acc, L: acc[acc.length - 1] };
      })();
      const at = u => {
        const A = PATH.acc, n = A.length; if (u <= 0) return PATH.pts[0]; if (u >= A[n - 1]) return PATH.pts[n - 1];
        let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] < u) lo = m; else hi = m; }
        const k = (u - A[lo]) / (A[hi] - A[lo]), p = PATH.pts[lo], q = PATH.pts[hi];
        return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
      };
      const headU = t => V * t, hitU = PATH.acc[60], hit = hitU / V;
      // three strands braided round the body's centreline; depth comes from the coil (near / far side)
      function body(c, t, front) {
        const uh = headU(t), al = smooth(0, .1, t) * (1 - smooth(dur - .45, dur - .05, t)); if (uh - BL > PATH.L) return;
        for (let k = 0; k < 3; k++) {
          const pts = [], N = 70;
          for (let j = 0; j <= N; j++) {
            const s = j / N, u = uh - BL * (1 - s); if (u < 0 || u > PATH.L) continue;
            const p = at(u), q = at(u + 3), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, wid = 22 * (.3 + .7 * s);
            const o = Math.sin(u * .045 - t * 9 + k * TAU / 3) * wid;
            pts.push([p[0] - dy / l * o, p[1] + dx / l * o, p[2] + .25 * Math.cos(u * .045 - t * 9 + k * TAU / 3), s]);
          }
          band(c, pts, k ? 9 : 13, al, front, s => s ** .7 * (1 - smooth(.95, 1, s) * .6));
        }
      }
      ELEMENTS.push({
        id: 'wind_f', name: 'Gió F: rồng gió', title: 'Rồng gió bện ba sợi, quấn hai vòng quanh mục tiêu rồi vút lên (hiệu ứng mới)', dur, hit, pal, accent: WD.mid,
        shape: 'Một luồng gió dài như thân rồng, bện từ ba sợi gió thon xoắn quanh nhau (dải của Gió C), đầu dày, đuôi mảnh. Lượn hình chữ S từ bên trái vào, quấn hai vòng quanh người vừa quấn vừa leo lên (vòng phía trước vẽ trước người, vòng phía sau vẽ sau người, như dây quấn quanh hình trụ), rồi vút lên trời và tan. Dọc thân bong ra gợn gió, đầu rồng đẩy một làn khí ôm mép trước; lúc quấn, lá và bụi dưới chân bị cuốn lên.',
        colour: 'Họ xanh ngọc của Gió C: nửa gần #4fc0a8 lõi #effff9, nửa xa #2a8a7a; làn khí đầu #d8fff2; lá xanh lá, bụi xám xanh nhạt. Không viền tối.',
        timing: 'Đầu rồng chạy đều khoảng 520 px mỗi giây, tới người ở khoảng 0,5 s, quấn hai vòng trong khoảng 1,3 s, vút lên và tan ở 0,45 s cuối.',
        shake: t => 1.5 * env(t, hit, hit + 1.1, .15, .3),
        build(seed) {
          const r = rng(seed);
          return {
            rips: arr(40, i => ({ t0: .05 + i * .045, ox: r.r(-12, 12), oy: r.r(-12, 12), vx: r.r(-60, 60), vy: r.r(-60, 10), r: r.r(6, 11), rot: r.r(0, TAU), spin: r.r(-9, 9), w: r.r(2.5, 4) })),
            leaves: arr(8, i => ({ t0: hit + .1 + i * .08, ph: r.r(0, TAU), vz: r.r(70, 120), k: r.r(.8, 1.2), s: r.r(6, 9) })),
            puffs: arr(6, i => ({ ph: i / 6 * TAU, r: r.r(24, 34) })),
          };
        },
        layers: [
          { id: 'dustB', name: 'Bụi chân (sau)', role: 'Hạt', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Bụi mềm cuốn vòng quanh chân lúc rồng quấn, nửa phía sau.',
            draw(c, t, S) { const a = smooth(hit, hit + .3, t) * (1 - smooth(hit + .9, hit + 1.4, t)); for (const p of S.puffs) { const an = p.ph + t * 4; if (Math.sin(an) > 0) continue; dust(c, P.x + Math.cos(an) * 40, P.y + Math.sin(an) * 12, p.r, a * .8); } } },
          { id: 'bodyB', name: 'Thân rồng (sau)', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
            desc: 'Phần thân đang ở phía sau người (nửa xa của các vòng quấn): tối, mờ.',
            draw(c, t) { body(c, t, false); } },
          { id: 'leavesB', name: 'Lá (sau)', role: 'Hạt', blend: 'normal', back: true, t: [hit, dur],
            desc: 'Lá bị cuốn lên theo vòng quấn, lúc ở phía sau thì vẽ sau người.',
            draw(c, t, S) { for (const L of S.leaves) { const a = t - L.t0; if (a < 0) continue; const an = L.ph + a * 7, x = P.x + Math.cos(an) * R0 * L.k, y = P.y - a * L.vz + Math.sin(an) * 14; if (Math.sin(an) <= 0) leaf(c, x, y, L.s, an * 2, (1 - smooth(1, 1.3, a)) * .8); } } },
          { id: 'bodyF', name: 'Thân rồng (trước)', role: 'Thân', blend: 'normal', t: [0, dur],
            desc: 'Ba sợi gió bện xoắn quanh đường đi của thân, đầu dày đuôi mảnh; phần ở phía trước người vẽ sáng, có lõi trắng.',
            draw(c, t) { body(c, t, true); } },
          { id: 'head', name: 'Khí đầu rồng', role: 'Chuyển động', blend: 'normal', t: [0, dur - .3],
            desc: 'Ba làn khí trắng xanh ôm mép trước đầu rồng, trượt về sau (làn khí bị đẩy của cầu nước).',
            draw(c, t) {
              const u = headU(t); if (u > PATH.L) return; const p = at(u), q = at(u + 4); if (p[2] < 0) return;
              const th = Math.atan2(q[1] - p[1], q[0] - p[0]); c.save(); c.translate(p[0], p[1]); c.rotate(th);
              for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1, side = i % 2 ? 1 : -1, L = 26 * (1 + .5 * k), vx = 14 - 26 * k; const cl = arr(12, j => { const v = side * j / 11 * L; return [vx - v * v / 50, v]; }); c.fillStyle = rgba(WD.pale, .65 * Math.sin(Math.PI * k)); c.fill(ribbonPath(cl, lens(12, 3.5))); }
              c.restore();
            } },
          { id: 'ripples', name: 'Gợn gió', role: 'Hạt', blend: 'normal', t: [0, dur],
            desc: 'Bốn mươi gợn gió bong ra từ đầu rồng dọc đường đi, trôi chậm, xoay rồi tan.',
            draw(c, t, S) { shed(c, S.rips, t0 => { const p = at(headU(t0)); return headU(t0) > PATH.L ? null : { x: p[0], y: p[1] }; }, t, .5); } },
          { id: 'leavesF', name: 'Lá (trước)', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Lá lúc ở phía trước vòng quấn.',
            draw(c, t, S) { for (const L of S.leaves) { const a = t - L.t0; if (a < 0) continue; const an = L.ph + a * 7, x = P.x + Math.cos(an) * R0 * L.k, y = P.y - a * L.vz + Math.sin(an) * 14; if (Math.sin(an) > 0) leaf(c, x, y, L.s, an * 2, 1 - smooth(1, 1.3, a)); } } },
          { id: 'dustF', name: 'Bụi chân (trước)', role: 'Hạt', blend: 'normal', t: [hit, dur],
            desc: 'Nửa trước của vòng bụi quanh chân.',
            draw(c, t, S) { const a = smooth(hit, hit + .3, t) * (1 - smooth(hit + .9, hit + 1.4, t)); for (const p of S.puffs) { const an = p.ph + t * 4; if (Math.sin(an) <= 0) continue; dust(c, P.x + Math.cos(an) * 40, P.y + Math.sin(an) * 12, p.r, a * .9); } } },
        ],
      });
    }

    /* ---- G. Dư chấn gió (2026-12-19): wind slams down from the sky onto the target and blasts out hard to both
       sides along the ground, three times, each pulse weaker (an aftershock) ---- */
    {
      const PULSES = [{ t0: 0, k: 1 }, { t0: .66, k: .72 }, { t0: 1.14, k: .5 }], FALL = .3, dur = 2.2, hit = FALL;
      const Htop = 270;
      // the falling column: horizontal rings stacked above the target, dropping, narrowing as they come down
      function column(c, t, front) {
        for (const p of PULSES) {
          const a = t - p.t0; if (a < 0 || a > FALL + .12) continue;
          const g = ease.inQ(clamp(a / FALL, 0, 1)), al = smooth(0, .08, a) * (1 - smooth(FALL, FALL + .12, a));
          for (let i = 0; i < 7; i++) {
            const h = (Htop - 30 * i) * (1 - g) + 6 + i * 4 * (1 - g); if (h < 2) continue;
            const r = (22 + .3 * h) * p.k;
            band(c, ringAt(P.x, P.y - h, Math.PI / 2, r, .26, -t * 14 + i * 1.3, Math.PI * 1.4, 22), (10 - i * .7) * p.k, al * (1 - i * .08), front);
          }
        }
      }
      function shock(c, t, front) {
        for (const p of PULSES) {
          const a = t - p.t0 - FALL; if (a < 0 || a > .55) continue;
          const k = a / .55; band(c, ringAt(P.x, P.y, Math.PI / 2, 24 + 230 * p.k * ease.outC(k), K, front ? -Math.PI / 2 : Math.PI / 2, Math.PI, 44), 14 * p.k * (1 - k), 1 - k, front);
        }
      }
      ELEMENTS.push({
        id: 'wind_g', name: 'Gió G: dư chấn gió', title: 'Gió đập từ trên xuống, thổi bạt mạnh ra hai bên, ba nhịp dư chấn (hiệu ứng mới)', dur, hit, pal, accent: WD.mid,
        shape: 'Một cột gió xoáy từ trên trời đập thẳng xuống người: bảy dải gió vòng ngang chồng lên nhau (dải của Gió C) rơi xuống, vòng hẹp dần khi xuống thấp, kèm tám vệt gió dọc lao xuống. Chạm đất thì gió bạt mạnh ra hai bên: hai mươi dòng khí sát đất bắn sang trái và phải, cuộn móc xoáy ở cuối, xoáy cuộn lăn ra hai đầu, vòng sóng gió lan trên mặt đất, tường bụi bị đẩy ra hai bên, lá bay, ba làn khí ép xuống trên đầu người. Lặp lại ba nhịp, mỗi nhịp yếu hơn (dư chấn).',
        colour: 'Họ xanh ngọc của Gió C: nửa gần #4fc0a8 lõi #effff9, nửa xa #2a8a7a; bụi xám xanh nhạt, lá xanh lá. Không viền tối.',
        timing: 'Ba nhịp ở 0, 0,66 và 1,14 s với sức 100 %, 72 % và 50 %: mỗi nhịp rơi 0,3 s (nhanh dần), chạm đất thì gió bạt ra hai bên trong 0,5 s (nhanh rồi phanh), sóng đất lan 0,55 s, bụi tan trong khoảng 1 s.',
        shake: t => PULSES.reduce((m, p) => m + 9 * p.k * decay(t, p.t0 + FALL, .3) ** 2, 0),
        build(seed) {
          const r = rng(seed);
          return {
            drops: arr(8, i => ({ x: (i - 3.5) * 22 + r.r(-6, 6), len: r.r(80, 130), w: r.r(5, 8), d: r.r(0, .08) })),
            blast: arr(20, i => { const side = i % 2 ? 1 : -1; return { side, h: r.r(2, 70) * (i < 10 ? .5 : 1), L: r.r(180, 270), len: r.r(90, 150), w: r.r(6, 11), d: r.r(0, .06), cl: r.r(50, 80), cr: r.r(11, 16) }; }),
            eddies: arr(4, i => ({ side: i % 2 ? 1 : -1, y: P.y - 14 - (i >> 1) * 36, R: r.r(16, 22) })),
            puffs: arr(10, i => ({ side: i % 2 ? 1 : -1, x0: r.r(10, 40), v: r.r(160, 260), r: r.r(24, 36) })),
            leaves: arr(10, i => ({ side: i % 2 ? 1 : -1, x0: r.r(10, 60), vx: r.r(180, 320), vy: r.r(-280, -140), s: r.r(6, 9), spin: r.r(-12, 12), ph: r.r(0, TAU) })),
          };
        },
        layers: [
          { id: 'dust', name: 'Tường bụi', role: 'Hạt', blend: 'normal', back: true, t: [FALL, dur],
            desc: 'Bụi mềm bị đẩy ra hai bên sát đất mỗi nhịp, nhanh rồi phanh, phình to, hơi bốc lên rồi nhạt.',
            draw(c, t, S) { for (const p of PULSES) { const a = t - p.t0 - FALL; if (a < 0) continue; const u = 1 - Math.exp(-a * 3.2); for (const q of S.puffs) dust(c, P.x + q.side * (q.x0 + q.v * p.k * u), P.y + 2 - 12 * u, q.r * p.k * (.6 + u), (1 - smooth(.3, 1, a)) * .85); } } },
          { id: 'shockB', name: 'Sóng đất (sau)', role: 'Va chạm', blend: 'normal', back: true, t: [FALL, dur],
            desc: 'Nửa xa của vòng sóng gió lan trên mặt đất mỗi nhịp.',
            draw(c, t) { shock(c, t, false); } },
          { id: 'colB', name: 'Cột gió (sau)', role: 'Thân', blend: 'normal', back: true, t: [0, dur],
            desc: 'Nửa xa của bảy vòng gió đang rơi, vẽ sau người.',
            draw(c, t) { column(c, t, false); } },
          { id: 'drops', name: 'Vệt gió lao xuống', role: 'Chuyển động', blend: 'normal', t: [0, dur],
            desc: 'Tám vệt gió dọc lao từ trên xuống người mỗi nhịp, đầu ở dưới đậm có lõi trắng, đuôi nhọn nhạt, chụm vào người.',
            draw(c, t, S) {
              for (const p of PULSES) for (const d of S.drops) {
                const a = t - p.t0 - d.d; if (a < 0 || a > FALL + .1) continue;
                const g = ease.inQ(clamp(a / FALL, 0, 1)), yh = P.y - Htop + (Htop - 20) * g, x = P.x + d.x * p.k * (1 - .7 * g), L = d.len * p.k;
                const cl = arr(12, i => [x * 1 + d.x * .3 * (1 - i / 11) * p.k, yh - L * (1 - i / 11)]);
                streak(c, cl, cl.map((_, i) => d.w * p.k * (i / 11) ** 1.2), 1 - smooth(FALL, FALL + .1, a), .42);
              }
            } },
          { id: 'blast', name: 'Gió bạt hai bên', role: 'Va chạm', blend: 'normal', t: [FALL, dur],
            desc: 'Hai mươi dòng khí sát đất bắn ra trái và phải từ chân người mỗi nhịp, nhanh rồi phanh, đầu cuộn móc xoáy hướng lên, đuôi đuổi theo rút vào rồi tắt.',
            draw(c, t, S) {
              for (const p of PULSES) for (const b of S.blast) {
                const a = t - p.t0 - FALL - b.d; if (a < 0 || a > .75) continue;
                const L = b.L * p.k, x0 = P.x + b.side * 12, y = P.y - b.h * p.k;
                const line = []; for (let i = 0; i <= 24; i++) { const s = i / 24; line.push([x0 + b.side * L * s, y - 8 * s * s]); }
                const e = line[line.length - 1]; line.push(...hook(e[0], e[1], b.side > 0 ? -.15 : Math.PI + .15, b.cl * p.k, b.cr * p.k, b.side > 0 ? -1 : 1, 14));
                const acc = [0]; for (let i = 1; i < line.length; i++) acc.push(acc[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
                const LL = acc[acc.length - 1], uh = LL * (1 - Math.exp(-a * 6)) / (1 - Math.exp(-4.5)), ut = uh - b.len * p.k * (1 + a);
                const cl = line.filter((_, i) => acc[i] >= Math.max(0, ut) && acc[i] <= Math.min(LL, uh)); if (cl.length < 3) continue;
                streak(c, cl, cl.map((_, i) => b.w * p.k * Math.sin(Math.PI * (i / (cl.length - 1)) ** .8) + .3), 1 - smooth(.5, .75, a));
              }
            } },
          { id: 'colF', name: 'Cột gió (trước)', role: 'Thân', blend: 'normal', t: [0, dur],
            desc: 'Nửa gần của bảy vòng gió ngang chồng lên nhau rơi xuống người, nhanh dần, vòng hẹp dần khi xuống thấp, quay như Gió C.',
            draw(c, t) { column(c, t, true); } },
          { id: 'press', name: 'Khí ép xuống', role: 'Va chạm', blend: 'normal', t: [FALL - .05, dur],
            desc: 'Ba làn khí cong úp trên đầu người, ép xuống và trượt ra hai bên lúc gió chạm đất mỗi nhịp.',
            draw(c, t) {
              for (const p of PULSES) {
                const a = t - p.t0 - FALL + .05; if (a < 0 || a > .4) continue;
                const q = a / .4;
                for (let i = 0; i < 3; i++) { const r = (30 + 16 * i + 40 * q) * p.k, y = P.y - 104 + 30 * q + i * 8; const cl = arr(16, j => { const an = Math.PI + Math.PI * j / 15; return [P.x + Math.cos(an) * r, y + Math.sin(an) * r * .35]; }); c.fillStyle = rgba(WD.pale, .75 * Math.sin(Math.PI * q) * (1 - .2 * i)); c.fill(ribbonPath(cl, lens(16, 5 * p.k))); }
              }
            } },
          { id: 'eddies', name: 'Xoáy lăn hai bên', role: 'Chuyển động', blend: 'normal', t: [FALL, dur],
            desc: 'Bốn xoáy cuộn lăn ra hai bên theo mép gió bạt (bên phải quay xuôi, bên trái quay ngược), chậm dần rồi tan.',
            draw(c, t, S) { for (const p of PULSES) { const a = t - p.t0 - FALL; if (a < 0 || a > .8) continue; const u = 1 - Math.exp(-a * 4); for (const e of S.eddies) eddy(c, P.x + e.side * (30 + 170 * p.k * u), e.y, e.R * p.k, e.side * a * 12, (1 - smooth(.5, .8, a)) * smooth(0, .06, a), 6 * p.k); } } },
          { id: 'shockF', name: 'Sóng đất (trước)', role: 'Va chạm', blend: 'normal', t: [FALL, dur],
            desc: 'Nửa gần của vòng sóng gió lan trên mặt đất mỗi nhịp, mỏng và nhạt dần.',
            draw(c, t) { shock(c, t, true); } },
          { id: 'leaves', name: 'Lá bay hai bên', role: 'Hạt', blend: 'normal', t: [FALL, dur],
            desc: 'Mười chiếc lá bị thổi văng ra hai bên ở nhịp đầu, bay theo parabol, xoay, rơi lại và nằm yên.',
            draw(c, t, S) { const a = t - FALL; if (a < 0) return; const g = 520; for (const L of S.leaves) { const T = -L.vy * 2 / g, b = Math.min(a, T), x = P.x + L.side * (L.x0 + L.vx * b * (1 - b / (T * 2.2))), y = P.y + 2 + L.vy * b + .5 * g * b * b; leaf(c, x, Math.min(P.y + 2, y), L.s, a > T ? .2 : L.ph + L.spin * b, 1 - smooth(1.2, 1.6, a)); } } },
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

  G.VFX_ELEMENTS = ELEMENTS;
})(typeof window !== 'undefined' ? window : globalThis);
