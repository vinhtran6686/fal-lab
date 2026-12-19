"""fxkit / layers / blast: kinds redrawn from the user's reference sheets of hand-drawn game VFX (2026-12-17 round: rail gun, laser, muzzle,
projectile, explosion, footstep and fall dust). What the sheets share, and what these kinds copy:
  - a WHITE CORE inside a thin coloured edge, the colour mostly in the glow (rail gun, laser, muzzle);
  - jagged ELECTRIC OUTLINES that hug a beam and loop out at the muzzle, redrawn every two frames;
  - impacts = a white blob with swirl arcs, a few VERY LONG THIN spikes (some with a dot at the end) and GREY ROCK CHUNKS thrown out;
  - a JAGGED FLAME STAR with an irregular white hole for a muzzle flash, a few dashes ahead of it;
  - a grey SMOKE RIBBON strung along the whole lob (ragged top, swelling behind the shell);
  - an explosion = a white-yellow core with swirl lines in it over a DARK BROWN SMOKE MASS, fire blobs thrown out with comet tails;
  - cel DUST: a darker grey back silhouette with light cream lobes in front, curl hooks cut in, small ball puffs, flat on the floor.
Kinds: `railbeam`, `sparkhit`, `muzzleflash`, `smoketrail`, `fireball`, `celdust`, `plasma`."""
import math
from .. import kind, sizes, angles, smooth, clamp, out_cubic, out_expo, out_back, Ink, THIN, erode, drop_specks, shapes
from ..ramp import mix
from ._fx import finish
from .flames import decay_share, on_twos


def _jag(rng, p, ang, L, amp, n=8):
    """A jagged polyline (an electric arc) from p along ang for L px: n kinks, each pushed sideways by up to amp."""
    ca, sa = math.cos(ang), math.sin(ang); nx, ny = -sa, ca
    pts = []
    for k in range(n + 1):
        u = k / n; off = 0.0 if k in (0,) else rng.uniform(-1, 1) * amp * math.sin(math.pi * min(1.0, u * 0.9 + 0.1))
        pts.append((p[0] + ca * L * u + nx * off, p[1] + sa * L * u + ny * off))
    return pts


def _taper(n, w, head=0.15, tail=1.0):
    """Widths for a ribbon of n + 1 points: thin at both ends (a stroke drawn with a pen)."""
    return [w * (0.25 + 0.75 * math.sin(math.pi * min(1.0, max(0.0, k / n * 0.9 + 0.05))) ** 0.8) for k in range(n + 1)]


def _rock(p, r, rng):
    """A grey rock chunk: 5-7 corners, all sharp."""
    m = rng.choice([5, 6, 7]); rot = rng.uniform(0, 6.28)
    return shapes.lobed(p, [r * rng.uniform(0.6, 1.15) for _ in range(m)], rot=rot, sharp=tuple(range(m)), k=2)


