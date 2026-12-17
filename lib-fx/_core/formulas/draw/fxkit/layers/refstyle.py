"""fxkit / layers / refstyle: the reference formula (2026-12-17). A second way to paint, taken from six reference sheets the user
sent (rail gun, laser, sparks / arcs / smoke / fire / explosion, muzzle and projectile, footstep and fall dust and water). It does NOT
use the house ramp (`finish`, deep/main/hot, erosion holes). Read lib-fx/_core/formulas/rules/vfx/reference-formula.md first.

Three ways of painting, one per kind of matter:
  ENERGY  (beam, bolt, spark, impact, fire core): a WHITE body; colour lives only in a thin crisp rim (2-3 px @2x) and in a wide
          soft halo around it (rim and halo may be different hues: blue rim / violet halo). Shapes are thin tapered strokes and small
          blobs with a lot of empty space between them. A fire core adds one inner band (yellow) between the white and the rim.
  SMOKE   (dust, smoke, trails): two or three FLAT tones with no rim and no glow: a mid grey back silhouette, a pale front, and
          curl lines of the shadow tone cut inside the front. Round cumulus lobes on a flat bottom; small loose puffs at the edges.
  ROCK    (debris): angular chunks in two greys, the dark one offset down-right like a cast side.
Decay: shapes shrink, thin and break into pieces on their own clock (no noise holes); energy dies from the back to the front.
Every kind here paints its own halo, so effects made from them set Effect(glow=None).
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from .. import kind, clamp, smooth, out_cubic, out_expo, out_back, in_quad
from ..ramp import mix

WHITE = (255, 255, 255)


def hx(v):
    """'#rrggbb' or an (r, g, b) tuple -> (r, g, b)."""
    if isinstance(v, str): v = v.lstrip("#"); return tuple(int(v[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(int(x) for x in v)


def col(c, v, tone):
    """A colour given to a kind, or, when None, the palette's tone (so a palette swap still recolours the effect)."""
    return hx(v) if v is not None else tuple(c.pal[tone])


# ------------------------------------------------------------------------------------------------------------- drawing masks
class Pen:
    """One bool mask at the canvas's supersampled size, drawn in canvas px. A layer with plane=("ground", k) is squashed onto
    the floor about its anchor, as Ink does."""
    def __init__(self, c):
        self.c, self.cv, self.ss = c, c.cv, c.cv.ss
        self.im = Image.new("L", c.cv.img.size, 0); self.d = ImageDraw.Draw(self.im)

    def _px(self, pts):
        ss, pl = self.ss, getattr(self.c.layer, "plane", None)
        if pl: k, oy = pl[1], self.c.o[1]; return [(x * ss, (oy + (y - oy) * k) * ss) for x, y in pts]
        return [(x * ss, y * ss) for x, y in pts]

    def poly(self, pts, on=True):
        if len(pts) >= 3: self.d.polygon(self._px(pts), fill=255 if on else 0)

    def disc(self, p, r, ry=None, rot=0.0, on=True, n=28):
        if r <= 0.05: return
        ry = r if ry is None else ry; cr, sr = math.cos(rot), math.sin(rot)
        self.poly([(p[0] + cr * r * math.cos(t) - sr * ry * math.sin(t), p[1] + sr * r * math.cos(t) + cr * ry * math.sin(t))
                   for t in (2 * math.pi * i / n for i in range(n))], on)

    def stroke(self, pts, widths, on=True):
        self.poly(taper(pts, widths), on)

    def mask(self):
        return np.asarray(self.im) > 127


def taper(pts, widths):
    """Outline polygon of a stroke along `pts` whose width at each point is `widths` (a number or a list)."""
    n = len(pts)
    if n < 2: return []
    if not hasattr(widths, "__len__"): widths = [widths] * n
    left, right = [], []
    for i in range(n):
        p, q = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy) or 1e-6
        nx, ny = -dy / L, dx / L; w = widths[i] / 2
        left.append((pts[i][0] + nx * w, pts[i][1] + ny * w)); right.append((pts[i][0] - nx * w, pts[i][1] - ny * w))
    return left + right[::-1]


def bell(u, a=0.25):
    """Width profile of a hand-drawn stroke: 0 at both ends, full from about a to 1 - a."""
    return math.sin(math.pi * clamp(u)) ** 0.7 if a else 1.0


def lobed(p, r, n, rng, var=0.22, rot=0.0, k=0.62):
    """A cumulus outline: a circle of radius r made of n round bumps."""
    pts = []
    rs = [r * (1 + rng.uniform(-var, var)) for _ in range(n)]
    for i in range(n * 6):
        t = rot + 2 * math.pi * i / (n * 6); j = int(i // 6); f = (i % 6) / 6
        rr = rs[j] * (k + (1 - k) * math.sin(math.pi * f) ** 0.5)
        pts.append((p[0] + math.cos(t) * rr, p[1] + math.sin(t) * rr))
    return pts


def frame_no(c, ph, twos=2):
    return int(round(ph.sec * c.fps)) // twos


# ---------------------------------------------------------------------------------------------------------------- painting
def _box(m, pad):
    ys, xs = np.nonzero(m)
    if len(ys) == 0: return None
    H, W = m.shape
    return slice(max(0, ys.min() - pad), min(H, ys.max() + pad + 1)), slice(max(0, xs.min() - pad), min(W, xs.max() + pad + 1))


def _put(c, sl, rgb, a):
    """Composite an RGB (h, w, 3) float array with alpha (h, w) onto the layer's canvas at the crop `sl`."""
    img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1)[..., None] * 255]).round().astype(np.uint8), "RGBA")
    c.cv.img.alpha_composite(img, (sl[1].start, sl[0].start))


def _halo(m, ss, sigma, amax, dense=0.0):
    h, w = m.shape; sw, sh = max(1, w // ss), max(1, h // ss)
    small = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((sw, sh), Image.BOX), np.float32) / 255
    if dense > 0: small = ndimage.grey_dilation(small, size=max(1, int(sigma * dense) * 2 + 1))
    g = np.clip(ndimage.gaussian_filter(small, sigma, truncate=3.0) * amax * 2.2, 0, amax)
    return np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), np.float32) / 255


def energy(c, m, rim_rgb, halo_rgb, rim=2.4, halo=11.0, halo_a=0.6, inner=None, core=WHITE, extra=None, alpha=1.0, halo2=None, dense=0.0):
    """ENERGY paint: white body `m`, a crisp `rim` px (@ s = 1) band of rim_rgb outside it, a soft halo of halo_rgb under both.
    inner = (rgb, px): a band of that colour just inside the edge (fire: yellow between white and orange). extra = a bool mask that
    only feeds the halo (a soft sleeve). halo2 = (rgb, sigma, alpha): a second, wider halo."""
    ss, s = c.cv.ss, c.s
    src = m if extra is None else (m | extra)
    pad = int((max(halo, halo2[1] if halo2 else 0) * (3.2 + dense) + rim + 3) * ss * s) + 2
    sl = _box(src, pad)
    if sl is None: return
    mm, ex = m[sl], (extra[sl] if extra is not None else None)
    dout = ndimage.distance_transform_edt(~mm) if mm.any() else np.full(mm.shape, 1e9)
    rimm = (dout > 0) & (dout <= max(1.0, rim * ss * s))
    shape = mm | rimm
    hs = shape | ex if ex is not None else shape
    a = _halo(hs, ss, halo * s, halo_a, dense)
    rgb = np.empty(mm.shape + (3,), np.float32); rgb[:] = halo_rgb
    if halo2:
        a2 = _halo(hs, ss, halo2[1] * s, halo2[2], dense); k = a2 / np.maximum(a + a2 * (1 - a), 1e-6)
        rgb = rgb * (1 - k[..., None] * (1 - a[..., None])) + np.asarray(halo2[0], np.float32) * (k[..., None] * (1 - a[..., None]))
        a = a + a2 * (1 - a)
    rgb[rimm] = rim_rgb; a = np.where(rimm, 1.0, a)
    rgb[mm] = core
    if inner:
        din = ndimage.distance_transform_edt(mm)
        band = mm & (din <= inner[1] * ss * s); rgb[band] = inner[0]
    a = np.where(mm, 1.0, a)
    _put(c, sl, rgb, a * alpha)


