"""fxkit / layers / crack: what a hard blow does to a surface. `fracture`: cracks race out of the point of impact (radial arms with side branches
and a few concentric chords, all midpoint-displaced), then the plates between them break off and fall as shards."""
import math
from .. import kind, smooth, clamp, out_cubic, out_expo, angles, Ink, THIN, shapes
from ._fx import finish
from .lightning import _jag, _strip


@kind("fracture")
def fracture(c, ph, arms=9, reach=120.0, width=5.0, chords=2, shards=10, gravity=700.0, linger=3.0):
    """Cracks from the anchor. role primary. Designed for Life(0, 0.08, 0.2, 0.4).
    arms: radial cracks; reach: of the longest, px; width: of a crack at its root, px; chords: ring-shaped cracks joining the arms; shards: pieces that break off."""
    s = c.s; rng = c.rng("design"); x0, y0 = c.o; g = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    ink = Ink(c, smooth=THIN)
    degs = angles(rng, arms, 0, 360, jitter=0.45)
    ends = []
    for i, d in enumerate(degs):
        r = c.rng("arm", i); L = reach * s * r.uniform(0.55, 1.0) * g; a = math.radians(d)
        if L < 4: continue
        e = (x0 + math.cos(a) * L, y0 + math.sin(a) * L * 1.0)
        pts = _jag(r, (x0, y0), e, 4, 0.14); ends.append((pts, a, L))
        ink.add("main", _strip(pts, width * s, width * s * 0.15))
        if len(pts) > 6:
            k = r.randrange(len(pts) // 3, len(pts) * 2 // 3); aa = a + r.uniform(0.5, 1.0) * r.sign()
            bl = L * r.uniform(0.25, 0.45); bp = _jag(r, pts[k], (pts[k][0] + math.cos(aa) * bl, pts[k][1] + math.sin(aa) * bl), 3, 0.18)
            ink.add("main", _strip(bp, width * s * 0.5, width * s * 0.08))
    for j in range(chords):                                                              # concentric chords between neighbouring arms
        rad = (0.35 + 0.3 * j) * reach * s * g
        for i in range(0, len(ends), 2):
            if i + 1 >= len(ends): break
            (p1, a1, L1), (p2, a2, L2) = ends[i], ends[(i + 1) % len(ends)]
            if L1 < rad or L2 < rad: continue
            q1 = (x0 + math.cos(a1) * rad, y0 + math.sin(a1) * rad); q2 = (x0 + math.cos(a2) * rad, y0 + math.sin(a2) * rad)
            ink.add("main", _strip(_jag(c.rng("chord", j, i), q1, q2, 3, 0.2), width * s * 0.45, width * s * 0.45))
    ink.add("hot", shapes.lobed((x0, y0), [reach * s * 0.14 * g * (1 - ph.decay)] * 8, rot=0.4))
    # the shards: plates that pop off after the crack, fall with gravity and spin
    if ph.sec > 0.04:
        for i in range(shards):
            r = c.rng("shard", i); t = ph.sec - 0.04 - r.uniform(0, 0.12)
            if t <= 0: continue
            a = math.radians(r.uniform(0, 360)); rr = reach * s * r.uniform(0.15, 0.8)
            px = x0 + math.cos(a) * rr + math.cos(a) * 60 * s * t; py = y0 + math.sin(a) * rr * 0.9 - 80 * s * t + 0.5 * gravity * s * t * t
            if t > 0.45: continue
            sz = reach * s * r.uniform(0.05, 0.11) * (1 - t / 0.45)
            ang = r.uniform(0, 6.28) + t * r.uniform(-9, 9)
            poly = [(px + sz * math.cos(ang + k * 2.1 + r.uniform(-0.2, 0.2)) * (1.3 if k == 0 else 0.8), py + sz * math.sin(ang + k * 2.1)) for k in range(3)]
            ink.add("main", poly); ink.add("hot", [(x + (px - x) * 0.45, y + (py - y) * 0.45) for x, y in poly])
    finish(c, ph, ink, linger=linger, grain=7, holes=0.25)