@kind("railbeam")
def railbeam(c, ph, width=12.0, edge=1.5, strands=3, amp=14.0, loop=30.0, orb=16.0, tip=0.08, flick=15.0, linger=2.4):
    """A rail-gun shot a -> b: a thick white core with a thin coloured edge that ends in a spear point at b, jagged electric outlines that hug it
    (redrawn every two frames) and loop out wide just in front of the muzzle, a bright orb at a. The source end is eaten first.
    role primary. Designed for Life(0, 0.066, 0.2, 0.3).
    width: of the white core, px; edge: coloured edge = width * edge; strands: electric outlines; amp: how far they wander from the core, px;
    loop: extra swing of the outlines just in front of the muzzle, px (0 = none); orb: radius of the muzzle orb, px (0 = none); tip: share of the
    length the point takes; flick: redraws of the outlines per second."""
    s = c.s; sp = c.sp; t = ph.sec
    f1 = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    f0 = 0.0 if ph.decay <= 0 else 0.92 * ph.decay ** 0.8
    thin = 1 - 0.7 * ph.decay
    if f1 - f0 < 0.02: return
    ink = Ink(c, smooth=THIN); N = 56
    us = [f0 + (f1 - f0) * k / N for k in range(N + 1)]
    pts = [sp.path(u)[0] for u in us]
    def env(u):
        a_ = 0.45 + 0.55 * clamp(u / 0.2) ** 0.6                           # thinner at the muzzle
        b_ = clamp((f1 - u) / tip) ** 0.75                                 # a spear point at the head
        return a_ * b_
    ink.add("main", shapes.ribbon(pts, [width * edge * s * thin * env(u) + 0.8 * s for u in us]))
    ink.add("hot", shapes.ribbon(pts, [width * s * thin * env(u) * 0.75 for u in us]))
    fb = int(t * flick)
    if ph.decay < 0.75:
        for i in range(strands):
            q = c.rng("strand", i, fb); side = 1 if i % 2 == 0 else -1
            u0 = max(f0, q.uniform(0.0, 0.12) if i < 2 else q.uniform(0.15, 0.5)); u1 = min(f1, q.uniform(f1 - 0.12, f1 - 0.02))
            if u1 - u0 < 0.08: continue
            M = 30; sp_pts = []
            for k in range(M + 1):
                u = u0 + (u1 - u0) * k / M; (x, y), a = sp.path(u)
                nx, ny = -math.sin(a), math.cos(a)
                e = math.sin(math.pi * k / M) ** 0.5
                off = side * (width * 0.6 * s + amp * s * q.uniform(0.2, 1.0) * e) + side * loop * s * math.exp(-((u - 0.07) / 0.07) ** 2) * (1 - ph.decay)
                if k % 4 == 2: off += q.uniform(-1, 1) * amp * 0.5 * s * e
                sp_pts.append((x + nx * off, y + ny * off))
            ink.add("main", shapes.ribbon(sp_pts, [2.6 * s * thin * (0.35 + 0.65 * math.sin(math.pi * k / M)) for k in range(M + 1)]))
            for j in range(1):                                            # a short spark that jumps off the outline
                k = q.randrange(4, M - 4); (x, y) = sp_pts[k]; a = sp.path(u0 + (u1 - u0) * k / M)[1] + side * q.uniform(0.6, 1.4)
                ink.add("main", shapes.ribbon(_jag(q, (x, y), a, q.uniform(10, 24) * s, 4 * s, 3), [1.8 * s, 1.6 * s, 1.2 * s, 0.6 * s]))
    if orb and f0 < 0.04:
        R = orb * s * (out_back(clamp(ph.grow * 2), 2.5) if ph.decay <= 0 else 1 - ph.decay)
        if R > 1.5:
            q = c.rng("orb", fb)
            ink.add("main", shapes.lobed(sp.a, [R * q.uniform(0.85, 1.15) for _ in range(8)]))
            ink.add("hot", shapes.lobed(sp.a, [R * 0.62] * 8))
            for j in range(3):
                a = sp.ang(q.uniform(100, 260)); L = R * q.uniform(1.4, 2.4)
                ink.add("main", shapes.tongue(sp.a, a, L, R * 0.35, belly=0.15, sharp=1.2, foot=0.8, n=10))
    finish(c, ph, ink, linger=linger, glow=1.0, grain=6, holes=0.2, stretch=3.0)