def flat(c, order, alpha=1.0):
    """SMOKE / ROCK paint: flat tones, bottom to top, each [(mask, rgb, opacity)], no rim, no glow."""
    ms = [m for m, _, _ in order if m is not None]
    if not ms: return
    u = np.logical_or.reduce(ms); sl = _box(u, 2)
    if sl is None: return
    rgb = np.zeros(u[sl].shape + (3,), np.float32); a = np.zeros(u[sl].shape, np.float32)
    for m, cc, op in order:
        if m is None: continue
        mm = m[sl]
        if not mm.any(): continue
        na = op + a[mm] * (1 - op)
        rgb[mm] = (np.asarray(cc, np.float32) * op + rgb[mm] * (a[mm] * (1 - op))[:, None]) / np.maximum(na, 1e-6)[:, None]
        a[mm] = na
    _put(c, sl, rgb, a * (alpha[sl] if isinstance(alpha, np.ndarray) else alpha))


def soft(c, m, rgb, sigma, amax):
    """A soft glow alone (no body): the muzzle flash's orange haze."""
    pad = int(sigma * 3.3 * c.cv.ss * c.s) + 2; sl = _box(m, pad)
    if sl is None: return
    a = _halo(m[sl], c.cv.ss, sigma * c.s, amax)
    rgb_ = np.empty(a.shape + (3,), np.float32); rgb_[:] = rgb
    _put(c, sl, rgb_, a)


# ---------------------------------------------------------------------------------------------------------------- pieces
def rock(pen_dark, pen_light, p, r, rot, rng):
    """One angular chunk: a dark full polygon and a lighter one shifted up-left inside it."""
    n = rng.randint(5, 7)
    pts = [(p[0] + math.cos(rot + 2 * math.pi * i / n + rng.uniform(-0.3, 0.3)) * r * rng.uniform(0.6, 1.1),
            p[1] + math.sin(rot + 2 * math.pi * i / n + rng.uniform(-0.3, 0.3)) * r * rng.uniform(0.6, 1.1)) for i in range(n)]
    pen_dark.poly(pts)
    cx, cy = p[0] - r * 0.22, p[1] - r * 0.25
    pen_light.poly([(cx + (x - p[0]) * 0.78, cy + (y - p[1]) * 0.78) for x, y in pts])


def jag_line(a, b, n, amp, rng, bow=0.0):
    """A jagged electric polyline from a to b: n straight segments, kinks up to amp px to the side."""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-6; nx, ny = -dy / L, dx / L
    pts = []
    for i in range(n + 1):
        u = i / n; o = (rng.uniform(-amp, amp) if 0 < i < n else 0.0) + bow * math.sin(math.pi * u)
        pts.append((a[0] + dx * u + nx * o, a[1] + dy * u + ny * o))
    return pts


# ================================================================================================================ ENERGY kinds
@kind("rf_beam")
def rf_beam(c, ph, width=9.0, rim=None, halo=None, orb=None, orb_r=15.0, strands=3, amp=14.0, style="wave", sparks=6,
            tip=0.14, loop=0.0, sleeve=1.8, halo_px=9.0):
    """ENERGY. A rail-gun beam a -> b (reference: Rail Gun Blast). A white core, thin at the muzzle, full in the middle, ending
    in a long spear point; white electric strands with the rim colour hug it (style "wave": loose jagged waves; "blade": straight
    angular outline of a long blade; "loop": waves that open into a wide oval just in front of the muzzle, size `loop` px);
    short loose dashes float beside it; a white orb with the orb colour flares at the muzzle; a wide soft sleeve of the halo
    colour wraps the back half. The beam shoots out in the attack, crackles (strands redrawn on twos) in the hold, then thins
    and is eaten from the muzzle end. role primary; Life(0, 0.066, 0.2, 0.3)."""
    sp, s = c.sp, c.s
    rimc, haloc = col(c, rim, "body"), col(c, halo, "light"); orbc = hx(orb) if orb else haloc
    f = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    d = ph.decay; u0 = in_quad(d) * 0.95; thin = (1 - d) ** 1.3
    if f - u0 < 0.02 and orb_r <= 0: return
    L = sp.len
    def P(u, o): return (sp.a[0] + sp.ux * u * L + sp.nx * o * s, sp.a[1] + sp.uy * u * L + sp.ny * o * s)
    body, sleeve_pen = Pen(c), Pen(c)
    N = 48
    us = [u0 + (f - u0) * i / N for i in range(N + 1)]
    if f - u0 > 0.02:
        wid = []
        for u in us:
            w = width * (0.35 + 0.65 * smooth(0.0, 0.25, u)) * thin
            if u > f - tip: w *= ((f - u) / tip) ** 0.85
            wid.append(max(0.0, w * s))
        body.stroke([P(u, 0) for u in us], wid)
        sleeve_pen.stroke([P(u, 0) for u in us], [w * sleeve * (1 - smooth(0.55, 1.0, u)) for w, u in zip(wid, us)])
        rng = c.rng("jit", frame_no(c, ph))
        lines = Pen(c)
        for j in range(strands):
            q = c.rng("strand", j); k = q.uniform(1.0, 2.0); phi = q.uniform(0, 1); A = amp * q.uniform(0.6, 1.0) * (1 if j % 2 else -1)
            pts, ws = [], []
            M = 36
            for i in range(M + 1):
                v = i / M; u = f * v
                e = math.sin(math.pi * v) ** 0.6 * (0.35 + 0.65 * v)
                if style == "blade":
                    o = A * (smooth(0.0, 0.18, v) - smooth(0.62, 0.98, v) * 0.95) + rng.uniform(-1.0, 1.0)
                else:
                    o = A * e * (math.sin(2 * math.pi * (k * u + phi)) * 0.7 + 0.45) + rng.uniform(-0.12, 0.12) * amp * e
                    if loop: o += (loop if j % 2 else -loop) * math.sin(math.pi * clamp((u - 0.02) / 0.3)) ** 1.5 * (1 - smooth(0.25, 0.4, u))
                pts.append(P(u, o)); ws.append((2.0 + 1.0 * (rng.random() < 0.25)) * s * thin)
            cut = set(rng.sample(range(4, M - 4), 1 + int(d * 5)))
            seg = []; segs = []
            for i, p in enumerate(pts):
                if f * i / M < u0: continue
                if i in cut and len(seg) > 2: segs.append(seg); seg = []
                seg.append((p, ws[i]))
            if len(seg) > 2: segs.append(seg)
            for sg in segs: lines.stroke([p for p, _ in sg], [w * bell(x / (len(sg) - 1)) for x, (_, w) in enumerate(sg)])
        for i in range(sparks if f > 0.5 else 0):
            q = c.rng("spark", i, frame_no(c, ph, 3)); u = q.uniform(max(u0, 0.1), f * 0.95)
            o = (amp + q.uniform(4, 14)) * (1 if q.random() < 0.5 else -1); ln = q.uniform(6, 16) * thin
            a_ = q.uniform(-0.35, 0.35); p0 = P(u, o)
            p1 = (p0[0] + (sp.ux * math.cos(a_) - sp.uy * math.sin(a_)) * ln * s, p0[1] + (sp.uy * math.cos(a_) + sp.ux * math.sin(a_)) * ln * s)
            lines.stroke([p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), p1], [0.3 * s, 2.8 * s * thin, 0.3 * s])
        energy(c, body.mask(), mix(haloc, WHITE, 0.45), haloc, rim=1.2, halo=halo_px, halo_a=0.6, extra=sleeve_pen.mask(), halo2=(haloc, halo_px * 2.4, 0.3))
        energy(c, lines.mask(), rimc, rimc, rim=1.5, halo=4, halo_a=0.25)
    if orb_r > 0:
        r = orb_r * (1.35 if ph.first else 1.0) * (1 - d) ** 0.8 * (0.6 + 0.4 * out_back(min(1.0, ph.grow * 2)))
        if r > 0.5:
            o = Pen(c); o.disc(sp.a, r * s)
            energy(c, o.mask(), orbc, orbc, rim=1.6, halo=9, halo_a=0.85, halo2=(orbc, 18, 0.4))
            dots = Pen(c)
            for i in range(2):
                q = c.rng("orbdot", i); a_ = q.uniform(0, 6.28); dd = r * q.uniform(0.15, 0.5) * s
                dots.disc((sp.a[0] + math.cos(a_) * dd, sp.a[1] + math.sin(a_) * dd), r * 0.16 * s)
            flat(c, [(dots.mask() & o.mask(), orbc, 1.0)])


