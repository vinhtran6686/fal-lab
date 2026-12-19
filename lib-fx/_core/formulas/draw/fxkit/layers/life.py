"""fxkit / layers / life: how a character comes and goes. `scanline`: a bright band sweeps up (or down) a body-sized rectangle, leaving pixel
squares that drift off it (materialise / dematerialise); `motes`: a body-sized cloud of diamonds that lift off from the top down (death, soul);
`risering`: elliptical rings climbing a cylinder around the anchor (level up); `runecircle`: a rotating geometric seal drawn flat (use plane ground)."""
import math
from .. import kind, smooth, clamp, out_cubic, out_expo, in_cubic, Ink, THIN, shapes
from ._fx import finish


def _sq(p, r, rot=0.0):
    return [(p[0] + r * math.cos(rot + math.pi / 4 + k * math.pi / 2) * 1.414, p[1] + r * math.sin(rot + math.pi / 4 + k * math.pi / 2) * 1.414) for k in range(4)]


def _ring(cx, cy, rx, ry, w, n=48):
    pts = [(cx + rx * math.cos(2 * math.pi * k / n), cy + ry * math.sin(2 * math.pi * k / n)) for k in range(n + 2)]
    return shapes.ribbon(pts, [w] * len(pts))


@kind("scanline")
def scanline(c, ph, w=60.0, h=120.0, n=46, band=7.0, reverse=False, linger=2.6):
    """A band sweeping over a rectangle w x h standing on the anchor (feet), spraying pixels. role primary. Designed for Life(0, 0.3, 0.1, 0.35).
    reverse: the band sweeps down and the pixels fly off upward (a dematerialise)."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); ink = Ink(c, smooth=False)
    g = ph.grow if ph.decay <= 0 else 1.0
    p = (1 - g) if reverse else g
    yb = y0 - h * s * (p if not reverse else 1 - (1 - p))
    yb = y0 - h * s * (g if not reverse else 1 - g)
    if ph.decay <= 0.0 and 0.0 < g < 1.0 or (ph.decay <= 0 and g >= 1.0 and False):
        bw = w * s * 0.62
        ink.add("main", [(x0 - bw, yb), (x0 + bw, yb), (x0 + bw * 0.9, yb - band * s), (x0 - bw * 0.9, yb - band * s)])
        ink.add("hot", [(x0 - bw * 0.8, yb - band * 0.25 * s), (x0 + bw * 0.8, yb - band * 0.25 * s), (x0 + bw * 0.8, yb - band * 0.7 * s), (x0 - bw * 0.8, yb - band * 0.7 * s)])
    for i in range(n):
        q = c.rng("px", i); pb = q.random(); xx = x0 + (q.random() - 0.5) * w * s
        a = g - pb if not reverse else pb - g
        if a <= 0 or a > 0.55: continue
        yy = y0 - h * s * pb - (a * 140 * s) * (1 if not reverse else 1) * (-1 if reverse else 1)
        size = q.uniform(2.5, 5.5) * s * (1 - a * 1.7)
        if size < 1: continue
        ink.add("main" if q.random() < 0.75 else "hot", _sq((xx, yy), size * 0.7, q.uniform(0, 1)))
    if ph.decay > 0:                                                              # after the sweep: the remaining pixels burn out
        for i in range(14):
            q = c.rng("tail", i); xx = x0 + (q.random() - 0.5) * w * s; yy = y0 - q.random() * h * s - ph.decay * 60 * s
            ink.add("main", _sq((xx, yy), q.uniform(1.8, 3.6) * s * (1 - ph.decay) * 0.7, q.random()))
    finish(c, ph, ink, linger=linger, grain=3, holes=0.1, fade_glow=False)


@kind("motes")
def motes(c, ph, n=46, w=56.0, h=110.0, rise=120.0, drift=22.0, size=5.0, from_top=True, linger=2.2):
    """A body-sized cloud of diamonds lifting off. role particles. Designed for Life(0, 0.3, 0.2, 0.45).
    n: motes; w, h: size of the body they come from, px (feet at the anchor); rise: how far they climb, px; drift: sideways sway, px;
    from_top: the top lifts first (a body coming apart from the head down); False = from the feet up."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=False); T = c.layer.life.length
    for i in range(n):
        q = c.rng("m", i); fx = q.uniform(-0.5, 0.5); fy = q.random()
        bx, by = x0 + fx * w * s, y0 - fy * h * s
        born = (1 - fy if from_top else fy) * 0.55 * c.layer.life.attack + q.uniform(0, 0.08)
        t = ph.sec - born
        life = q.uniform(0.35, 0.6)
        if t < 0 or t > life: continue
        u = t / life
        x = bx + math.sin(6 * u + q.uniform(0, 6.28)) * drift * s * u + fx * 20 * s * u
        y = by - rise * s * q.uniform(0.5, 1.0) * out_cubic(u)
        r = size * s * q.uniform(0.6, 1.2) * (1 - u ** 1.5)
        if r < 0.8: continue
        d = [(x, y - r * 1.5), (x + r, y), (x, y + r * 1.5), (x - r, y)]
        ink.add("main" if u < 0.55 else "deep", d)
        if u < 0.2: ink.add("hot", [(x, y - r * 0.8), (x + r * 0.5, y), (x, y + r * 0.8), (x - r * 0.5, y)])
    finish(c, ph, ink, linger=linger, grain=3, holes=0.05, fade_glow=False)