@kind("sparkhit")
def sparkhit(c, ph, r=30.0, spikes=6, length=120.0, chunks=7, arcs=3, swirl=2, throw=170.0, linger=2.6):
    """The hit of a rail gun / laser: a white blob with swirl arcs round it, a few very long thin spikes (some with a dot at the end), short
    electric arcs that flicker, and grey rock chunks thrown out over the floor. role core. Designed for Life(0, 0.066, 0.066, 0.35).
    r: radius of the blob, px; spikes: long spikes; length: of the longest, px; chunks: rock chunks (0 = none); arcs: electric arcs;
    swirl: arcs circling the blob; throw: how far the chunks fly, px."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); t = ph.sec
    g = out_back(ph.grow, 2.2) if ph.decay <= 0 else 1.0
    if chunks:
        rk = Ink(c, smooth=dict(fillet=0.6, burr=0.3, sigma=0.4))
        for i in range(chunks):
            q = c.rng("chunk", i); a = q.uniform(-math.pi, math.pi); v = throw * s * q.uniform(0.45, 1.0)
            d = v * (1 - math.exp(-4.5 * t)) / 1.0 * 0.9
            hop = q.uniform(14, 36) * s * math.sin(math.pi * clamp(t / 0.35))
            p = (x0 + math.cos(a) * d, y0 + math.sin(a) * d * 0.5 - hop)
            R = q.uniform(4, 10) * s * (1 - 0.3 * ph.decay)
            body = _rock(p, R, q); rk.add("base", body)
            rk.add("shade", _rock((p[0] + R * 0.25, p[1] + R * 0.3), R * 0.6, q))
        if ph.decay > 0:
            keep = decay_share(on_twos(ph, c), 1.4); seed = rng.randrange(1 << 16)
            b = drop_specks(erode(rk.mask("base"), keep, seed, rk.ss, holes=0.2, grain=6 * s), rk.ss, 4 * s * s); rk.set("base", b)
            rk.set("shade", rk.mask("shade") & b)
        cols = c.pal.smoke("dark")
        rk.paint([("base", mix(cols["base"], (150, 150, 150), 0.4)), ("shade", cols["shadow"])], glow=0)
    ink = Ink(c, smooth=THIN)
    R = r * s * g * (1 - 0.4 * ph.decay)
    radii = [R * rng.uniform(0.78, 1.18) for _ in range(9)]
    ink.add("main", shapes.lobed((x0, y0), radii))
    ink.add("hot", shapes.lobed((x0, y0), [q * 0.6 for q in radii], rot=0.4))
    for k in range(swirl):
        a0 = rng.uniform(0, 6.28) + t * (9 if k % 2 else -8); span = rng.uniform(1.8, 2.8); rr = R * (1.1 + 0.3 * k)
        pts = [(x0 + rr * math.cos(a0 + span * j / 18), y0 + rr * 0.85 * math.sin(a0 + span * j / 18)) for j in range(19)]
        ink.add("main", shapes.ribbon(pts, _taper(18, 3.4 * s)))
    szs = sizes(rng, spikes, heroes=2, mid=0.6, small=0.35); angs = angles(rng, spikes, -180, 180, gaps=2)
    gs = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    for i, (sz, ad) in enumerate(zip(szs, angs)):
        a = math.radians(ad); L = length * s * sz * gs * (1 + 0.15 * ph.decay); W = (4 + 5 * sz) * s * (1 - 0.5 * ph.decay)
        base = (x0 + math.cos(a) * R * 0.4, y0 + math.sin(a) * R * 0.4)
        ink.add("main", shapes.tongue(base, a, L, W, belly=0.1, sharp=1.05, foot=0.9, n=16))
        ink.add("hot", shapes.tongue(base, a, L * 0.6, W * 0.45, belly=0.1, sharp=1.1, foot=0.9, n=12))
        if i % 2 == 0 and sz > 0.4:
            tp = (base[0] + math.cos(a) * L * 1.06, base[1] + math.sin(a) * L * 1.06)
            ink.add("main", shapes.lobed(tp, [W * 0.55] * 7))
    fb = int(t * 15)
    if ph.decay < 0.6:
        for i in range(arcs):
            q = c.rng("arc", i, fb); a = q.uniform(0, 6.28); L = q.uniform(0.35, 0.7) * length * s
            pts = _jag(q, (x0, y0), a, L, L * 0.16, 7)
            ink.add("main", shapes.ribbon(pts, [2.4 * s * (1 - 0.8 * k / 7) + 0.5 * s for k in range(8)]))
    finish(c, ph, ink, linger=linger, glow=1.0, grain=6, holes=0.3, stretch=1.5)


@kind("muzzleflash")
def muzzleflash(c, ph, length=90.0, width=54.0, points=7, dashes=2, linger=2.0):
    """A muzzle flash pointing a -> b: a jagged flame star (sharp points of different lengths, one long point forward) with an irregular white
    hole near its root, a darker rim, and a couple of dashes flying ahead. role flash. Designed for Life(0, 0.033, 0.033, 0.13).
    length: forward length, px; width: across, px; points: points round the star; dashes: dashes ahead (0 = none)."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design")
    g = out_expo(ph.grow) if ph.decay <= 0 else 1.0 + 0.15 * ph.decay
    ax = c.sp.ang(0); ca, sa = math.cos(ax), math.sin(ax)
    def star(scale, back, jag, q):
        M = points * 2; pts = []; sharp = []
        for k in range(M):
            th = -math.pi + 2 * math.pi * (k + 0.5) / M
            tipk = k % 2 == 0
            f = (q.uniform(0.85, 1.25) if tipk else q.uniform(0.5, 0.68)) * (1 if tipk else 1)
            if tipk and abs(th) < 0.5: f *= 1.5                                # the long point forward
            if abs(th) > 2.4: f *= 0.55                                       # short at the root
            rx = length * 0.5 * scale * s * g; ry = width * 0.5 * scale * s * g
            lx = length * 0.38 * s * g - back * s + rx * f * math.cos(th); ly = ry * f * math.sin(th) * (1 + jag * q.uniform(-0.2, 0.2))
            pts.append((x0 + ca * lx - sa * ly, y0 + sa * lx + ca * ly))
            if tipk: sharp.append(k)
        return shapes.spline(pts, True, 6, sharp=tuple(sharp))
    ink = Ink(c, smooth=dict(fillet=1.2, burr=0.5, sigma=0.5))
    ink.add("deep", star(1.0, 0, 1, c.rng("star", 0)))
    ink.add("main", star(0.78, 4, 1, c.rng("star", 1)))
    ink.add("hot", star(0.42, 12, 1, c.rng("star", 2)))
    for j in range(dashes):
        q = c.rng("dash", j); u0 = length * (1.05 + 0.25 * j + q.uniform(0, 0.1)) * s * g; L = length * q.uniform(0.18, 0.32) * s
        off = q.uniform(-0.15, 0.15) * width * s
        p0 = (x0 + ca * u0 - sa * off, y0 + sa * u0 + ca * off); p1 = (p0[0] + ca * L, p0[1] + sa * L)
        ink.add("main", shapes.ribbon([p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), p1], [1.0 * s, 4.0 * s, 0.8 * s]))
    finish(c, ph, ink, linger=linger, glow=1.0, grain=6, holes=0.2, stretch=1.2)