def bolt_pts(P, ua, ub, amp, rng, step, cross=True):
    """A lightning bolt along the axis from u=ua to u=ub (P(u, o) gives a point at offset o px): kinks every `step` of u,
    a random walk to the side that stays within +-amp and may cross the axis; returns the polyline."""
    n = max(3, int((ub - ua) / step)); o = rng.uniform(-amp, amp) * 0.6; pts = []
    for i in range(n + 1):
        u = ua + (ub - ua) * i / n
        o += rng.uniform(-amp, amp) * 0.9
        if not cross: o = abs(o)
        o = max(-amp, min(amp, o)) * (0.4 + 0.6 * abs(math.sin(math.pi * i / n)) ** 0.5)
        pts.append(P(u, o))
    return pts


@kind("rf_ray")
def rf_ray(c, ph, width=13.0, rim=None, halo=None, orb=None, orb_r=14.0, bolts=3, amp=16.0, loop=0.0, tip=0.08, halo_px=8.0,
           bolt_w=2.2, forks=2, step=30.0, core_rim=2.0, bolt_halo=4.0, halo2_k=2.6):
    """ENERGY. The rail / laser ray a -> b, round 2 of the reference formula (the user's reading of the rail gun sheet): the
    laser is ONE very straight ray of light (a white core of even width, a crisp pale rim and a soft halo, both in the halo colour; a short ramp at the muzzle,
    a point at the end), and lightning runs AROUND it only to add power: `bolts` thin jagged white-cored bolts that crawl
    along stretches of the ray in the rim colour, crossing it, within +-amp px, kinks every `step` px, a few short forks,
    redrawn on twos. loop > 0: the bolts
    near the muzzle swing out that many px further. The ray shoots out in the attack and holds; then it thins and is eaten
    from the muzzle end while the bolts thin out. role primary; Life(0, 0.066, 0.2, 0.3)."""
    sp, s = c.sp, c.s
    rimc, haloc = col(c, rim, "body"), col(c, halo, "light"); orbc = hx(orb) if orb else haloc
    f = out_expo(ph.grow) if ph.decay <= 0 else 1.0
    d = ph.decay; u0 = in_quad(d) * 0.97; thin = (1 - d) ** 1.2
    L = sp.len
    def P(u, o): return (sp.a[0] + sp.ux * u * L + sp.nx * o * s, sp.a[1] + sp.uy * u * L + sp.ny * o * s)
    if f - u0 > 0.01:
        core = Pen(c); N = 40; us = [u0 + (f - u0) * i / N for i in range(N + 1)]; wid = []
        for u in us:
            w = width * (0.45 + 0.55 * smooth(0.0, 0.06, u)) * thin
            if u > f - tip: w *= max(0.0, (f - u) / tip) ** 0.7
            wid.append(max(0.0, w * s / 2 * 2))
        core.stroke([P(u, 0) for u in us], wid)
        energy(c, core.mask(), mix(haloc, WHITE, 0.35), haloc, rim=core_rim, halo=halo_px, halo_a=0.8, halo2=(haloc, halo_px * halo2_k, 0.4))
        if f > 0.15 and bolts:
            rng = c.rng("bolt", frame_no(c, ph)); lines = Pen(c); n = max(1, int(round(bolts * (1 - 0.6 * d))))
            for j in range(n):
                span = rng.uniform(0.3, 0.75) * (f - u0); ua = rng.uniform(u0, max(u0, f - span)); ub = min(f * 0.98, ua + span)
                if ub - ua < 0.05: continue
                A = (width * 0.5 + amp * rng.uniform(0.6, 1.0))
                def Pl(u, o, A=A):
                    k = loop * math.sin(math.pi * clamp((u - 0.0) / 0.3)) ** 1.5 * (1 - smooth(0.2, 0.35, u)) if loop else 0.0
                    return P(u, o * (1 + k / max(1.0, A)))
                pts = bolt_pts(Pl, ua, ub, A, rng, step / max(1.0, L / s))
                wb = bolt_w * s * thin
                lines.stroke(pts, [wb * (0.35 + 0.65 * bell(i / (len(pts) - 1))) for i in range(len(pts))])
                for _ in range(forks if rng.random() < 0.7 else 0):
                    i = rng.randrange(1, len(pts) - 1); a_ = rng.uniform(-2.4, 2.4); ln = rng.uniform(6, 16) * s
                    p0 = pts[i]; p1 = (p0[0] + math.cos(a_) * ln * 0.5 + rng.uniform(-3, 3) * s, p0[1] + math.sin(a_) * ln * 0.5 + rng.uniform(-3, 3) * s)
                    p2 = (p0[0] + math.cos(a_) * ln, p0[1] + math.sin(a_) * ln)
                    lines.stroke([p0, p1, p2], [wb * 0.8, wb * 0.6, 0.2 * s])
            energy(c, lines.mask(), rimc, rimc, rim=1.3, halo=bolt_halo, halo_a=0.45)
    if orb_r > 0:
        r = orb_r * (1.35 if ph.first else 1.0) * (1 - d) ** 0.8 * (0.6 + 0.4 * out_back(min(1.0, ph.grow * 2)))
        if r > 0.5:
            o = Pen(c); o.disc(sp.a, r * s)
            energy(c, o.mask(), orbc, orbc, rim=1.6, halo=9, halo_a=0.85, halo2=(orbc, 18, 0.4))


