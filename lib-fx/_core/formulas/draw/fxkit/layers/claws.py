"""fxkit / layers / claws: parallel rake marks. `claw`: n curved strokes that tear across one after another, each a ribbon with a sharp start,
a fat middle and a needle end, with a hot edge; `cross` makes the strokes alternate direction so two of them form an X."""
import math
from .. import kind, smooth, clamp, out_expo, out_cubic, Ink, THIN, shapes
from ._fx import finish


@kind("claw")
def claw(c, ph, n=3, length=150.0, spacing=26.0, width=17.0, bend=0.3, slant=-35.0, stagger=0.35, cross=False, linger=3.0):
    """Rake marks centred on the anchor. role primary. Designed for Life(0, 0.12, 0.08, 0.35).
    n: strokes; length: of one, px; spacing: between neighbours across the stroke direction, px; width: at the fattest, px;
    bend: how much each stroke bows (share of its length); slant: angle of the strokes from the axis a -> b, degrees;
    stagger: how far apart in time they start (share of the attack); cross: alternate strokes run the other way, crossing the first."""
    s = c.s; rng = c.rng("design"); x0, y0 = c.o; ink = Ink(c, smooth=THIN)
    for i in range(n):
        side = (i - (n - 1) / 2)
        flip = -1 if (cross and i % 2) else 1
        ang = c.sp.ang(slant * flip)
        nx, ny = -math.sin(ang), math.cos(ang)
        cx, cy = x0 + nx * side * spacing * s * (0 if cross else 1), y0 + ny * side * spacing * s * (0 if cross else 1)
        r = c.rng("claw", i); L = length * s * r.uniform(0.85, 1.1)
        t = clamp((ph.grow - i * stagger / max(1, n - 1)) / (1 - stagger)) if ph.decay <= 0 else 1.0
        if t <= 0.02: continue
        head = out_expo(t); tail = ph.decay * 0.9
        N = 24; pts, ws = [], []
        for k in range(N + 1):
            u = tail + (head - tail) * k / N
            along = (u - 0.5) * L
            off = bend * L * (0.25 - (u - 0.5) ** 2) * (-1 if flip < 0 else 1) * 2
            pts.append((cx + math.cos(ang) * along + nx * off, cy + math.sin(ang) * along + ny * off))
            prof = math.sin(math.pi * u) ** 0.7 * (0.35 + 0.65 * u)                    # a sharp start, the weight toward the far end, a needle finish
            ws.append(width * s * prof * (head - tail + 0.2))
        ink.add("main", shapes.ribbon(pts, ws)); ink.add("hot", shapes.ribbon(pts, [w * 0.35 for w in ws], bias=0.5))
    finish(c, ph, ink, linger=linger, grain=8, stretch=2.2)