@kind("smoketrail")
def smoketrail(c, ph, bend=0.45, width=26.0, rough=0.35, rise=18.0, tone="light", linger=2.2):
    """A grey smoke ribbon strung along the whole flight a -> b behind a lobbed shot: born thin at the shell, swelling behind it, ragged on top
    (wisps leaning back), a darker band underneath; it drifts up and tears into pieces. role smoke. Designed for the flight's Life with a long
    release (e.g. Life(-0.35, 0.35, 0.15, 0.6)). bend: bow of the flight (the same as the shell's); width: of the swollen ribbon, px;
    rough: how ragged the top is (0..1); rise: drift up, px; tone: "light" | "dark"."""
    s = c.s; sp = c.sp; rng = c.rng("design")
    f = ph.grow if ph.decay <= 0 else 1.0
    if f < 0.02: return
    N = max(10, int(34 * f)); ph0 = rng.random(); ink = Ink(c, smooth=True)
    for k in range(N + 1):                                                  # a chain of round cel puffs: puffy top, flat dark underside
        u = f * k / N; (x, y), a = sp.path(u, bend)
        fresh = clamp((f - u) / 0.3)
        w = width * s * (0.12 + 0.88 * fresh ** 0.7) * (1 + 0.35 * ph.decay) * (0.6 + 0.4 * math.sin(math.pi * min(1.0, u / max(f, 1e-3) * 0.9 + 0.1)) ** 0.3)
        w *= 1 + 0.25 * math.sin(2 * math.pi * (u * 5.0 + ph0)) + 0.12 * math.sin(2 * math.pi * (u * 11.0 + ph0 * 2))
        q = c.rng("edge", k)
        r = w * (0.55 + rough * q.uniform(0.0, 0.5))
        lift = rise * s * (0.4 * fresh + ph.decay) + r * 0.25
        cx, cy = x, y - lift
        ink.add("base", shapes.lobed((cx, cy), [r * q.uniform(0.85, 1.1) for _ in range(9)], rot=q.uniform(0, 6)))
        ink.add("under", shapes.lobed((cx + r * 0.1, cy + r * 0.45), [r * 0.7] * 9))
    ink.set("under", ink.mask("under") & ink.mask("base"))
    if ph.decay > 0:
        keep = decay_share(on_twos(ph, c), linger); seed = rng.randrange(1 << 16)
        b = drop_specks(erode(ink.mask("base"), keep, seed, ink.ss, holes=0.6, grain=width * 0.5 * s, stretch=0.8, shift=(0, -rise * s * ph.decay)), ink.ss, 8 * s * s)
        ink.set("base", b); ink.set("under", ink.mask("under") & b)
    cols = c.pal.smoke(tone)
    ink.paint([("base", cols["base"]), ("under", cols["shadow"])], glow=0, opacity={"base": 0.93, "under": 0.93})