@kind("rf_hit")
def rf_hit(c, ph, r=18.0, spikes=5, length=90.0, dots=True, arcs=2, rocks=10, spread=60.0, style="rail", rim=None, halo=None,
           debris=6, squash=0.55, puffs=5):
    """ENERGY + ROCK. An impact (reference: the left column of Rail Gun Blast and Laser Blasts). A white blob with a strong halo,
    long thin needle spikes (dots on some tips), a few short swirl arcs; style "laser" adds a jagged white shell outline round the
    blob and short straight dashes. Grey two-tone rock chunks are thrown out over the floor (the ellipse squash), hop, land and
    shrink. role core; Life(0, 0.05, 0.08, 0.4)."""
    s = c.s; x0, y0 = c.o; t = ph.sec; d = ph.decay; g = out_expo(ph.grow) if d <= 0 else 1.0
    rimc, haloc = col(c, rim, "body"), col(c, halo, "light")
    # grey dust puffs and rocks first: they are behind the light
    if puffs:
        pp = Pen(c)
        for i in range(puffs):
            q = c.rng("hpuff", i); th = q.uniform(0, 2 * math.pi); dd = (r * 0.8 + spread * 0.5 * q.uniform(0.4, 1.0)) * s * (0.5 + 0.5 * out_cubic(min(1.0, t * 5)))
            rr = r * q.uniform(0.4, 0.75) * s * (1 - smooth(0.35 + q.uniform(0, 0.3), 0.9, ph.age)) * (0.5 + 0.5 * out_cubic(min(1.0, t * 6)))
            if rr > 0.5: pp.poly(lobed((x0 + math.cos(th) * dd, y0 + math.sin(th) * dd * 0.8 - 10 * s * ph.age), rr, 4, q, var=0.2, k=0.75))
        flat(c, [(pp.mask(), (160, 160, 158), 0.85)])
    pen = Pen(c)
    R = r * s * (1.5 if ph.first else 1.0) * (1 - d) ** 1.6 * (0.4 + 0.6 * g)
    if R > 0.5: pen.poly(lobed((x0, y0), R, 6, c.rng("blob"), var=0.25, rot=t * 2, k=0.75))
    for i in range(spikes):
        q = c.rng("spike", i); a = q.uniform(0, 2 * math.pi); Ln = length * s * q.uniform(0.45, 1.0) * out_expo(min(1.0, ph.grow * 1.4 + 0.2))
        b0 = Ln * in_quad(d) * 0.95; b1 = Ln * (1 + 0.1 * d); W = q.uniform(2.6, 4.6) * s * (1 - d) ** 0.6
        if b1 - b0 < 1: continue
        pts = [(x0 + math.cos(a) * (b0 + (b1 - b0) * k / 8), y0 + math.sin(a) * (b0 + (b1 - b0) * k / 8) * 0.9) for k in range(9)]
        pen.stroke(pts, [W * (1 - k / 8) ** 0.8 * min(1, k / 2 + 0.3) for k in range(9)])
        if dots and i % 2 == 0: pen.disc(pts[-1], W * 0.9)
    for i in range(arcs):
        q = c.rng("arc", i); rr = R * q.uniform(1.25, 1.8) + 3 * s; a0 = q.uniform(0, 6.28) + t * 4; span = q.uniform(1.2, 2.4) * (1 - d)
        if span < 0.15 or rr < 2: continue
        pts = [(x0 + math.cos(a0 + span * k / 10) * rr, y0 + math.sin(a0 + span * k / 10) * rr) for k in range(11)]
        pen.stroke(pts, [2.4 * s * bell(k / 10) for k in range(11)])
    if style == "laser":
        q = c.rng("shell", frame_no(c, ph))
        for j in range(2):
            rr = R * (1.5 + 0.4 * j) + 4 * s
            if rr < 3: continue
            n = q.randint(5, 7); pts = [(x0 + math.cos(2 * math.pi * k / n + q.uniform(-.3, .3)) * rr * q.uniform(0.75, 1.15),
                                         y0 + math.sin(2 * math.pi * k / n + q.uniform(-.3, .3)) * rr * q.uniform(0.75, 1.15)) for k in range(n)]
            pts.append(pts[0]); pen.stroke(pts, 2.4 * s * (1 - d))
        for i in range(debris):
            q2 = c.rng("dash", i); a = q2.uniform(0, 6.28); dd = (r * 1.8 + q2.uniform(10, 40) + 60 * t) * s; ln = q2.uniform(6, 14) * s * (1 - d)
            if ln < 1: continue
            p0 = (x0 + math.cos(a) * dd, y0 + math.sin(a) * dd); p1 = (p0[0] + math.cos(a) * ln, p0[1] + math.sin(a) * ln)
            pen.stroke([p0, ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), p1], [0.3, 2.2 * s, 0.3])
    energy(c, pen.mask(), rimc, haloc, rim=1.6, halo=10, halo_a=0.85 if style == "rail" else 0.7, halo2=(haloc, 24, 0.5 * (1 - d)), dense=0.4)
    if rocks:
        dk, li = Pen(c), Pen(c); life = ph.age
        for i in range(rocks):
            q = c.rng("rock", i); th = q.uniform(0, 2 * math.pi); far = spread * q.uniform(0.6, 1.15)
            dist = far * (0.55 + 0.45 * (1 - math.exp(-6 * t))); vy = q.uniform(40, 110); hop = max(0.0, vy * t - 300 * t * t)
            shrink = 1 - smooth(0.6 + q.uniform(0, 0.25), 1.0, life)
            rr = q.uniform(6.0, 14.0) * s * shrink * (0.6 + 0.4 * out_back(min(1, ph.grow * 1.5)))
            if rr < 0.6: continue
            p = (x0 + math.cos(th) * dist * s, y0 + math.sin(th) * dist * s * squash - hop * s)
            rock(dk, li, p, rr, q.uniform(0, 6) + t * q.uniform(-6, 6), q)
        mdk = dk.mask(); flat(c, [(mdk, (104, 104, 104), 1.0), (li.mask() & mdk, (172, 172, 170), 1.0)])


