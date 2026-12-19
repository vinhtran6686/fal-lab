"""fxkit / layers / beam: continuous energy along a -> b built from braided strands (a sum of travelling sines), not a drawn shape.
`braid`: 2-4 strands twist around the axis, a bright straight core runs through them; the head races out, the body breathes, then
the strands un-twist (amplitude to 0) and thin away from the source. `helix`: two strands wound around a spear thrust."""
import math
from .. import kind, smooth, clamp, out_cubic, Ink, THIN, shapes
from ._fx import finish


def _strand(sp, u0, u1, amp, freq, phase, speed, t, width, N=40, taper=0.0, env_pow=0.6):
    pts, ws = [], []
    for k in range(N + 1):
        u = u0 + (u1 - u0) * k / N
        env = math.sin(math.pi * min(1.0, u * 0.999 + 0.0005)) ** env_pow if env_pow else 1.0
        off = amp * env * math.sin(2 * math.pi * freq * u + phase - speed * t) * (1 - taper * u)
        (x, y), a = sp.path(u)
        pts.append((x - math.sin(a) * off, y + math.cos(a) * off))
        ws.append(width * (0.25 + 0.75 * math.sin(math.pi * min(1.0, (k / N) * 0.9 + 0.1))))
    return shapes.ribbon(pts, ws)


@kind("braid")
def braid(c, ph, strands=3, width=11.0, amp=22.0, freq=3.0, speed=9.0, core=0.35, head=1.0, linger=2.6):
    """A twisting beam from a to b. role primary. Designed for Life(0, 0.1, 0.3, 0.4).
    strands: braided strands; width: of each, px; amp: how far they swing from the axis, px; freq: twists along the beam;
    speed: twist speed (rad/s); core: width of the white core as a share of the strand width; head: how far it reaches (share of a -> b)."""
    s = c.s; sp = c.sp; rng = c.rng("design"); t = ph.sec
    f1 = out_cubic(ph.grow) * head if ph.decay <= 0 else head
    f0 = ph.decay * 0.9 * head                                                       # while decaying the source end retires first
    if f1 - f0 < 0.02: return
    amp_now = amp * s * (1 - 0.8 * ph.decay) * (0.35 + 0.65 * clamp(ph.grow * 1.5))
    ink = Ink(c, smooth=THIN)
    L = sp.len / s
    for i in range(strands):
        ph0 = 2 * math.pi * i / strands + rng.uniform(-0.3, 0.3)
        ink.add("main", _strand(sp, f0, f1, amp_now, freq * (1 + 0.1 * i), ph0, speed, t, width * s * (1 - 0.1 * i), taper=0.0))
    ink.add("deep", _strand(sp, f0, f1, 0.0, 1, 0, 0, t, width * s * strands * 0.9))        # a wide dark body under the strands
    ink.add("hot", _strand(sp, f0, f1, amp_now * 0.08, freq, 0, speed, t, width * s * core * 2.2, env_pow=0.35))
    finish(c, ph, ink, linger=linger, glow=1.0, grain=10, holes=0.25, stretch=2.5)


@kind("helix")
def helix(c, ph, width=9.0, amp=16.0, turns=3.5, speed=16.0, linger=3.0):
    """Two strands wound around the line a -> b, thick at the tip: a drilling thrust. role primary. Designed for Life(0, 0.066, 0.1, 0.3).
    amp: radius of the winding at the base, px (it closes to 0 at the tip); turns: windings along the length."""
    s = c.s; sp = c.sp; t = ph.sec
    f1 = out_cubic(ph.grow) if ph.decay <= 0 else 1.0
    f0 = ph.decay * 0.85
    if f1 - f0 < 0.02: return
    ink = Ink(c, smooth=THIN)
    for i in range(2):
        ink.add("main", _strand(sp, f0, f1, amp * s, turns, math.pi * i, speed, t, width * s, taper=0.9, env_pow=0.0))
    ink.add("hot", _strand(sp, max(f0, f1 - 0.35), f1, 0.0, 1, 0, 0, t, width * s * 0.7, env_pow=0.0))
    finish(c, ph, ink, linger=linger, grain=8)
