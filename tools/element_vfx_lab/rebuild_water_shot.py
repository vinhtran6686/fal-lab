"""Rebuild of the reference water shot: the splash on impact, traced into smooth vector layers.

The reference (lib-fx/_study/water-shot/reference.gif, kept in git as ref/vfx/water-shot/reference.gif) is a 800x450 GIF at 30 ms a drawing: a water bullet
flies from one sphere to the other and splashes on it, three times in a row (drawings 37-72, again +66 and +132).
The ground is a textured grass plane, so the layers are not read from a flat colour palette as in the fire rebuild:
1. background: median of the empty drawings 74-99; the three repeats of the shot are averaged (less GIF dithering).
2. the crop around the target is blurred a little, enlarged 4x (cubic) and classified against the background:
   white (bright), light (light blue), blue (saturated blue), deep (anything bluish that differs from the ground:
   the glow around the flash early on, the dark wet haze later).
3. the bullet's tail, still in the first drawings of the splash, is cut off (the bullet is drawn by code in the lab).
4. nested layers (blue holds light holds white, deep holds all), blurred, cut at 0.5, opened, small bits and holes
   dropped, traced with smooth_simplify (Bezier, no corners): the fire recipe (element-vfx-lab-fire-rebuild-lessons.md).
Writes vfx_water_shot_data.js (window.VFX_WATERSHOT): paths in reference px x4, relative to the target centre.
The bullet and the launch ring are drawn by code in vfx_elements.js; their measurements are stored with the data.

Usage: python tools/element_vfx_lab/rebuild_water_shot.py   (under a minute)
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image, ImageSequence
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'lib-fx/_core/formulas'))
from vector.smooth import smooth_simplify  # noqa: E402

REF = ROOT / 'lib-fx/_study/water-shot/reference.gif'
if not REF.exists():  # the same GIF is kept in git under ref/ since 2026-12-18
    REF = ROOT / 'ref/vfx/water-shot/reference.gif'
OUT = Path(__file__).resolve().parent / 'vfx_water_shot_data.js'
FPS = 1000 / 30
FIRST, LAST, REPEAT = 58, 69, 66            # splash drawings of the first repeat, distance between repeats
BG = (74, 100)                               # empty drawings
X0, Y0, X1, Y1, K = 470, 160, 720, 300, 4    # crop (reference px) and enlargement
TARGET, CASTER = (597.2, 223.2), (198.0, 223.2)
LAYERS = ['deep', 'blue', 'light', 'white']
BLUR = {'deep': 6.0, 'blue': 4.0, 'light': 3.5, 'white': 3.0}
MIN_PX = {'deep': 900, 'blue': 400, 'light': 300, 'white': 200}
SMOOTH = dict(sigma=5, corner_deg=135, merge_tol=1.0, min_area=30, close_px=3)


def disk(r):
    return np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r


def load():
    im = Image.open(REF)
    return np.stack([np.asarray(f.convert('RGB')).astype(np.float32) for f in ImageSequence.Iterator(im)])


def up(a, s=1.0):
    a = np.stack([ndi.gaussian_filter(a[Y0:Y1, X0:X1, c], s) for c in range(3)], -1)
    return cv2.resize(a, ((X1 - X0) * K, (Y1 - Y0) * K), interpolation=cv2.INTER_CUBIC)


def masks_of(fr, bgu, f):
    a = up((fr[f] + fr[f + REPEAT] + fr[f + 2 * REPEAT]) / 3)
    d = np.abs(a - bgu).sum(-1)
    lum = a.mean(-1)
    bl = a[..., 2] - (a[..., 0] + a[..., 1]) / 2
    eff = d > 40
    T = {'white': eff & (a.min(-1) > 150) & (lum > 172), 'light': eff & (lum > 135) & (bl > 25),
         'blue': eff & (bl > 55), 'deep': eff & (bl > 12)}
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]] / K
    yy, xx = yy + Y0, xx + X0                              # reference px
    sphere = np.hypot(xx - TARGET[0], yy - TARGET[1]) < 11
    T['white'] &= ~sphere                                  # the sphere's own highlight
    if f <= 61:                                            # bullet tail still on screen (bluish rod on the path)
        tail = (xx < 520) | ((xx < 556) & (yy > 213) & (yy < 235))
        rod = (xx < (578 if f < 60 else 606)) & (yy > 211) & (yy < 237)
        for k in T:
            T[k] &= ~(tail | (rod if k in ('blue', 'deep') else False))
    m = {'white': T['white'], 'light': T['light'] | T['white']}
    m['blue'] = T['blue'] | m['light']
    m['deep'] = ndi.binary_fill_holes(T['deep'] | m['blue'])
    return m


def clean(mask, l):
    mask = ndi.binary_opening(mask, structure=disk(2))
    lab, n = ndi.label(mask)
    if n:
        sz = ndi.sum(mask, lab, range(1, n + 1))
        mask = np.isin(lab, 1 + np.flatnonzero(sz >= MIN_PX[l]))
    lab, n = ndi.label(~mask)
    if n:
        sz = ndi.sum(~mask, lab, range(1, n + 1))
        mask = mask | np.isin(lab, 1 + np.flatnonzero(sz < 3 * MIN_PX[l]))
    return mask


def to_d(segs_list):
    ox, oy = K * (X0 - TARGET[0]), K * (Y0 - TARGET[1])
    out = []
    for segs in segs_list:
        if segs:
            p = lambda q: f'{round(q[0] + ox)},{round(q[1] + oy)}'
            out.append('M' + p(segs[0][0]) + ''.join(f'C{p(s[1])} {p(s[2])} {p(s[3])}' for s in segs) + 'Z')
    return ''.join(out)


def main():
    fr = load()
    bgu = up(np.median(fr[BG[0]:BG[1]], axis=0))
    frames = []
    for f in range(FIRST, LAST + 1):
        m = masks_of(fr, bgu, f)
        H, W = m['blue'].shape
        out = {}
        for i, l in enumerate(LAYERS):
            a = clean(ndi.gaussian_filter(m[l].astype(np.float32), BLUR[l]) > .5, l)
            if a.sum() < 12:
                continue
            cov = cv2.resize(a.astype(np.float32), (W * 2, H * 2), interpolation=cv2.INTER_LINEAR)
            pl, _ = smooth_simplify(cov, ss=2, **SMOOTH)
            if pl:
                out[i] = to_d(pl)
        frames.append(out)
        print('trace', f, sorted(out), flush=True)
    data = {'fps': round(FPS, 3), 'n': len(frames), 'unit': K, 'layers': LAYERS, 'frames': frames,
            # measured on the reference (px, drawings at 30 ms): launch at the caster, bullet head speed, hit
            'shot': {'caster': CASTER, 'target': TARGET, 'launch': 37, 'hit': FIRST, 'speed': 630,
                     'len': [30, 140], 'height': 26}}
    OUT.write_text('// Generated by rebuild_water_shot.py from the water shot reference. Splash paths in reference px x4, '
                   'relative to the target centre.\nwindow.VFX_WATERSHOT = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