@kind("rf_bolt")
def rf_bolt(c, ph, style="lines", r=11.0, length=70.0, bend=0.0, rim=None, halo=None, head=None):
    """ENERGY. A laser bolt that flies a -> b over its attack (reference: Laser Blasts, middle and right columns). A white egg
    head with a strong halo of `head` colour; behind it, by style: "lines" thin wavy outline lines of the rim colour that close
    to a point behind, then two small dashes; "spray" a ragged spray of white splashes and droplets; "dots" a long white body
    full of small holes breaking into a line of shrinking dots; "needle" a long thin tapered spindle with one loose dash; "ray" (round 2, the user's reading: a laser shot is a streak of
    light) a long straight white streak, brightest and widest at the head, with two thin lightning bolts crawling round it. All
    white parts carry the rim colour. role primary; Life(-0.25, 0.25, 0, 0.08)."""
    sp, s = c.sp, c.s
    rimc, haloc = col(c, rim, "body"), col(c, halo, "light"); headc = hx(head) if head else haloc
    u = ph.grow; fade = 1 - ph.decay
    if fade <= 0.02: return
    (x, y), ang = sp.path(u, bend); ca, sa = math.cos(ang), math.sin(ang)
    def B(dx, dy): return (x - ca * dx * s - sa * dy * s, y - sa * dx * s + ca * dy * s)    # dx behind the head, dy to the side
    pen = Pen(c); trail = Pen(c); rng = c.rng("t", frame_no(c, ph, 1))
    rr = r * fade
    if style == "needle":
        Ln = length * min(1.0, u * 3 + 0.2)
        pts = [B(Ln * k / 20 - rr, 0) for k in range(21)]
        pen.stroke(pts, [rr * 1.1 * (1 - k / 20) ** 1.4 * min(1.0, k / 2 + 0.25) for k in range(21)])
        g0 = Ln * 1.15; pen.stroke([B(g0, 0), B(g0 + 10, 0), B(g0 + 22, 0)], [0.3, rr * 0.35, 0.3])
        energy(c, pen.mask(), rimc, haloc, rim=2.0, halo=7, halo_a=0.55)
        return
    if style == "ray":                                                   # round 2: the shot is a streak of light, lightning around it
        Ln = length * min(1.0, u * 2.5 + 0.35); W = r * fade
        pts = [B(Ln * k / 24 - W * 0.6, 0) for k in range(25)]
        pen.stroke(pts, [W * (1 - k / 24) ** 1.1 * min(1.0, k / 1.5 + 0.35) for k in range(25)])
        energy(c, pen.mask(), rimc, headc, rim=1.8, halo=7, halo_a=0.8, halo2=(headc, 18, 0.35))
        lines = Pen(c)
        def Pb(v, o): return B(v, o)
        for j in range(2):
            a0 = rng.uniform(0.0, 0.25) * Ln; b0 = a0 + rng.uniform(0.35, 0.7) * Ln
            q = bolt_pts(Pb, a0, b0, W * 0.9 + 4, rng, 7.0)
            lines.stroke(q, [1.6 * s * fade * (0.4 + 0.6 * bell(i / (len(q) - 1))) for i in range(len(q))])
        energy(c, lines.mask(), rimc, rimc, rim=1.2, halo=4, halo_a=0.45)
        return
    # the head: an egg, round in front, longer behind
    egg = [B(-rr * math.cos(t) if math.cos(t) > 0 else -rr * math.cos(t) * 1.9, rr * 0.82 * math.sin(t)) for t in (2 * math.pi * i / 32 for i in range(32))]
    pen.poly(egg)
    Ln = length * min(1.0, u * 2.5 + 0.3)
    if style == "lines":
        for j in (-1, 1):
            pts = [B(rr * 0.3 + Ln * k / 16, j * rr * 0.75 * (1 - k / 16) ** 0.8 + rng.uniform(-1.2, 1.2) * (k > 2)) for k in range(17)]
            trail.stroke(pts, [1.6 * s * (1 - k / 16 * 0.6) for k in range(17)])
        for k in range(2):
            p0 = Ln * (1.2 + 0.28 * k); trail.stroke([B(p0, 0), B(p0 + 5, 0), B(p0 + 10, 0)], [0.3, 2.6 * s, 0.3])
        energy(c, trail.mask(), rimc, rimc, rim=1.3, halo=4, halo_a=0.45)
    elif style == "spray":
        for k in range(14):
            q = c.rng("sp", k); dd = rr + Ln * (k / 14) ** 0.9; side = q.uniform(-1, 1) * rr * 0.9 * (1 - k / 14)
            sz = rr * 0.55 * (1 - k / 15) * q.uniform(0.5, 1.1) + rng.uniform(-0.5, 0.5)
            pen.disc(B(dd, side), max(0.6, sz), max(0.5, sz * 0.6), rot=ang + q.uniform(-0.6, 0.6), n=10)
        pen.stroke([B(rr, 0), B(rr + Ln * 0.5, rng.uniform(-3, 3)), B(rr + Ln, 0)], [rr * 1.2, rr * 0.5, 0.3])
    elif style == "dots":
        pen.stroke([B(rr * 0.5 + Ln * 0.6 * k / 10, 0) for k in range(11)], [rr * 1.6 * (1 - k / 10 * 0.5) for k in range(11)])
        holes = Pen(c)
        for k in range(10):
            q = c.rng("hole", k); holes.disc(B(rr * 1.2 + Ln * 0.55 * q.random(), q.uniform(-0.55, 0.55) * rr), rr * q.uniform(0.12, 0.25))
        for k in range(7):
            pen.disc(B(rr * 0.5 + Ln * (0.62 + 0.08 * k), 0), rr * 0.42 * (1 - k / 8))
        m = pen.mask() & ~holes.mask()
        energy(c, m, rimc, headc, rim=2.0, halo=9, halo_a=0.85, halo2=(headc, 20, 0.45), dense=0.6)
        return
    energy(c, pen.mask(), mix(headc, WHITE, 0.2) if style == "lines" else rimc, headc, rim=1.6, halo=9, halo_a=0.85, halo2=(headc, 20, 0.45), dense=0.6)


@kind("rf_sparks")
def rf_sparks(c, ph, n=10, speed=180.0, length=16.0, gravity=260.0, spread=(-160, -20), core="#fff2b8", rim="#ffb428", halo="#ff9a10"):
    """ENERGY. Welding sparks (reference: Sparks, top left): thin pale yellow streaks with a round head, thrown out on curved
    paths, falling, shrinking. role particles; Life(0, 0.05, 0.1, 0.4)."""
    s = c.s; x0, y0 = c.o; t = ph.sec; pen = Pen(c)
    for i in range(n):
        q = c.rng("sk", i); a = math.radians(q.uniform(*spread)); v = speed * q.uniform(0.5, 1.0); k = (1 - ph.decay) * q.uniform(0.6, 1.0)
        def P(tt): return (x0 + math.cos(a) * v * tt * s, y0 + (math.sin(a) * v * tt + 0.5 * gravity * tt * tt) * s)
        if k <= 0.05: continue
        dt = length / v; pts = [P(max(0.0, t - dt * j / 6)) for j in range(7)]
        pen.stroke(pts, [2.6 * s * k * (1 - j / 6) for j in range(7)]); pen.disc(pts[0], 1.6 * s * k)
    energy(c, pen.mask(), hx(rim), hx(halo), rim=1.2, halo=5, halo_a=0.6, core=hx(core))


@kind("rf_explode")
def rf_explode(c, ph, r=46.0, smoke=1.0, spikes=4, comets=5, throw=150.0, white="#fffbe8", inner="#ffd23c", rim="#f0880c",
               halo="#ffae2a", smoke_dark="#4c4038", smoke_mid="#695746", swirls=3):
    """ENERGY + SMOKE. An explosion (reference: Explosion, bottom right): a dark brown lobed smoke mass, a fire core that is white
    in the centre, a wide yellow band, an orange rim and a warm halo, white swirl lines inside the yellow, a few sharp white spikes,
    and fire drops thrown out that leave dark smoke dots behind. Fire shrinks fast, the smoke lingers, lifts and breaks into lobes.
    role primary; Life(0, 0.06, 0.06, 0.5)."""
    s = c.s; x0, y0 = c.o; t = ph.sec; d = ph.decay; g = out_back(ph.grow, 1.4) if d <= 0 else 1.0
    if smoke:
        dk, md = Pen(c), Pen(c); R = r * s * smoke * (0.6 + 0.8 * out_cubic(min(1.0, ph.age * 2.0))); cy = y0 - r * s * 0.5 * ph.age
        for i in range(9):
            q = c.rng("sm", i); a = q.uniform(0, 2 * math.pi); dd = R * q.uniform(0.2, 0.75)
            rr = R * q.uniform(0.38, 0.6) * (1 - smooth(0.4 + q.uniform(0, 0.3), 1.0, ph.age))
            p = (x0 + math.cos(a) * dd, cy + math.sin(a) * dd * 0.8)
            if rr > 0.5 and not ph.first:
                dk.poly(lobed(p, rr, 5, q)); md.poly(lobed((p[0] - rr * 0.2, p[1] - rr * 0.25), rr * 0.62, 5, q))
        for i in range(comets):                                           # dark dots behind the thrown drops
            q = c.rng("cm", i); a = q.uniform(-math.pi * 0.95, -0.05) if i % 3 else q.uniform(0, math.pi); v = throw * q.uniform(0.6, 1.0)
            for j in range(4):
                tj = max(0.0, t - 0.05 * (j + 1)); dd = v * (1 - math.exp(-4 * tj))
                if tj > 0.02: dk.disc((x0 + math.cos(a) * dd * s, y0 + math.sin(a) * dd * s * 0.8 + 90 * s * tj * tj), r * s * 0.06 * (1 + 0.35 * j) * (1 - d))
        mdk = dk.mask(); flat(c, [(mdk, hx(smoke_dark), 1.0), (md.mask() & mdk, hx(smoke_mid), 1.0)])
    fire = Pen(c); R = r * s * g * (1 - d) ** 1.3 * (1.2 if ph.first else 1.0)
    if R > 0.6:
        fire.poly(lobed((x0, y0 - R * 0.1), R, 8, c.rng("fire", frame_no(c, ph)), var=0.2, k=0.8))
        for i in range(spikes):
            q = c.rng("spk", i); a = q.uniform(0, 2 * math.pi); Ln = R * q.uniform(1.5, 2.4)
            pts = [(x0 + math.cos(a) * (R * 0.6 + (Ln - R * 0.6) * k / 6), y0 + math.sin(a) * (R * 0.6 + (Ln - R * 0.6) * k / 6)) for k in range(7)]
            fire.stroke(pts, [R * 0.26 * (1 - k / 6) for k in range(7)])
    for i in range(comets):
        q = c.rng("cm", i); a = q.uniform(-math.pi * 0.95, -0.05) if i % 3 else q.uniform(0, math.pi); v = throw * q.uniform(0.6, 1.0)
        dd = v * (1 - math.exp(-4 * t)); p = (x0 + math.cos(a) * dd * s, y0 + math.sin(a) * dd * s * 0.8 + 90 * s * t * t)
        rr = r * s * 0.13 * (1 - ph.age) ** 0.7
        if rr > 0.5 and t > 0.02: fire.disc(p, rr * 1.7, rr, rot=a)
    m = fire.mask()
    if m.any():
        energy(c, m, hx(rim), hx(halo), rim=2.6, halo=12, halo_a=0.6, inner=(hx(inner), r * 0.32 * (1 - d) + 3), core=hx(white))
        sw = Pen(c)
        for i in range(swirls):
            q = c.rng("sw", i); rr = R * q.uniform(0.35, 0.75); a0 = q.uniform(0, 6.28) + t * 5
            pts = [(x0 + math.cos(a0 + 2.2 * k / 10) * rr * (1 - 0.3 * k / 10), y0 - R * 0.1 + math.sin(a0 + 2.2 * k / 10) * rr * (1 - 0.3 * k / 10)) for k in range(11)]
            sw.stroke(pts, [R * 0.07 * bell(k / 10) for k in range(11)])
        flat(c, [(sw.mask() & m, hx(white), 1.0)])


