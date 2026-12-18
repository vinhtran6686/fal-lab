"""fxkit / layers / charge: gathering energy. `converge`: slivers spiral INTO the anchor (polar motion r = R (1-p)^k, angle winds with p)
while an orb of lobed mass swells and pulses; at the end the orb pops (decay). `chevrons`: stacked arrow-heads rise off the anchor."""
import math
from .. import kind, smooth, clamp, out_cubic, in_cubic, angles, sizes, Ink, THIN, shapes
from ._fx import finish


@kind("converge")
def converge(c, ph, n=14, radius=130.0, orb=26.0, spin=2.2, tail=0.16, squash=1.0, linger=3.0):
    """Slivers spiral in, an orb swells. role primary. Designed for Life(-0.5, 0.5, 0.0, 0.3): grow = the gathering, decay = the pop.
    n: slivers; radius: where they start, px; orb: final radius of the orb, px; spin: turns the spiral makes; tail: length of a sliver's trail
    (share of its path); squash: y squash of the whole spiral (0.35 = a disc lying on the ground)."""
    s = c.s; rng = c.rng("design"); x0, y0 = c.o; g = ph.grow
    ink = Ink(c, smooth=THIN)
    th0 = angles(rng, n, 0, 360, jitter=0.5)
    delay = [rng.uniform(0, 0.45) for _ in range(n)]
    def pos(i, p):
        r = radius * s * (1 - p) ** 1.7
        a = math.radians(th0[i]) + spin * 2 * math.pi * p
        return (x0 + r * math.cos(a), y0 + r * math.sin(a) * squash)
    if ph.decay <= 0:
        for i in range(n):
            p1 = clamp((g - delay[i]) / (1 - delay[i] + 1e-6))
            if p1 <= 0.02 or p1 >= 0.995: continue
            p0 = max(0.0, p1 - tail)
            pts = [pos(i, p0 + (p1 - p0) * k / 10) for k in range(11)]
            ink.add("main", shapes.ribbon(pts, [(2 + 7 * (k / 10) ** 1.2) * s * (0.6 + 0.4 * (1 - p1)) for k in range(11)]))
    r = orb * s * (0.15 + 0.85 * out_cubic(g * 1.2)) * (1 + 0.5 * ph.decay)
    if ph.decay < 0.999:
        wob = [r * (1 + 0.14 * math.sin(ph.sec * 17 + k * 1.9) * (1 - ph.decay)) for k in range(8)]
        ink.add("main", shapes.lobed((x0, y0), wob, rot=ph.sec * 2.0, sy=squash))
        ink.add("hot", shapes.lobed((x0, y0), [w * 0.55 for w in wob], rot=-ph.sec * 3.0, sy=squash))
    finish(c, ph, ink, linger=linger, grain=9)


@kind("chevrons")
def chevrons(c, ph, n=3, width=60.0, thick=16.0, rise=130.0, gap=0.16, down=False, linger=2.4):
    """Stacked arrow-heads rising from the anchor, one after another, each drawn sharp and eaten as it climbs (a buff / heal read).
    role primary. Designed for Life(0, 0.3, 0.1, 0.35). width: of the arrow, px; thick: of its stroke; rise: total climb, px; gap: delay between two
    (share of the attack); down: arrows fall instead (a curse)."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=dict(fillet=1.5, burr=0.6, sigma=0.6))
    sgn = 1 if down else -1
    for i in range(n):
        q = clamp((ph.sec / max(0.05, c.layer.life.length) - i * gap) / (1 - n * gap * 0.6))
        if q <= 0 or q >= 1: continue
        cy = y0 + sgn * rise * s * (q ** 0.8) - sgn * 0 + (0 if down else 0)
        w = width * s * (1 - 0.25 * q); th = thick * s * (1 - 0.5 * q)
        v = sgn                                                                       # screen direction the tip points to (up = -1)
        tip = (x0, cy + v * w * 0.35)
        poly = [tip, (x0 + w / 2, cy - v * w * 0.15), (x0 + w / 2, cy - v * (w * 0.15 + th)), (x0, tip[1] + v * 0 - v * th * 0.55 + v * (-0)), (x0 - w / 2, cy - v * (w * 0.15 + th)), (x0 - w / 2, cy - v * w * 0.15)]
        poly[3] = (x0, tip[1] - v * th * 1.1)
        ink.add("main" if q < 0.7 else "deep", poly)
        ink.add("hot", [(px, py) for px, py in [tip, (x0 + w * 0.22, cy - v * w * 0.0), (x0, tip[1] - v * th * 0.5), (x0 - w * 0.22, cy - v * w * 0.0)]])
    finish(c, ph, ink, linger=linger, grain=7, fade_glow=False)
