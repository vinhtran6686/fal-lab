"""fxkit / layers / dark: shadow magic built from fields. `tendrils`: curling feelers grown from the anchor by walking a heading that sways with a
travelling wave (they sway, hook at the tip, then wither from the tip); `vortex`: logarithmic-spiral arms turning around a black core (use plane ground)."""
import math
from .. import kind, smooth, clamp, out_cubic, out_back, angles, sizes, Ink, THIN, shapes
from ._fx import finish


@kind("tendrils")
def tendrils(c, ph, n=6, length=150.0, width=20.0, fan=110.0, sway=0.55, root_w=60.0, root_h=16.0, linger=3.0):
    """Feelers growing out of the anchor. role primary. Designed for Life(0, 0.25, 0.3, 0.45). n: count; length: of the longest, px; width: at the root, px;
    fan: spread of the directions, degrees around straight up; sway: how far each curls (radians); root_w, root_h: the roots are scattered over this patch of floor, px."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); ink = Ink(c, smooth=True); t = ph.sec
    g = out_back(ph.grow, 1.3) if ph.decay <= 0 else 1.0
    szs = sizes(rng, n, heroes=1, mid=0.7, small=0.45, jitter=0.1); degs = angles(rng, n, -fan / 2, fan / 2, jitter=0.5)
    for i in range(n):
        q = c.rng("t", i); L = length * s * szs[i] * min(1.0, g); a0 = -math.pi / 2 + math.radians(degs[i]); ph0 = q.uniform(0, 6.28); N = 36
        head = 1.0 - ph.decay * 0.85
        x, y, a = x0 + (degs[i] / max(1.0, fan / 2)) * root_w * s + q.uniform(-4, 4) * s, y0 + q.uniform(-1, 1) * root_h * s, a0
        pts, ws = [(x, y)], [width * s]
        for k in range(1, N + 1):
            u = k / N
            if u > head: break
            a = a0 + sway * math.sin(2 * math.pi * (u * 1.2 - t * 0.9) + ph0) * u 
            x += math.cos(a) * L / N; y += math.sin(a) * L / N
            pts.append((x, y)); ws.append(width * s * ((1 - u) ** 0.7 * 0.8 + 0.2 * math.sin(math.pi * min(1, u * 1.1)) ** 2) + 1.5 * s)
        if len(pts) > 3:
            ink.add("main", shapes.ribbon(pts, ws)); ink.add("deep", shapes.ribbon(pts[:len(pts) * 2 // 3], [w * 0.5 for w in ws[:len(pts) * 2 // 3]], bias=0.4))
            ink.add("hot", shapes.lobed(pts[-1], [width * s * 0.55, width * s * 0.7, width * s * 0.5, width * s * 0.65, width * s * 0.5, width * s * 0.7], rot=a))
    finish(c, ph, ink, linger=linger, grain=9, stretch=2.0)


@kind("vortex")
def vortex(c, ph, arms=4, r=100.0, core=24.0, turn=2.4, spin=2.0, width=16.0, linger=2.6):
    """Spiral arms around a dark core. role primary. Designed for Life(0, 0.25, 0.5, 0.45). arms: count; r: outer radius, px; core: radius of the core, px;
    turn: how many turns an arm makes; spin: turns per second; width: of an arm where it is fattest, px."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=True); t = ph.sec; g = out_cubic(ph.grow) if ph.decay <= 0 else 1.0
    R = r * s * (0.25 + 0.75 * g); N = 40
    for i in range(arms):
        a0 = 2 * math.pi * i / arms + 2 * math.pi * spin * t
        pts, ws = [], []
        for k in range(N + 1):
            u = k / N; rr = core * s * 0.8 + (R - core * s * 0.8) * u ** 0.85; a = a0 + turn * 2 * math.pi * u * 0.5 * (1 - 0.0)
            pts.append((x0 + rr * math.cos(a), y0 + rr * math.sin(a))); ws.append(width * s * math.sin(math.pi * min(1, u * 0.95 + 0.05)) ** 0.8 * (0.4 + 0.6 * (1 - u)) + 1.5 * s)
        ink.add("main", shapes.ribbon(pts, ws)); ink.add("hot", shapes.ribbon(pts[2:-8], [w * 0.28 for w in ws[2:-8]], bias=0.6))
    ink.add("deep", shapes.lobed((x0, y0), [core * s * (0.9 + 0.12 * math.sin(t * 9 + k * 1.7)) * (0.6 + 0.4 * g) for k in range(9)]))
    finish(c, ph, ink, linger=linger, grain=8, stretch=1.0)