@kind("fireball")
def fireball(c, ph, r=64.0, blobs=6, rays=4, smoke=1.0, throw=200.0, linger=2.4):
    """An explosion: a dark brown smoke mass that swells and rises behind, a white-yellow core with swirl lines inside it, a few sharp rays,
    and fire blobs thrown out with comet tails and dark smoke dots behind them. role primary. Designed for Life(0, 0.08, 0.06, 0.45).
    r: radius of the fire core, px; blobs: thrown fire blobs; rays: sharp rays; smoke: size of the smoke mass (0 = none); throw: px the blobs fly."""
    s = c.s; x0, y0 = c.o; rng = c.rng("design"); t = ph.sec
    g = out_back(ph.grow, 1.6) if ph.decay <= 0 else 1.0
    sm = Ink(c, smooth=True)
    if smoke and not ph.first:
        R = r * s * smoke * (0.45 + 0.9 * out_cubic(min(1.0, ph.age * 2.2)))
        cy = y0 - r * s * 0.35 * ph.age
        sm.add("base", shapes.lobed((x0, cy), [R * rng.uniform(0.72, 1.25) for _ in range(11)], rot=rng.uniform(0, 6)))
        for j in range(4):
            q = c.rng("lump", j); a = q.uniform(-2.8, -0.3); d = R * q.uniform(0.75, 1.05)
            sm.add("base", shapes.lobed((x0 + math.cos(a) * d, cy + math.sin(a) * d), [R * q.uniform(0.25, 0.4)] * 9))
            sm.add("lit", shapes.lobed((x0 + math.cos(a) * d - R * 0.08, cy + math.sin(a) * d - R * 0.1), [R * q.uniform(0.16, 0.24)] * 9))
    for i in range(blobs):                                                  # dark dots left behind the thrown blobs
        q = c.rng("blob", i); a = q.uniform(-math.pi, 0.25) if i % 3 else q.uniform(-math.pi, math.pi); v = throw * s * q.uniform(0.5, 1.0)
        for j in range(3):
            tj = max(0.0, t - 0.04 * (j + 1))
            d = v * (1 - math.exp(-5 * tj)) * 0.9
            p = (x0 + math.cos(a) * d, y0 + math.sin(a) * d * 0.7 + 120 * s * tj * tj)
            if tj > 0.02: sm.add("base", shapes.lobed(p, [r * s * 0.07 * (1 + 0.4 * j) * (1 - ph.decay)] * 7))
    if ph.decay > 0 and "base" in sm.t:
        keep = decay_share(on_twos(ph, c), linger * 0.6); seed = rng.randrange(1 << 16)
        b = drop_specks(erode(sm.mask("base"), keep, seed, sm.ss, holes=0.55, grain=r * 0.3 * s, shift=(0, -r * 0.4 * s * ph.decay)), sm.ss, 8 * s * s)
        sm.set("base", b); sm.set("lit", sm.mask("lit") & b)
    cols = c.pal.smoke("dark")
    brown = mix(cols["back"], (92, 62, 40), 0.55); light = mix(cols["base"], (130, 92, 60), 0.5)
    if sm.t: sm.paint([("base", brown), ("lit", light)], glow=0, opacity={"base": 0.96, "lit": 0.96})
    ink = Ink(c)
    Rf = r * s * g * (1 - 0.3 * ph.decay)
    ink.add("deep", shapes.lobed((x0, y0), [Rf * rng.uniform(0.82, 1.2) for _ in range(10)]))
    ink.add("main", shapes.lobed((x0, y0), [Rf * rng.uniform(0.62, 0.82) for _ in range(10)], rot=0.3))
    ink.add("hot", shapes.lobed((x0, y0), [Rf * 0.3] * 8))
    for k in range(3):                                                        # swirl lines inside the core
        a0 = rng.uniform(0, 6.28) + t * 4 * (1 if k % 2 else -1); rr = Rf * (0.42 + 0.14 * k); span = rng.uniform(2.0, 3.4)
        pts = [(x0 + rr * math.cos(a0 + span * j / 18), y0 + rr * math.sin(a0 + span * j / 18)) for j in range(19)]
        ink.add("hot", shapes.ribbon(pts, _taper(18, Rf * 0.09)))
    angs = angles(rng, rays, -170, -10, gaps=1) if rays else []
    for j, ad in enumerate(angs):
        a = math.radians(ad); L = Rf * rng.uniform(1.3, 1.9)
        ink.add("main", shapes.tongue((x0, y0), a, L, Rf * 0.22, belly=0.2, sharp=1.2, foot=0.9, n=14))
        ink.add("hot", shapes.tongue((x0, y0), a, L * 0.6, Rf * 0.1, belly=0.2, sharp=1.2, foot=0.9, n=10))
    for i in range(blobs):
        q = c.rng("blob", i); a = q.uniform(-math.pi, 0.25) if i % 3 else q.uniform(-math.pi, math.pi); v = throw * s * q.uniform(0.5, 1.0)
        d = v * (1 - math.exp(-5 * t)) * 0.9
        p = (x0 + math.cos(a) * d, y0 + math.sin(a) * d * 0.7 + 120 * s * t * t)
        rb = r * s * q.uniform(0.1, 0.16) * (1 - 0.5 * ph.decay)
        if d < Rf * 0.6 or rb < 1.5: continue
        back = math.atan2(y0 - p[1], x0 - p[0])
        ink.add("main", shapes.tongue(p, back, rb * 4.5, rb * 1.7, belly=0.12, sharp=1.3, foot=0.9, n=12))
        ink.add("hot", shapes.lobed(p, [rb * 0.8] * 7))
    finish(c, ph, ink, linger=linger, glow=1.0, grain=8, holes=0.35, stretch=1.2)