@kind("rf_muzzle")
def rf_muzzle(c, ph, length=70.0, width=40.0, spikes=7, outer="#f87c0c", mid="#fdcb3c", hot="#fff6dc", smoke=0.0):
    """ENERGY (flat fire). A muzzle flash (reference: Muzzle): a jagged flame shape pushed forward along a -> b, orange outside,
    yellow inside, a cream-white hole near the barrel, a soft orange haze; it changes shape every frame for two or three frames.
    smoke > 0 adds the grey jagged smoke fan of the Explosive Thrower muzzle round it (it lingers and drifts). role flash;
    Life(0, 0.033, 0.03, 0.1) (smoke needs a longer release)."""
    sp, s = c.sp, c.s; x0, y0 = c.o; d = ph.decay; ca, sa = sp.ux, sp.uy
    def P(fw, sd): return (x0 + (ca * fw - sa * sd) * s, y0 + (sa * fw + ca * sd) * s)
    if smoke:
        sk, sk2 = Pen(c), Pen(c); k = out_cubic(min(1.0, ph.sec / 0.12)); fade = 1 - smooth(0.3, 1.0, ph.age)
        for i in range(9):
            q = c.rng("msk", i); a = q.uniform(-1.6, 1.6); Ln = width * smoke * q.uniform(0.7, 1.3) * k * fade
            if Ln < 1: continue
            base = (x0 + ca * 6 * s, y0 + sa * 6 * s); a2 = math.atan2(sa, ca) + a
            tipp = (base[0] + math.cos(a2) * Ln * s, base[1] + math.sin(a2) * Ln * s - 8 * s * ph.age)
            side = Ln * 0.35
            sk.poly([(base[0] + math.cos(a2 + 1.4) * side * 0.5 * s, base[1] + math.sin(a2 + 1.4) * side * 0.5 * s), tipp,
                     (base[0] + math.cos(a2 - 1.4) * side * 0.5 * s, base[1] + math.sin(a2 - 1.4) * side * 0.5 * s)])
            sk.disc(base, width * smoke * 0.4 * k * fade * s)
            sk2.disc((base[0] - ca * 4 * s, base[1] + 4 * s), width * smoke * 0.3 * k * fade * s)
        m1 = sk.mask(); flat(c, [(m1, (170, 170, 168), 1.0), (sk2.mask() & m1, (128, 128, 126), 1.0)])
    if ph.age > 0.6 and smoke: return
    k = (out_back(ph.grow, 2.0) if d <= 0 else 1.0) * (1 - d) ** 0.7
    if k <= 0.03 or (smoke and d > 0.5): return
    q = c.rng("mz", frame_no(c, ph, 1))
    def star(sc, jit):
        pts = []
        n = spikes * 2
        for i in range(n):
            a = -math.pi + 2 * math.pi * (i + q.uniform(-0.2, 0.2)) / n
            fw = math.cos(a); ell = (length * (0.55 + 0.45 * max(0, fw)) if fw > 0 else width * 0.35)
            rad = ell * (1.0 if i % 2 == 0 else q.uniform(0.45, 0.7)) * sc * (1 + q.uniform(-jit, jit))
            fwd = math.cos(a) * rad + (length * 0.25 * sc); sd = math.sin(a) * width * 0.5 * sc * (1.0 if i % 2 == 0 else 0.7) * (1 + q.uniform(-jit, jit))
            pts.append(P(fwd, sd))
        return pts
    o, m_, h = Pen(c), Pen(c), Pen(c)
    o.poly(star(k, 0.25)); m_.poly(star(k * 0.68, 0.3)); h.disc(P(length * 0.3 * k, 0), width * 0.18 * k * s, width * 0.12 * k * s, rot=math.atan2(sa, ca))
    mo = o.mask(); soft(c, mo, hx(outer), 9, 0.6)
    flat(c, [(mo, hx(outer), 1.0), (m_.mask() & mo, hx(mid), 1.0), (h.mask() & mo, hx(hot), 1.0)])


