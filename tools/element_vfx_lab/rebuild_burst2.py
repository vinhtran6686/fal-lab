"""Rebuild of the reference burst, version 2: fire + smoke and lightning as two separate effects, smoother edges.

Uses the vector rebuild kit (lib-fx/_core/formulas/vector) on profile smoke-burst, but prepares the layer masks itself:
1. lightning / fire split: the core colours (blue, pale, white) of drawings 0-23 are all lightning (sparks, V flash,
   streak); in drawings 24-32 the fire is the main blob left after a morphological opening (disk radius OPEN_R), the
   thin rest (side bolts, ground ring, streaks) is lightning; from drawing 33 on everything is fire.
2. nested layers: each core layer is the union of itself and the layers above it (blue covers pale covers white), so
   the edges of two neighbouring tones are drawn once each and never leave jagged slivers between them.
   The dark smoke also runs on behind the cut-out lightning and has its holes filled.
3. smoothing: masks of fire and smoke are averaged with the neighbouring drawings (0.25 / 0.5 / 0.25, smoke from drawing 24,
   fire from 25), blurred, cut at 0.5, opened, small bits and small holes dropped; then traced with smooth_simplify (Bezier, no corners).
Writes vfx_burst2_data.js (window.VFX_BURST2), paths in lab px x2 like vfx_burst_data.js.

Needs the frames of `python lib-fx/_tools/vectorfx.py ingest smoke-burst` (lib-fx/_study/, not in git).
Usage: python tools/element_vfx_lab/rebuild_burst2.py   (about 5 minutes)
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'lib-fx/_core/formulas'))
from vector import Profile, measure  # noqa: E402
from vector.smooth import smooth_simplify  # noqa: E402

PROF = Profile(str(ROOT / 'lib-fx/_core/formulas/vector/profiles/smoke-burst.json'))
V = 'burst'
OUT = Path(__file__).resolve().parent / 'vfx_burst2_data.js'
N, FPS = 78, 25
ALL_LIGHT, FIRE_ONLY, OPEN_R = 23, 33, 16          # drawing index limits, opening radius (mask px)
FIRE = ['smoke_dark', 'smoke_light', 'blue', 'pale', 'white']
LIGHT = ['l_rim', 'l_core']
BLUR = {'smoke_dark': 5.0, 'smoke_light': 5.0, 'blue': 4.0, 'pale': 4.0, 'white': 3.5, 'l_rim': 1.5, 'l_core': 1.2}
MIN_PX = {'smoke_dark': 300, 'smoke_light': 300, 'blue': 150, 'pale': 120, 'white': 100, 'l_rim': 40, 'l_core': 25}
SMOOTH = dict(sigma=6, corner_deg=125, merge_tol=1.2, min_area=30, close_px=3)
SMOOTH_L = dict(sigma=4, corner_deg=140, merge_tol=0.9, min_area=10, close_px=1.5)   # lightning keeps its points
CX, GY, S = 492.6, 886.0, 0.36                    # core centre x, ground y in mask px; scale to lab px


def disk(r):
    return np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r


def split(f, T):
    core = T['blue'] | T['pale'] | T['white']
    if f <= ALL_LIGHT:
        return np.zeros_like(core), core
    if f >= FIRE_ONLY:
        return core, np.zeros_like(core)
    fire = ndi.binary_opening(core, structure=disk(OPEN_R))
    lab, n = ndi.label(fire)
    if n:
        fire = lab == 1 + np.argmax(ndi.sum(fire, lab, range(1, n + 1)))
    fire = core & ndi.binary_dilation(fire, iterations=3)
    return fire, core & ~fire


def masks_of(f):
    rgb = measure.load_frame(PROF, V, f)
    T = measure.full_targets(measure.layer_masks(PROF, V, rgb), PROF.groups(V))
    fire, light = split(f, T)
    m = {}
    # nested core: each layer = itself and everything above it, only inside the fire part
    m['white'] = T['white'] & fire
    m['pale'] = (T['pale'] | T['white']) & fire
    m['blue'] = fire.copy()
    m['smoke_light'] = T['smoke_light'].copy()
    m['smoke_dark'] = T['smoke_dark'] | T['smoke_light']
    m['smoke_dark'] |= fire & ndi.binary_dilation(m['smoke_dark'], iterations=10)   # runs on under the fire, no seam
    m['smoke_dark'] |= light & ndi.binary_dilation(m['smoke_dark'], iterations=6)   # smoke behind the cut-out lightning
    m['smoke_dark'] = ndi.binary_fill_holes(m['smoke_dark'])
    m['l_rim'] = light
    m['l_core'] = light & (T['white'] | T['pale'])
    return m


def clean(mask, l):
    mask = ndi.binary_opening(mask, structure=disk(2)) if l not in LIGHT else mask
    lab, n = ndi.label(mask)
    if n:
        sz = ndi.sum(mask, lab, range(1, n + 1))
        mask = np.isin(lab, 1 + np.flatnonzero(sz >= MIN_PX[l]))
    if l in ('white', 'l_core'):
        return ndi.binary_fill_holes(mask)
    lab, n = ndi.label(~mask)                      # fill small holes (specks of another colour inside a shape)
    if n:
        sz = ndi.sum(~mask, lab, range(1, n + 1))
        mask = mask | np.isin(lab, 1 + np.flatnonzero(sz < 3 * MIN_PX[l]))
    return mask


def to_d(segs_list):
    out = []
    for segs in segs_list:
        if not segs:
            continue
        p = lambda q: f'{round((240 + (q[0] - CX) * S) * 2)},{round((350 + (q[1] - GY) * S) * 2)}'
        out.append('M' + p(segs[0][0]) + ''.join(f'C{p(s[1])} {p(s[2])} {p(s[3])}' for s in segs) + 'Z')
    return ''.join(out)


def main():
    raw = []
    for f in range(N):
        raw.append(masks_of(f))
        print('masks', f, flush=True)
    H, W = raw[0]['blue'].shape
    frames, lframes = [], []
    for f in range(N):
        fr, lf = {}, {}
        for l in FIRE + LIGHT:
            a = raw[f][l].astype(np.float32)
            if l in FIRE and f >= (24 if l.startswith('smoke') else 25) and f < N - 1:
                a = .25 * raw[f - 1][l] + .5 * a + .25 * raw[f + 1][l]
            a = ndi.gaussian_filter(a, BLUR[l]) > .5
            fr_l = clean(a, l)
            if fr_l.sum() < 12:
                continue
            cov = cv2.resize(fr_l.astype(np.float32), (W * 2, H * 2), interpolation=cv2.INTER_LINEAR)
            pl, _ = smooth_simplify(cov, ss=2, **(SMOOTH_L if l in LIGHT else SMOOTH))
            if pl:
                (lf if l in LIGHT else fr)[(LIGHT if l in LIGHT else FIRE).index(l)] = to_d(pl)
        frames.append(fr)
        lframes.append(lf)
        print('trace', f, sorted(fr), sorted(lf), flush=True)
    data = {'fps': FPS, 'n': N, 'layers': FIRE, 'light_layers': LIGHT, 'frames': frames, 'lframes': lframes}
    OUT.write_text('// Generated by rebuild_burst2.py (vector rebuild kit, profile smoke-burst). Paths in lab px x2 '
                   '(draw with scale .5).\nwindow.VFX_BURST2 = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