@kind("celdust")
def celdust(c, ph, reach=150.0, height=60.0, groups=2, depth=0.0, puffs=4, curls=True, tone="light", linger=2.6):
    """Cel-shaded dust (footsteps, a landing, a fall): each clump is a darker grey back silhouette with light cream lobes in front of it, curl
    hooks drawn in the lobes, a pointed wisp along the floor; small ball puffs pop off the top and rise. Flat bottom on the anchor's line.
    role smoke. Designed for Life(0.033, 0.1, 0.08, 0.5).
    reach: px from the anchor to the outermost clump; height: of the biggest clump, px; groups: clumps (1 = one footstep puff);
    depth: 0 = all on one line (side view), > 0 = clumps spread in depth too, on a ring round the anchor (a landing seen from above);
    puffs: small ball puffs; curls: draw curl hooks; tone: "light" | "dark"."""
    s = c.s; x0, fy = c.o; rng = c.rng("design")
    gx = 0.3 + 0.7 * out_expo(ph.grow); gy = (0.45 + 0.55 * out_cubic(ph.grow)) * (1 + 0.12 * ph.age)
    ink = Ink(c, smooth=True)
    hs = sorted(sizes(rng, groups, heroes=1, mid=0.72, small=0.5), reverse=True) if groups > 1 else [1.0]
    places = []
    for gi in range(groups):
        q = c.rng("clump", gi)
        if groups == 1: px, pd = 0.0, 0.0
        elif depth: a = 2 * math.pi * (gi + q.uniform(-0.25, 0.25)) / groups; px, pd = math.cos(a), math.sin(a)
        else: px, pd = (-1 + 2 * gi / (groups - 1)) * q.uniform(0.85, 1.05), 0.0
        places.append((pd, px, hs[gi], q))
    places.sort(key=lambda p: p[0])                                         # far clumps first
    for pd, px, h, q in places:
        cx = x0 + px * reach * 0.62 * s * gx; base = fy + pd * depth * reach * 0.35 * s * gx
        H = height * s * h * gy; Wd = H * q.uniform(1.4, 1.9) * (0.6 + 0.4 * gx)
        def clip(poly): return [(x, min(y, base)) for x, y in poly]
        lob = []
        for j in range(5):                                                  # the back silhouette: lobes rising to a hump
            u = -1 + 2 * j / 4; rr = H * (0.42 + 0.3 * (1 - abs(u)) ** 1.2) * q.uniform(0.85, 1.15)
            lob.append((cx + u * Wd * 0.55, base - rr * 0.7, rr))
        for (lx, ly, rr) in lob: ink.add("back", clip(shapes.lobed((lx, ly), [rr] * 12)))
        for sd in (-1, 1):
            ink.add("back", shapes.tongue((cx + sd * Wd * 0.45, base - 2 * s), 0.0 if sd > 0 else math.pi, Wd * 0.55, H * 0.22, lean=-0.1 * sd, belly=0.2, sharp=1.5, foot=0.9))
        for j in range(3):                                                  # cream lobes in front, lower and to the side
            u = (j - 1) * 0.55 + q.uniform(-0.12, 0.12); rr = H * (0.36 if j != 1 else 0.44) * q.uniform(0.85, 1.1)
            fx_, fy_ = cx + u * Wd * 0.6 - Wd * 0.05, base - rr * 0.62
            ink.add("front", clip(shapes.lobed((fx_, fy_), [rr * q.uniform(0.9, 1.1) for _ in range(10)])))
            if curls and rr > 8 * s:                                        # a curl hook inside the lobe
                a0 = q.uniform(-0.7, -0.2); pts = []
                for k in range(15):
                    v = k / 14; ang = a0 - 2.9 * v; rad = rr * (0.7 - 0.42 * v ** 1.4)
                    pts.append((fx_ + math.cos(ang) * rad, fy_ + math.sin(ang) * rad * 0.9))
                ink.add("curl", shapes.ribbon(pts, [rr * 0.12 * (1 - 0.7 * k / 14) * math.sin(math.pi * min(1.0, 0.15 + k / 14)) ** 0.4 for k in range(15)]))
    for i in range(puffs):                                                  # small ball puffs that pop off and rise
        q = c.rng("puff", i); px = q.uniform(-1, 1) * reach * 0.75 * s * gx
        rr = height * s * q.uniform(0.09, 0.17) * (0.5 + 0.5 * gx) * (1 - 0.4 * ph.age)
        p = (x0 + px, fy - height * s * q.uniform(0.75, 1.15) * gy - height * 0.4 * s * ph.age)
        ink.add("back", shapes.lobed((p[0] + rr * 0.2, p[1] + rr * 0.25), [rr] * 9)); ink.add("front", shapes.lobed(p, [rr * 0.82] * 9))
    d = on_twos(ph, c)
    if d > 0:
        keep = decay_share(d, linger); seed = rng.randrange(1 << 16)
        hole = shapes.lobed((x0, fy - height * 0.2 * s), [reach * 0.4 * s * d * rng.uniform(0.75, 1.2) for _ in range(9)], sy=0.7)
        for tn in ("back", "front", "curl"): ink.cut(tn, hole)
        sh = (0.0, -height * 0.35 * s * d)
        b = drop_specks(erode(ink.mask("back"), keep, seed, ink.ss, holes=0.55, grain=height * 0.2 * s, stretch=0.8, shift=sh), ink.ss, 8 * s * s)
        f = drop_specks(erode(ink.mask("front"), keep ** 1.2, seed + 1, ink.ss, holes=0.55, grain=height * 0.18 * s, stretch=0.8, shift=sh), ink.ss, 6 * s * s)
        ink.set("back", b); ink.set("front", f); ink.set("curl", ink.mask("curl") & f)
    cols = c.pal.smoke(tone)
    back = mix(cols["base"], cols["shadow"], 0.35)
    ink.paint([("back", back), ("front", cols["high"]), ("curl", cols["curl"] if tone == "light" else cols["base"])], glow=0,
              opacity={"back": 0.95, "front": 0.97, "curl": 0.97})


