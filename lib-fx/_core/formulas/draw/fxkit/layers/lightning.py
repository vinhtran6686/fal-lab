"""fxkit / layers / lightning: a jagged bolt that strikes down on the layer's anchor (a sky strike, a chain, a ground arc): a
long forked polyline made by midpoint displacement, drawn as a tapered ribbon with a thin white core and a few side forks. It
snaps in at once (the head reaches the ground in the first frames), re-rolls its jaggedness every second frame while it holds
(the flicker of a real bolt), then the main body thins away and the forks die first."""
import math
from .. import kind, smooth, clamp, Ink, THIN, erode, drop_specks, shapes
from .flames import decay_share, on_twos


def _jag(rng, p0, p1, depth, amp):
    """Midpoint displacement: a jagged polyline from p0 to p1."""
    pts = [p0, p1]
    for d in range(depth):
        out = [pts[0]]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = math.hypot(x1 - x0, y1 - y0) or 1.0
            nx, ny = -(y1 - y0) / L, (x1 - x0) / L
            o = rng.uniform(-1, 1) * amp * L / (1.4 ** d)
            out.append(((x0 + x1) / 2 + nx * o, (y0 + y1) / 2 + ny * o)); out.append((x1, y1))
        pts = out
    return pts


def _strip(pts, w0, w1):
    n = len(pts) - 1
    return shapes.ribbon(pts, [w0 + (w1 - w0) * (i / max(1, n)) for i in range(n + 1)])


@kind("lightning")
def lightning(c, ph, height=300.0, width=15.0, forks=3, spread=0.16, dir=90.0, drift=40.0, linger=3.2):
    """A bolt striking the anchor from above. role primary. Designed for Life(0.0, 0.066, 0.1, 0.4).
    height: length of the bolt, px; width: of the main stroke at its thickest, px; forks: side branches; spread: jaggedness
    (share of a segment's length); dir: where the bolt comes from, degrees in the axis frame (90 = straight above); drift: how far
    sideways the top sits from the anchor, px; linger: how slowly it is eaten."""
    rng = c.rng("design"); s = c.s
    ax = c.sp.ang(dir); ux, uy = math.cos(ax), math.sin(ax)                        # unit vector from the anchor towards the sky
    x0, y0 = c.o
    reach = clamp(0.35 + ph.grow * 1.4) if ph.decay <= 0 else 1.0                         # the head races down in the first frames
    step = int(ph.sec * 30) // 2                                                    # re-rolled every second frame: flicker
    r = c.rng("jag", step); r0 = c.rng("top")
    side = r0.uniform(-1, 1) * drift * s
    top = (x0 + ux * height * s - uy * side, y0 + uy * height * s + ux * side)
    full = _jag(r, top, (x0, y0), 5, spread)
    n = max(2, int(len(full) * reach)); pts = full[:n]
    ink = Ink(c, smooth=THIN)
    w = width * s * (1 - 0.5 * ph.decay)
    if len(pts) >= 3:
        ink.add("main", _strip(pts, w * 0.25, w))
        ink.add("hot", _strip(pts, w * 0.12, w * 0.4))
        for i in range(forks):
            fr = c.rng("fork", i)
            k = fr.randrange(max(1, len(pts) // 5), max(2, len(pts) * 3 // 4))
            if k >= len(pts) - 2: continue
            px, py = pts[k]
            ang = math.atan2(y0 - py, x0 - px) + fr.uniform(0.5, 1.0) * fr.sign()
            L = height * s * fr.uniform(0.14, 0.28)
            q = _jag(fr, (px, py), (px + math.cos(ang) * L, py + math.sin(ang) * L), 3, spread * 1.2)
            m = max(2, int(len(q) * clamp(reach * 1.5 - 0.3)))
            if m >= 3: ink.add("main", _strip(q[:m], w * 0.45, w * 0.1))
    if ph.decay > 0:
        d = on_twos(ph, c)
        keep = decay_share(d, linger); seed = rng.randrange(1 << 16)
        body = drop_specks(erode(ink.mask("main"), keep, seed, ink.ss, holes=0.3, grain=9 * s, stretch=2.0), ink.ss, 5 * s * s)
        ink.set("main", body)
        ink.set("hot", erode(ink.mask("hot"), keep ** 1.5, seed + 1, ink.ss, holes=0.3, grain=8 * s) & body)
    glow = 1 - smooth(0.45, 0.85, ph.age)
    if ph.first:
        ink.paint([("main", c.pal.tone("hot")), ("hot", c.pal.tone("white"))], glow=1.0)
    else:
        ink.paint([("main", c.pal.tone("main")), ("hot", c.pal.tone("white"))], glow=glow)
