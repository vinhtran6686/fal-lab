"""fxkit / layers / status: signs attached to a character. `orbiters`: points circling the anchor on a tilted ellipse (stun stars, curses):
front half big and bright, back half small and dark, depth-sorted. `hexdome`: a dome of hexagon cells (a barrier) lit by a wave that
sweeps from the top and rings back down; cells then die one by one."""
import math
from .. import kind, smooth, clamp, out_cubic, out_back, Ink, THIN, shapes
from ._fx import finish


def _star(p, r, rot, k=5, inner=0.45):
    pts = []
    for i in range(2 * k):
        a = rot + math.pi * i / k - math.pi / 2; rr = r if i % 2 == 0 else r * inner
        pts.append((p[0] + rr * math.cos(a), p[1] + rr * math.sin(a)))
    return pts


@kind("orbiters")
def orbiters(c, ph, n=4, rx=46.0, ry=14.0, lift=0.0, size=11.0, speed=5.5, kind_="star", linger=2.5):
    """Points circling the anchor. role primary. Designed for Life(0, 0.12, 0.6, 0.25).
    n: orbiters; rx, ry: half axes of the ellipse, px; lift: raise the ellipse above the anchor, px; size: of one, px; speed: rad/s."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=False); a0 = c.rng("design").uniform(0, 6.28)
    grow = out_back(ph.grow, 2.2) if ph.decay <= 0 else 1.0
    items = []
    for i in range(n):
        a = a0 + 2 * math.pi * i / n + speed * ph.sec
        items.append((math.sin(a), a))
    for z, a in sorted(items):                                                       # far first
        near = z > 0
        p = (x0 + math.cos(a) * rx * s * grow, y0 - lift * s + z * ry * s * grow)
        r = size * s * (0.65 + 0.35 * (z + 1) / 2) * (0.4 + 0.6 * clamp(grow))
        ink.add("main" if near else "deep", _star(p, r, a * 1.5))
        if near: ink.add("hot", _star(p, r * 0.5, a * 1.5))
    # a faint ring on the floor of the orbit
    ring = [(x0 + math.cos(t) * rx * s * grow, y0 - lift * s + math.sin(t) * ry * s * grow) for t in [k * 2 * math.pi / 48 for k in range(48)]]
    ink.add("deep", shapes.ribbon(ring + [ring[0], ring[1]], [1.6 * s] * 50))
    finish(c, ph, ink, linger=linger, grain=5, fade_glow=False)


@kind("hexdome")
def hexdome(c, ph, rx=95.0, ry=105.0, cell=15.0, wave=520.0, linger=2.2, full=True):
    """A dome of hexagon cells. role primary. Designed for Life(0, 0.15, 0.55, 0.45). rx, ry: half width and height of the dome, px;
    cell: hexagon radius, px; wave: speed of the lighting wave, px/s."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); t = ph.sec
    ink = Ink(c, smooth=dict(fillet=0.8, burr=0.3, sigma=0.5))
    R = cell * s; w = math.sqrt(3) * R; h = 1.5 * R
    rows = int(ry * s / h) + 2; cols = int(rx * s / w) + 2
    for j in range(rows):
        for i in range(-cols, cols + 1):
            cx = x0 + i * w + (w / 2 if j % 2 else 0); cy = y0 - j * h
            u, v = (cx - x0) / (rx * s), (cy - y0) / (ry * s)
            d2 = u * u + v * v
            if d2 > 1.0 or (not full and j > 0 and False): continue
            q = c.rng("cell", i, j)
            born = 0.04 * (1 + 4 * (1 - abs(v))) * 0 + (d2 ** 0.5) * 0.12
            if t < born: continue
            die = c.layer.life.attack + c.layer.life.hold + c.layer.life.release * (0.25 + 0.75 * q.random()) if ph.decay > 0 else 1e9
            if ph.decay > 0 and ph.decay > 0.15 + 0.85 * q.random(): continue
            r = R * 0.86 * (0.5 + 0.5 * clamp((t - born) * 14))
            poly = [(cx + r * math.cos(math.pi / 6 + k * math.pi / 3), cy + r * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
            ring_d = abs(math.hypot(cx - x0, cy - y0) - (t * wave * s) % (rx * 2.2 * s))     # the lighting wave: a band of radius that sweeps outward
            lit = ring_d < R * 1.8 or d2 > 0.8
            ink.add("main" if lit else "deep", poly)
            if lit and ring_d < R * 0.9: ink.add("hot", poly)
    finish(c, ph, ink, linger=1.0, grain=6, holes=0.1, opacity={"deep": 0.55})