# ================================================================================================================ SMOKE kinds
@kind("rf_trail")
def rf_trail(c, ph, bend=0.45, width=24.0, teeth=13.0, lean=0.7, tone="#adadab", under="#8f8f8d", rise=14.0, fade="cut", flow=1.2, tufts=1.0):
    """SMOKE. The smoke trail of a lobbed shot (reference: Explosive Thrower projectile): one flat grey ribbon along the whole
    flight, thin at the launcher, widest after the middle, thin again behind the shell; its upper edge is torn into tufts that
    lean back against the flight, the lower edge has small tufts, a darker band runs along the underside. The trail grows behind the
    shell; then it is cut into pieces from the launcher end, the pieces drift up and narrow. role smoke;
    Life(-0.35, 0.35, 0.15, 0.6) (the same start and attack as the shell).
    fade="flow" (round 2, the user's note: the smoke must fade along the flight, not break into pieces): one unbroken ribbon
    whose every point fades `flow` flight-times after the shell passed it, so the launcher end fades first and the fade runs
    after the shell toward the target; a fading part thins and lifts. tufts scales the backward tufts (heavy stone: fewer,
    smaller). Life(-0.35, 0.35, 0, 0.5) or longer: the release must outlast 1 + flow flight-times."""
    sp, s = c.sp, c.s
    f = ph.grow if ph.decay <= 0 else 1.0; d = ph.decay
    if f < 0.02: return
    rng = c.rng("design"); top, bot, und, ops = [], [], [], []
    L = sp.len * f; N = max(24, int(L / (3 * s)))
    P = ph.sec / max(1e-6, c.layer.life.attack)                           # time in flight-times (the shell passes u at P = u)
    ph1, ph2, ph3 = (rng.uniform(0, 6.28) for _ in range(3)); f1 = sp.len / (teeth * 7.0); f2 = f1 * 2.3
    nfl = max(1, int(sp.len / (teeth * 4.5) * tufts))                     # backward flicks on the top edge
    flicks = [((j + rng.uniform(0.2, 0.8)) / nfl, rng.uniform(0.7, 1.4)) for j in range(nfl)]
    for k in range(N + 1):
        u = f * k / N; (x, y), a = sp.path(u, bend)
        nx, ny = -math.sin(a), math.cos(a)
        if ny > 0: nx, ny = -nx, -ny
        tx, ty = math.cos(a), math.sin(a)
        env = math.sin(math.pi * clamp(u / f * 0.94 + 0.03)) ** 0.7 * (0.3 + 0.7 * smooth(0, 0.3, u))
        if fade == "flow":
            op = clamp(1 - (P - u) / flow) * (1 - smooth(0.75, 1.0, d)); ops.append(op)
            w = width * s * env * (0.55 + 0.45 * op) * (1 + 0.25 * (1 - op))
        else:
            w = width * s * env * (1 + 0.4 * d)
        lump = 1 + 0.32 * math.sin(6.283 * u * f1 + ph1) + 0.18 * math.sin(6.283 * u * f2 + ph2)
        h = w * 0.62 * lump
        back = 0.0
        for fu, fh in flicks:                                             # a sharp tuft that leans back against the flight
            dz = (u - fu) * sp.len / (teeth * s * 1.2)
            if -1.0 < dz < 0.35:
                tri = (1 + dz) if dz < 0 else (1 - dz / 0.35)
                h += w * 0.75 * fh * min(1.0, tufts) * tri ** 2.2; back -= teeth * s * lean * tri ** 2
        lift = rise * s * (d if fade != "flow" else (1 - ops[-1]) * 0.8)
        top.append((x + nx * h + tx * back, y + ny * h + ty * back - lift))
        lo = w * 0.38 * (1 + 0.25 * math.sin(6.283 * u * f1 * 1.7 + ph3))
        bot.append((x - nx * lo, y - ny * lo - lift)); und.append((x + nx * lo * 0.05, y + ny * lo * 0.05 - lift))
    body, dark = Pen(c), Pen(c)
    body.poly(top + bot[::-1]); dark.poly(und + bot[::-1])
    if fade == "flow":                                                   # per-point opacity, painted as quads across the ribbon
        if max(ops) <= 0.01: return
        am = Image.new("L", c.cv.img.size, 0); dr = ImageDraw.Draw(am); ss = c.cv.ss; M = width * s * 3
        for k in range(N):
            (x1, y1), a1 = sp.path(f * k / N, bend); (x2, y2), a2 = sp.path(f * (k + 1) / N, bend)
            o = (ops[k] + ops[k + 1]) / 2
            if o <= 0: continue
            dr.polygon([((x1 - math.sin(a1) * M) * ss, (y1 + math.cos(a1) * M) * ss), ((x2 - math.sin(a2) * M) * ss, (y2 + math.cos(a2) * M) * ss),
                        ((x2 + math.sin(a2) * M) * ss, (y2 - math.cos(a2) * M) * ss), ((x1 + math.sin(a1) * M) * ss, (y1 - math.cos(a1) * M) * ss)],
                       fill=int(round(o * 255)))
        amap = ndimage.uniform_filter(np.asarray(am, np.float32) / 255, size=int(6 * ss * s) | 1)
        mb = body.mask(); flat(c, [(mb, hx(tone), 1.0), (dark.mask() & mb, hx(under), 1.0)], alpha=amap); return
    if d > 0:                                                          # cut into pieces from the launcher end
        cut = Pen(c); gaps = 6
        for j in range(gaps):
            q = c.rng("gap", j); u = (j + 0.5) / gaps * f; open_ = clamp(d * 2.2 - q.uniform(0, 0.8) - (u / f) * 0.6)
            if open_ <= 0: continue
            (x, y), a = sp.path(u, bend); gw = open_ * L / gaps * 0.9
            cut.disc((x, y - rise * s * d), gw, width * s * 2.5, rot=a)
        tail = clamp(d * 1.4 - 0.2)
        for k in range(int(tail * 20)):
            (x, y), a = sp.path(f * k / 20, bend); cut.disc((x, y - rise * s * d), L / 20 * 0.8, width * s * 2.5, rot=a)
        mc = cut.mask(); mb = body.mask() & ~mc
        flat(c, [(mb, hx(tone), 1.0), (dark.mask() & mb, hx(under), 1.0)])
    else:
        mb = body.mask(); flat(c, [(mb, hx(tone), 1.0), (dark.mask() & mb, hx(under), 1.0)])


DUST = {"light": ("#a4a5a0", "#dfe9d2", "#aebaa2"), "dark": ("#47424c", "#6c6676", "#58525f"), "warm": ("#8c7c6a", "#d8c6a6", "#b39f82")}


@kind("rf_dust")
def rf_dust(c, ph, reach=60.0, height=34.0, groups=1, front=True, curls=2, puffs=2, tone="light", rise=10.0, spread=0.25):
    """SMOKE. Cartoon dust (reference: Foot Steps / Fall Splash, Dust): a mid grey back mass of big round domes on a flat bottom,
    pale cream cumulus clusters in front of it (one per group) with curl lines of the shadow tone inside them, small loose puffs
    off the edges. It pops up (domes swell, push out sideways), then every lobe shrinks away on its own clock, the front first,
    the loose puffs drift up and outlast it. reach: half width, px; height: dome height, px; groups: front clusters.
    role smoke; footstep Life(0, 0.08, 0.05, 0.35), fall Life(0, 0.1, 0.1, 0.55)."""
    s = c.s; x0, y0 = c.o; back_c, front_c, curl_c = (hx(v) for v in DUST[tone])
    g = out_cubic(ph.grow) if ph.decay <= 0 else 1.0; age = ph.age
    sw = 1 + spread * out_cubic(age)
    bk, fr, cu, pf = Pen(c), Pen(c), Pen(c), Pen(c)
    nb = max(2, int(reach / height * 1.6) + 1)
    for i in range(nb):                                                  # the back domes
        q = c.rng("dome", i); u = -1 + 2 * (i + 0.5) / nb + q.uniform(-0.15, 0.15)
        rr = height * q.uniform(0.55, 0.85) * s * g * (1 - smooth(0.35 + q.uniform(0, 0.3), 0.95, age))
        if rr < 0.6: continue
        cx = x0 + u * reach * s * sw; cy = y0 - rr * 0.55 - rise * s * age
        bk.poly(lobed((cx, cy), rr, 5, q, var=0.15, k=0.8))
    if bk.mask().any() or g > 0:
        hb = height * 0.28 * s * g * (1 - smooth(0.2, 0.6, age)); wb = reach * s * sw * (1 - 0.3 * smooth(0.2, 0.6, age))
        if hb > 0.5: bk.poly([(x0 - wb * 1.05, y0), (x0 - wb * 0.9, y0 - hb), (x0 + wb * 0.9, y0 - hb), (x0 + wb * 1.05, y0)])
    for gi in range(groups if front else 0):                              # the cream clusters
        q = c.rng("grp", gi); gu = (-1 + 2 * (gi + 0.5) / groups) * 0.6 + q.uniform(-0.12, 0.12)
        gx = x0 + gu * reach * s * sw
        for j in range(4):
            qj = c.rng("lob", gi, j); ox = qj.uniform(-0.45, 0.45) * height * s; rr = height * qj.uniform(0.32, 0.5) * s * g
            rr *= 1 - smooth(0.2 + qj.uniform(0, 0.3), 0.8, age)
            if rr < 0.6: continue
            p = (gx + ox * sw, y0 - rr * 0.75 - rise * s * age * 0.7)
            fr.poly(lobed(p, rr, 5, qj, var=0.18, k=0.78))
            for k in range(curls if j < 2 else 0):
                qc = c.rng("curl", gi, j, k); a0 = qc.uniform(-2.6, -0.6); rc = rr * qc.uniform(0.35, 0.6)
                cc = (p[0] + math.cos(a0) * rr * 0.2, p[1] + rr * 0.15)
                pts = [(cc[0] + math.cos(a0 + 2.6 * t / 10) * rc * (1 - 0.35 * t / 10), cc[1] + math.sin(a0 + 2.6 * t / 10) * rc * (1 - 0.35 * t / 10)) for t in range(11)]
                cu.stroke(pts, [rr * 0.16 * bell(t / 10) for t in range(11)])
        bot = height * 0.18 * s * g * (1 - smooth(0.25, 0.75, age))
        if bot > 0.5: fr.poly([(gx - height * 0.9 * s, y0), (gx - height * 0.6 * s, y0 - bot), (gx + height * 0.6 * s, y0 - bot), (gx + height * 0.9 * s, y0)])
    for i in range(puffs):                                               # loose puffs at the edges
        q = c.rng("puff", i); side = -1 if i % 2 == 0 else 1
        rr = height * q.uniform(0.12, 0.2) * s * g * (1 - smooth(0.55, 1.0, age))
        if rr < 0.5: continue
        p = (x0 + side * (reach * sw + q.uniform(4, 16)) * s * (0.8 + 0.4 * age), y0 - height * q.uniform(0.4, 1.0) * s - (rise + 14) * s * age)
        pf.disc(p, rr); cu.disc((p[0] + rr * 0.25, p[1] + rr * 0.25), rr * 0.7)
    mb, mf, mp = bk.mask(), fr.mask(), pf.mask()
    floor = np.zeros_like(mb); fy = int(round(y0 * c.cv.ss)) + 1
    if 0 < fy < mb.shape[0]: floor[:fy] = True
    else: floor[:] = True
    mb &= floor; mf &= floor
    flat(c, [(mb, back_c, 1.0), (mf, front_c, 1.0), (cu.mask() & (mf | mp), curl_c, 1.0), (mp & ~cu.mask(), front_c, 1.0)])


