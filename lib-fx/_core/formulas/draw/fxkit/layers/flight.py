"""fxkit / layers / flight: things that travel a -> b. `spinner`: a pinwheel of crescent blades spinning as it flies, with after-images in two
darker tones; `puffs`: smoke puffs left along a lobbed path; `arcwave`: a crescent wave of force sweeping a -> b with two echoes."""
import math
from .. import kind, smooth, clamp, out_cubic, out_expo, Ink, THIN, shapes
from ._fx import finish


def _pinwheel(p, r, rot, blades=3):
    polys = []
    for k in range(blades):
        a = rot + 2 * math.pi * k / blades
        polys.append(shapes.tongue(p, a, r, r * 0.42, lean=1.3, belly=0.35, sharp=1.3, foot=0.1, n=14))
    return polys


@kind("spinner")
def spinner(c, ph, r=34.0, blades=3, spin=24.0, bend=0.0, ghosts=3, linger=3.0):
    """A spinning blade wheel flying a -> b. role primary. Designed for Life(-0.3, 0.3, 0.0, 0.12).
    r: radius, px; blades: arms; spin: rad/s; bend: bow of the flight; ghosts: after-images."""
    s = c.s; sp = c.sp; ink = Ink(c, smooth=THIN)
    f = ph.grow if ph.decay <= 0 else 1.0
    if ph.decay <= 0.0 or ph.decay < 0.35:
        for gi in range(ghosts, -1, -1):
            fg = f - gi * 0.045
            if fg <= 0: continue
            p, a = sp.path(fg, bend)
            tone = ("hot", "main", "deep", "deep")[min(gi, 3)] if gi == 0 else ("main" if gi == 1 else "deep")
            for poly in _pinwheel(p, r * s * (1 - 0.1 * gi), spin * (ph.sec - gi * 0.012), blades):
                ink.add(tone if gi else "main", poly)
            if gi == 0: ink.add("hot", shapes.lobed(p, [r * s * 0.3] * 6))
    finish(c, ph, ink, linger=linger, grain=6, fade_glow=False)


@kind("puffs")
def puffs(c, ph, n=9, size=22.0, bend=0.25, rise=26.0, linger=2.2):
    """Smoke puffs strung along the flight path, each born when the shot passes it, swelling, drifting up and tearing. role smoke.
    Designed for Life(-0.3, 0.3, 0.15, 0.55). n: puffs; size: final radius, px; bend: bow of the path; rise: how far they drift up, px."""
    s = c.s; sp = c.sp; T = c.layer.life.attack; ink = Ink(c, smooth=True)
    for i in range(n):
        q = c.rng("puff", i); f = (i + 0.5) / n
        born = f * T; t = ph.sec - born
        if t < 0: continue
        (x, y), a = sp.path(f, bend)
        k = clamp(t / 0.35); R = size * s * (0.4 + 0.6 * out_cubic(k)) * (1 - 0.35 * f) * q.uniform(0.8, 1.1)
        y -= rise * s * k
        radii = [R * q.uniform(0.75, 1.15) for _ in range(7)]
        ink.add("main", shapes.lobed((x, y), radii, rot=q.uniform(0, 6.28), sy=0.85))
        ink.add("deep", shapes.lobed((x + R * 0.18, y + R * 0.2), [w * 0.62 for w in radii], rot=1.0, sy=0.85))
    finish(c, ph, ink, linger=linger, glow=0.0, grain=11, holes=0.45, opacity={"main": 0.8})


@kind("arcwave")
def arcwave(c, ph, radius=70.0, span=70.0, thick=26.0, echoes=2, reachf=1.0, linger=2.8):
    """A crescent of force sweeping from a to b, horns trailing back, two dimmer echoes behind. role primary. Designed for Life(0, 0.3, 0.0, 0.25).
    radius: of the crescent's arc, px; span: half angle of the arc, degrees; thick: of the crescent at its middle, px."""
    s = c.s; sp = c.sp; ink = Ink(c, smooth=True)
    f = out_cubic(ph.grow) * reachf if ph.decay <= 0 else reachf
    for e in range(echoes + 1):
        fe = f - e * 0.1
        if fe <= 0: continue
        (cx, cy), a = sp.path(fe)
        R = radius * s * (1 + 0.12 * e); th = thick * s * (1 - 0.25 * e) * (1 - 0.5 * ph.decay)
        ph_span = math.radians(span) * (1 - 0.15 * e)
        outer, inner = [], []
        N = 28
        for k in range(N + 1):
            u = -ph_span + 2 * ph_span * k / N; w = math.cos(u / ph_span * math.pi / 2) ** 1.2
            ox, oy = R * math.cos(u), R * math.sin(u)
            ix, iy = (R - th * w) * math.cos(u), (R - th * w) * math.sin(u)
            ca, sa = math.cos(a), math.sin(a)
            outer.append((cx + ca * ox - sa * oy, cy + sa * ox + ca * oy)); inner.append((cx + ca * ix - sa * iy, cy + sa * ix + ca * iy))
        poly = outer + inner[::-1]
        ink.add("deep" if e else "main", poly)
        if e == 0: ink.add("hot", [(x + (px - x) * 0.0, y) for (x, y), (px, _) in zip(outer[3:-3], inner[3:-3])] + [p for p in outer[3:-3]][::-1] if False else outer[4:-4] + [((o[0] * 0.78 + i[0] * 0.22), (o[1] * 0.78 + i[1] * 0.22)) for o, i in zip(outer[4:-4], inner[4:-4])][::-1])
    finish(c, ph, ink, linger=linger, grain=8)