@kind("risering")
def risering(c, ph, n=4, rx=44.0, ry=12.0, rise=130.0, width=5.0, taper=0.6, linger=2.4):
    """Ellipses climbing a cylinder around the anchor, thinning and shrinking as they rise. role primary. Designed for Life(0, 0.4, 0.2, 0.35).
    n: rings alive at once; rx, ry: half axes at the bottom, px; rise: total climb, px; width: stroke at the bottom, px; taper: how much they shrink at the top (0..1)."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=THIN)
    T = c.layer.life.attack + c.layer.life.hold
    for i in range(n):
        u = (ph.sec / max(0.05, T) * 1.1 - i / n)
        if ph.decay > 0: u = 1.0 * (1 + ph.decay) - i / n * 0.0 + 0.0
        if u <= 0 or u >= 1.0: continue
        u = clamp(u)
        k = out_cubic(u) * 0.55 + u * 0.45
        cy = y0 - rise * s * k; sc = 1 - taper * k; wd = width * s * (1 - 0.8 * u)
        ink.add("main", _ring(x0, cy, rx * s * sc, ry * s * sc, wd))
        if u < 0.35: ink.add("hot", _ring(x0, cy, rx * s * sc, ry * s * sc, wd * 0.4))
    finish(c, ph, ink, linger=linger, grain=5, holes=0.2)


@kind("runecircle")
def runecircle(c, ph, r=80.0, points=7, skip=3, ticks=28, spin=0.8, width=3.5, sx=1.0, linger=2.6):
    """A rotating seal: two rings, a star polygon {points/skip} and tick marks, all drawn in a flat circle (give the layer plane=("ground", 0.35)).
    role primary. Designed for Life(0, 0.25, 0.4, 0.35). sx: x squash (0.3 = a vertical gate seen edge-on); r: outer radius, px; spin: turns per second of the inner star."""
    s = c.s; x0, y0 = c.o; ink0 = Ink(c, smooth=THIN); g = out_cubic(ph.grow) if ph.decay <= 0 else 1.0
    class _I:
        t = ink0.t
        def add(self, tone, pts): ink0.add(tone, [(x0 + (x - x0) * sx, y) for x, y in pts])
        def __getattr__(self, k): return getattr(ink0, k)
    ink = _I()
    ink.t = ink0.t
    R = r * s * (0.3 + 0.7 * g); w = width * s; t = ph.sec
    ink.add("main", _ring(x0, y0, R, R, w, 72)); ink.add("main", _ring(x0, y0, R * 0.86, R * 0.86, w * 0.6, 72))
    ang0 = 2 * math.pi * spin * t
    verts = [(x0 + R * 0.84 * math.cos(ang0 + 2 * math.pi * i / points), y0 + R * 0.84 * math.sin(ang0 + 2 * math.pi * i / points)) for i in range(points)]
    i = 0
    for _ in range(points):
        a, b = verts[i], verts[(i + skip) % points]
        pts = [(a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10) for k in range(11)]
        ink.add("hot" if g < 1.0 or ph.first else "main", shapes.ribbon(pts, [w * 0.7] * 11)); i = (i + skip) % points
    for k in range(ticks):
        a = -ang0 * 0.5 + 2 * math.pi * k / ticks; l = R * (0.07 if k % 4 else 0.13)
        p0 = (x0 + R * math.cos(a), y0 + R * math.sin(a)); p1 = (x0 + (R - l) * math.cos(a), y0 + (R - l) * math.sin(a))
        ink.add("main", shapes.ribbon([p0, p1], [w * 0.9, w * 0.9]))
    ink.add("deep", _ring(x0, y0, R * 0.6, R * 0.6, w * 0.6, 60))
    finish(c, ph, ink0, linger=linger, grain=6, holes=0.15, stretch=1.0)