@kind("rf_splash")
def rf_splash(c, ph, reach=60.0, height=60.0, tongues=7, drops=8, main="#86d6f6", deep="#5fb0d6"):
    """SMOKE-like flat water (reference: Foot Steps / Fall Splash, Water): a crown of curved tapered tongues on a flat base, the
    outer ones tallest and leaning out, a darker water tone on the back tongues and the inner streaks, round drops thrown up and
    out. Tongues shoot up, then sink and thin from the tip down; drops fly on arcs and fall. role primary;
    Life(0, 0.08, 0.05, 0.4)."""
    s = c.s; x0, y0 = c.o; t = ph.sec; age = ph.age; d = ph.decay
    g = out_cubic(ph.grow) if d <= 0 else 1.0
    fr, bk = Pen(c), Pen(c)
    def blade(pen, bx, bw, tipx, tipy, bow, tail):
        """A thick water blade: wide on the floor, a sharp tip, the outer edge bowed out, the inner edge nearly straight; a short
        sharp spur near the tip on the inner side (the ripped look of the reference)."""
        dx, dy = tipx - bx, tipy - y0; L = math.hypot(dx, dy) or 1; nx_, ny_ = -dy / L, dx / L
        sg = 1 if dx >= 0 else -1
        out, inn = [], []
        for k in range(10):
            v = k / 9; cx, cy = bx + dx * v, y0 + dy * v
            w = bw * (1 - v) ** 0.85; bo = bow * L * math.sin(math.pi * v) * 0.18
            out.append((cx + nx_ * (w + bo) * sg, cy + ny_ * (w + bo) * sg)); inn.append((cx - nx_ * w * 0.6 * sg, cy - ny_ * w * 0.6 * sg))
        spur = (bx + dx * 0.72 - nx_ * bw * tail * sg, y0 + dy * 0.72 - ny_ * bw * tail * sg)
        pts = out + [(tipx, tipy)] + inn[::-1][:3] + [spur] + inn[::-1][3:]
        pen.poly(pts)
    for i in range(tongues):
        q = c.rng("tg", i); u = -1 + 2 * i / max(1, tongues - 1) + q.uniform(-0.08, 0.08)
        H = height * s * (0.25 + 0.75 * abs(u) ** 1.2) * q.uniform(0.75, 1.05) * g * (1 - in_quad(d))
        if H < 1: continue
        bx = x0 + u * reach * s * 0.55; lean = u * 1.05 + q.uniform(-0.12, 0.12)
        tipx, tipy = bx + math.sin(lean) * H * 1.1, y0 - math.cos(lean * 0.8) * H
        bw = H * 0.22 * (1 - 0.4 * d) + 1.5 * s
        blade(bk if i % 3 == 1 else fr, bx, bw, tipx, tipy, q.uniform(0.6, 1.2), q.uniform(0.8, 1.6))
        if abs(u) > 0.3:                                                    # a dark inner streak on the big outer blades
            blade(bk, bx - u * bw * 0.6, bw * 0.45, bx + (tipx - bx) * 0.7, y0 + (tipy - y0) * 0.75, 0.4, 0.5)
    bh = height * 0.14 * s * g * (1 - d)
    if bh > 0.5: fr.poly([(x0 - reach * s, y0), (x0 - reach * s * 0.6, y0 - bh), (x0 + reach * s * 0.6, y0 - bh), (x0 + reach * s, y0)])
    for i in range(drops):
        q = c.rng("dr", i); a = math.radians(q.uniform(-160, -20)); v = q.uniform(90, 220); tt = max(0.0, t - 0.02)
        p = (x0 + math.cos(a) * v * tt * s, y0 + (math.sin(a) * v * tt + 0.5 * 700 * tt * tt) * s - height * 0.4 * s * g)
        rr = q.uniform(1.5, 4.0) * s * (1 - smooth(0.6, 1.0, age))
        if rr > 0.4 and p[1] < y0: fr.disc(p, rr * 1.35, rr, rot=math.atan2(math.sin(a) * v + 700 * tt, math.cos(a) * v))
    mf, mbk = fr.mask(), bk.mask()
    flat(c, [(mf | mbk, hx(main), 1.0), (mbk, hx(deep), 1.0)])


@kind("rf_shell")
def rf_shell(c, ph, bend=0.45, r=9.0, style="canister", body="#b8342a", band="#f6c23c", dark="#3a2a2c"):
    """ROCK-like solid. The thing a siege weapon throws, flying a -> b over its attack: "canister" a small dark-red can with a
    yellow band and a spinning yellow vent (reference: Explosive Thrower projectile), "boulder" a two-tone grey rock that spins.
    role core; Life(-0.35, 0.35, 0, 0.05)."""
    sp, s = c.sp, c.s
    (x, y), a = sp.path(ph.grow, bend)
    if ph.decay > 0.5: return
    if style == "boulder":
        dk, li = Pen(c), Pen(c); rock(dk, li, (x, y), r * s, ph.sec * 9, c.rng("boulder"))
        m = dk.mask(); flat(c, [(m, (110, 106, 100), 1.0), (li.mask() & m, (176, 172, 164), 1.0)]); return
    p, q2, v = Pen(c), Pen(c), Pen(c); ca, sa = math.cos(a + ph.sec * 6), math.sin(a + ph.sec * 6)
    def R(dx, dy): return (x + (ca * dx - sa * dy) * s, y + (sa * dx + ca * dy) * s)
    p.poly([R(-r, -r * 0.7), R(r * 0.6, -r * 0.7), R(r, 0), R(r * 0.6, r * 0.7), R(-r, r * 0.7)])
    q2.poly([R(-r * 0.2, -r * 0.8), R(r * 0.15, -r * 0.8), R(r * 0.15, r * 0.8), R(-r * 0.2, r * 0.8)])
    v.disc(R(-r * 1.1, 0), r * 0.45)
    m = p.mask(); soft(c, v.mask(), hx(band), 5, 0.7)
    flat(c, [(m, hx(body), 1.0), (q2.mask() & m, hx(band), 1.0), (v.mask(), hx(band), 1.0)])
