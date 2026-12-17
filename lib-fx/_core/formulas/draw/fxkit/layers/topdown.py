"""fxkit / layers / topdown: kinds written for a high, tilted-down camera (Kingdom Rush view). The ground is a plane squashed to y/x = k (about 0.35-0.55):
draw anything that lies on the floor with these kinds and give the layer plane=("ground", k).
`groundslash`: a blade swept along a circle on the floor (swing, spin, whirl); `lance`: a thrust line with pressure chevrons running ahead of the tip;
`lines`: parallel streak lines (dash, scorch, wind); `groundshadow`: the flat shadow of something flying, on the straight a -> b line under its arc;
`pool`: a flat bubbling puddle; `jaws`: two toothed jaws closing; `bubble`: a glossy sphere shield."""
import math
from .. import kind, smooth, clamp, out_cubic, out_expo, out_back, Ink, THIN, shapes
from ._fx import finish


@kind("groundslash")
def groundslash(c, ph, r=90.0, a0=-100.0, sweep=200.0, thick=26.0, echoes=2, tail=0.62, rise=0.08, linger=2.8):
    """A swept band on a floor circle. role primary. Designed for Life(0, 0.1, 0.05, 0.3). Give the layer plane=("ground", 0.45).
    r: radius, px; a0: start angle (axis frame, degrees: 0 ahead, positive = towards the upper side); sweep: degrees swept (negative = the other way, over 360 = a whirl);
    thick: width of the band at the head, px; echoes: dimmer trailing bands; tail: how much of the sweep the band covers behind the head; rise: radius growth along the band."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=True)
    f = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    head = f; tl = max(0.0, head - tail) if ph.decay <= 0 else min(1.0, (1 - tail) + tail * ph.decay * 1.0)
    for e in range(echoes + 1):
        h1 = head - 0.07 * e; t0 = max(0.0, tl - 0.07 * e) if ph.decay <= 0 else min(h1, tl)
        if h1 - t0 < 0.03: continue
        N = max(10, int(abs(sweep) / 8)); pts, ws = [], []
        for k in range(N + 1):
            u = t0 + (h1 - t0) * k / N; ang = c.sp.ang(a0 + sweep * u); rr = r * s * (1 + rise * u) * (1 - 0.1 * e)
            pts.append((x0 + rr * math.cos(ang), y0 + rr * math.sin(ang)))
            v = (k / N); ws.append(thick * s * (v ** 1.25) * (1 - 0.3 * e) + 1.0 * s)
        ink.add("deep" if e else "main", shapes.ribbon(pts, ws))
        if e == 0: ink.add("hot", shapes.ribbon(pts[N // 3:], [w * 0.3 for w in ws[N // 3:]], bias=0.7))
    finish(c, ph, ink, linger=linger, grain=8, stretch=2.5)


@kind("lance")
def lance(c, ph, width=16.0, chevrons=4, wing=30.0, spread=34.0, linger=2.8):
    """A thrust along a -> b: a sharp spear streak and arrow-head pressure waves that run ahead of and trail the tip. role primary. Designed for Life(0, 0.066, 0.12, 0.3).
    width: of the streak at its thickest, px; chevrons: pressure waves; wing: length of a chevron arm, px; spread: opening angle of the chevrons, degrees."""
    s = c.s; sp = c.sp; ink = Ink(c, smooth=THIN)
    f = out_cubic(ph.grow) if ph.decay <= 0 else 1.0; tail = ph.decay * 0.9
    if f - tail < 0.03: return
    N = 24; pts = []; ws = []
    for k in range(N + 1):
        u = tail + (f - tail) * k / N; (x, y), a = sp.path(u); pts.append((x, y))
        v = k / N; ws.append(width * s * (v ** 0.6) * (1 - v ** 6) + 0.6 * s)
    ink.add("main", shapes.ribbon(pts, ws)); ink.add("hot", shapes.ribbon(pts[N // 3:], [w * 0.35 for w in ws[N // 3:]]))
    tip, a = sp.path(f)
    for i in range(chevrons):
        q = f - 0.07 - i * 0.17 * (1 - 0.3 * ph.decay)
        if q <= tail: continue
        (x, y), a = sp.path(q); L = wing * s * (1 - 0.13 * i); th = width * s * 0.5 * (1 - 0.15 * i)
        for side in (-1, 1):
            ang = a + math.pi + side * math.radians(spread)
            ink.add("main" if i == 0 else "deep", shapes.ribbon([(x, y), (x + math.cos(ang) * L, y + math.sin(ang) * L)], [th, th * 0.25]))
    finish(c, ph, ink, linger=linger, grain=7, stretch=2.5)


@kind("lines")
def lines(c, ph, n=7, length=170.0, width=5.0, spread=60.0, dir=0.0, lead=0.0, linger=2.6):
    """Parallel streak lines laid along a direction from the anchor, staggered in length and start, thin at both ends, growing out then retreating.
    role primary / accent. Designed for Life(0, 0.08, 0.1, 0.3). Give the layer plane=("ground", k) for lines on the floor.
    dir: direction, axis frame degrees (0 = towards b, 180 = behind); length: px (0 = the whole a -> b distance); spread: width of the bundle, px; lead: start offset along dir, px."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=THIN)
    ang = c.sp.ang(dir); ca, sa = math.cos(ang), math.sin(ang); nx, ny = -sa, ca
    L0 = (length if length else c.sp.len / s) * s
    g = out_cubic(ph.grow) if ph.decay <= 0 else 1.0; tl = ph.decay * 0.9
    for i in range(n):
        q = c.rng("ln", i); off = (i - (n - 1) / 2) / max(1, (n - 1) / 2) * spread * s * 0.5 + q.uniform(-3, 3) * s
        L = L0 * q.uniform(0.45, 1.0); st = lead * s + q.uniform(0, 0.15) * L0
        a = tl; b = clamp(g * 1.15 - q.uniform(0, 0.15))
        if b - a < 0.04: continue
        N = 16; pts = [(x0 + ca * (st + L * (a + (b - a) * k / N)) + nx * off, y0 + sa * (st + L * (a + (b - a) * k / N)) + ny * off) for k in range(N + 1)]
        w = width * s * q.uniform(0.7, 1.3)
        ink.add("main", shapes.ribbon(pts, [w * math.sin(math.pi * (0.06 + 0.88 * k / N)) ** 0.7 for k in range(N + 1)]))
        if q.random() < 0.4: ink.add("hot", shapes.ribbon(pts[N // 4:], [w * 0.35] * (N + 1 - N // 4)))
    finish(c, ph, ink, linger=linger, grain=6, stretch=3.0)


@kind("groundshadow")
def groundshadow(c, ph, r=24.0, linger=2.0):
    """The flat shadow of a thing in flight, running along the straight line a -> b on the floor (smaller when the thing is high). role accent.
    Designed for the same Life as the flight (e.g. Life(-0.3, 0.3, 0.0, 0.15)). r: radius, px."""
    s = c.s; sp = c.sp; ink = Ink(c, smooth=True)
    f = ph.grow if ph.decay <= 0 else 1.0
    if f <= 0.02: return
    (x, y), _ = sp.path(min(1.0, f), 0.0)
    R = r * s * (1.0 - 0.35 * math.sin(math.pi * min(1.0, f))) * (1 - ph.decay)
    ink.add("main", shapes.lobed((x, y), [R] * 8, sy=0.4))
    finish(c, ph, ink, linger=linger, glow=0.0, grain=5, opacity={"main": 0.45}, fade_glow=False)


@kind("pool")
def pool(c, ph, r=70.0, lobes=9, bubbles=6, linger=2.2):
    """A flat bubbling puddle that spreads, simmers and dries from the rim. role ground. Designed for Life(0, 0.2, 0.5, 0.5). Give the layer plane=("ground", 0.4).
    r: radius, px; lobes: wobbles of the rim; bubbles: bubbles that swell and pop on it."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); ink = Ink(c, smooth=True); t = ph.sec
    g = out_cubic(ph.grow) if ph.decay <= 0 else 1.0
    radii = [r * s * g * (0.82 + 0.3 * rng.random()) * (1 + 0.05 * math.sin(t * 5 + k)) for k in range(lobes)]
    ink.add("main", shapes.lobed((x0, y0), radii)); ink.add("deep", shapes.lobed((x0, y0), [w * 0.72 for w in radii], rot=0.3))
    for i in range(bubbles):
        q = c.rng("bub", i); per = q.uniform(0.35, 0.6); u = ((t + q.random()) % per) / per
        a = q.uniform(0, 6.28); d = q.random() ** 0.5 * r * s * 0.55 * g
        br = q.uniform(4, 9) * s * math.sin(math.pi * u) ** 0.6 * g
        if br > 1.2: ink.add("hot", shapes.lobed((x0 + d * math.cos(a), y0 + d * math.sin(a)), [br] * 6))
    finish(c, ph, ink, linger=linger, glow=0.35, grain=9, holes=0.4, stretch=1.0, opacity={"deep": 0.55})


@kind("jaws")
def jaws(c, ph, r=62.0, teeth=6, gape=0.9, linger=3.0):
    """Two toothed jaws that snap shut on the anchor. role primary. Designed for Life(0, 0.08, 0.12, 0.3). r: radius of the bite, px; teeth: per jaw; gape: how wide they start (share of r)."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=dict(fillet=0.8, burr=0.4, sigma=0.5)); f = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    open_ = r * s * gape * (1 - f) + 2 * s
    for side in (-1, 1):
        cy = y0 + side * open_
        N = 22; outer, inner = [], []
        for k in range(N + 1):
            a = math.radians(-(60 - 120 * k / N) - 90 * 0)               # an arc spanning 120 degrees
            ang = math.radians(-60 + 120 * k / N) if side > 0 else math.radians(180 + 60 - 120 * k / N)
            xx = x0 + r * s * math.sin(math.pi * k / N) * 0 + (k / N - 0.5) * 2 * r * s * 0.95
            yy = cy + side * (-(r * s * 0.34) * math.cos(math.pi * (k / N - 0.5)) * 1.0) * 0 + side * (r * s * 0.34) * (1 - math.cos(math.pi * (k / N - 0.5) * 1.0)) * -1
            outer.append((xx, yy)); inner.append((xx, yy + side * (-1) * 0))
        pts = [(x0 + (k / N - 0.5) * 2 * r * s * 0.95, cy + side * r * s * 0.36 * (math.cos(math.pi * (k / N - 0.5)) - 1) * -1 * 0 + side * r * s * 0.28 * (math.sin(math.pi * (k / N)) ** 0.8)) for k in range(N + 1)]
        ink.add("main", shapes.ribbon(pts, [r * s * 0.2 * math.sin(math.pi * (0.05 + 0.9 * k / N)) ** 0.8 + 2 * s for k in range(N + 1)]))
        for i in range(teeth):
            u = (i + 0.5) / teeth; px, py = pts[int(u * N)]
            h = r * s * 0.22 * math.sin(math.pi * u) ** 0.7 * (1.0 if i % 2 == 0 else 0.75)
            ink.add("hot", [(px - 5 * s, py), (px + 5 * s, py), (px + (1 if i % 2 else -1) * 1.5 * s, py - side * h)])
    finish(c, ph, ink, linger=linger, grain=7, stretch=1.5)


@kind("bubble")
def bubble(c, ph, rx=40.0, ry=52.0, linger=2.2):
    """A glossy sphere shield around the character: a rim, a see-through body, a highlight arc and a glint; it wobbles, then pops from the rim.
    role primary. Designed for Life(0, 0.15, 0.6, 0.35); put the layer at ("a", 0, ry * 0.9) so the sphere stands on the feet."""
    s = c.s; x0, y0 = c.o; ink = Ink(c, smooth=True); t = ph.sec
    g = out_back(ph.grow, 2.0) if ph.decay <= 0 else 1.0; w = 1 + 0.025 * math.sin(t * 11)
    RX, RY = rx * s * g * w, ry * s * g / w
    ring = [(x0 + RX * math.cos(2 * math.pi * k / 56), y0 + RY * math.sin(2 * math.pi * k / 56)) for k in range(58)]
    ink.add("deep", ring[:-2])
    ink.add("main", shapes.ribbon(ring, [4.2 * s] * len(ring)))
    arc = [(x0 + RX * 0.78 * math.cos(math.radians(200 + 70 * k / 12)), y0 + RY * 0.78 * math.sin(math.radians(200 + 70 * k / 12))) for k in range(13)]
    ink.add("hot", shapes.ribbon(arc, [5 * s * math.sin(math.pi * (0.05 + 0.9 * k / 12)) ** 0.7 + 0.8 for k in range(13)]))
    ink.add("hot", [(x0 + RX * 0.5, y0 - RY * 0.55 + 3 * s), (x0 + RX * 0.5 + 3 * s, y0 - RY * 0.55 + 9 * s), (x0 + RX * 0.5, y0 - RY * 0.55 + 15 * s), (x0 + RX * 0.5 - 3 * s, y0 - RY * 0.55 + 9 * s)])
    finish(c, ph, ink, linger=linger, grain=6, holes=0.25, stretch=1.0, opacity={"deep": 0.22})
