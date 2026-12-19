"""fxkit / layers / _fx: the shared finish of the procedural kinds (erode the tones by the decay curve, paint them in the ramp)."""
from .. import erode, drop_specks, smooth, clamp
from .flames import decay_share, on_twos


def finish(c, ph, ink, linger=3.0, glow=1.0, grain=8.0, holes=0.3, stretch=1.5, opacity=None, deep_tone="deep", fade_glow=True):
    """Erode `main` (and `hot` inside it) while the layer decays, then paint deep / main / hot. The first drawing is overexposed."""
    s = c.s
    if ph.decay > 0 and "main" in ink.t:
        keep = decay_share(on_twos(ph, c), linger); seed = c.rng("fin").randrange(1 << 16)
        body = drop_specks(erode(ink.mask("main"), keep, seed, ink.ss, holes=holes, grain=grain * s, stretch=stretch), ink.ss, 5 * s * s)
        ink.set("main", body)
        if "hot" in ink.t: ink.set("hot", erode(ink.mask("hot"), keep ** 1.5, seed + 1, ink.ss, holes=holes, grain=grain * s) & body)
        if "deep" in ink.t: ink.set("deep", erode(ink.mask("deep"), keep ** 1.2, seed + 2, ink.ss, holes=holes, grain=grain * s))
    g = glow * ((1 - smooth(0.45, 0.85, ph.age)) if fade_glow else 1.0)
    order = []
    if "deep" in ink.t: order.append(("deep", c.pal.tone("deep")))
    if "main" in ink.t: order.append(("main", c.pal.tone("hot") if ph.first else c.pal.tone("main")))
    if "hot" in ink.t: order.append(("hot", c.pal.tone("white") if ph.first else c.pal.tone("hot")))
    if order: ink.paint(order, glow=g, opacity=opacity)