@kind("plasma")
def plasma(c, ph, bend=0.0, r=14.0, tail=150.0, spray=9, flick=15.0):
    """A laser / plasma bolt flying a -> b: a white egg-shaped head with a coloured rim, a ragged trail behind it that breaks into a spray of
    droplets and dashes (redrawn every two frames). It reaches b at the hit and is gone a few frames later. role primary.
    Designed for Life(-0.25, 0.25, 0.0, 0.08). r: head radius, px; tail: trail length, px; spray: droplets in the trail."""
    s = c.s; sp = c.sp
    if ph.decay > 0.5: return
    f = ph.grow if ph.decay <= 0 else 1.0
    p, a = sp.path(f, bend); ca, sa = math.cos(a), math.sin(a); nx, ny = -sa, ca
    ink = Ink(c, smooth=THIN); fb = int(ph.sec * flick); q = c.rng("pl", fb)
    R = r * s * (1 - ph.decay)
    L = min(tail * s, sp.len * f)
    def pt(u, v): return (p[0] - ca * u + nx * v, p[1] - sa * u + ny * v)
    body = [pt(-R * 1.1, 0), pt(-R * 0.6, R * 0.85), pt(R * 0.4, R)]
    for k in range(1, 7):
        u = R + L * 0.5 * k / 6; body.append(pt(u, R * (1 - k / 7) * q.uniform(0.6, 1.3)))
    body.append(pt(R + L * 0.55, 0))
    for k in range(6, 0, -1):
        u = R + L * 0.5 * k / 6; body.append(pt(u, -R * (1 - k / 7) * q.uniform(0.6, 1.3)))
    body += [pt(R * 0.4, -R), pt(-R * 0.6, -R * 0.85)]
    ink.add("main", shapes.spline(body, True, 5))
    ink.add("hot", shapes.lobed(pt(R * 0.15, 0), [R * 0.72, R * 0.6, R * 0.55, R * 0.6, R * 0.72, R * 0.8, R * 0.9, R * 0.8], rot=a))
    for j in range(spray):
        u = R + L * q.uniform(0.35, 1.0); v = q.uniform(-1, 1) * R * 0.8 * (u / (R + L))
        rr = R * q.uniform(0.12, 0.3) * (1 - 0.6 * (u - R) / max(L, 1))
        if q.random() < 0.4: ink.add("main", shapes.ribbon([pt(u, v), pt(u + R * 1.2, v)], [rr * 1.4, rr * 0.6]))
        else: ink.add("main", shapes.lobed(pt(u, v), [rr] * 6))
    finish(c, ph, ink, linger=2.0, glow=1.0, grain=5, holes=0.2, fade_glow=False)
