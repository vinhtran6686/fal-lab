"""Rebuild of the user's wind references (ref/vfx/wind-refs/, 2026-12-19) as smooth nested vector layers.

Same recipe as the approved fire and the swirl of "Gió A" (element-vfx-lab-fire-rebuild-lessons.md §0): every pixel is
classed into the flat tones of the drawing, the tones are nested (the darker tone holds the lighter one, so between two
tones there is one edge only), blurred, cut at 0.5, small bits and holes dropped, traced with smooth_simplify (Bezier).
Only the shapes are taken; the lab gives them wind colours and animates them.

1. energy-smoke-blue.jpg: a sheet of six still pieces (two rings, a streak, a side blast, ground flames, a ground burst),
   each an energy shape of four tones (deep, blue, cyan, core) over grey smoke of two tones (shade, light). The smoke
   is filled in under the energy where the energy sits inside it, so no hole shows when the energy moves.
2. dust-gust-sheet.jpg (four drawings of a dust gust) is not traced: its drawings are motion-blurred, so the jagged
   shards come out as lumps. "Gió D" draws the gust in code in the same look instead (element-vfx-lab-guide.md §2.18).
Writes vfx_wind_refs_data.js (window.VFX_WINDREFS): paths in reference px, relative to each piece's anchor.

Usage: python tools/element_vfx_lab/rebuild_wind_refs.py   (about a minute)
"""
import json, sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'lib-fx/_core/formulas'))
from vector.smooth import smooth_simplify  # noqa: E402

REF = ROOT / 'ref/vfx/wind-refs'
OUT = Path(__file__).resolve().parent / 'vfx_wind_refs_data.js'
UP = 3   # the sheets are small jpgs: classify and trace at 3x so the edges come out smooth
# pieces of the blue sheet: crop box (x0, y0, x1, y1) and anchor, in sheet px
PIECES = {
    'ringL': ((62, 10, 262, 172), (160, 92)),
    'streak': ((222, 28, 515, 142), (440, 118)),
    'ringR': ((512, 12, 728, 152), (618, 86)),
    'blast': ((20, 160, 252, 342), (60, 250)),
    'ground': ((222, 162, 492, 332), (352, 326)),
    'burst': ((488, 158, 730, 338), (608, 330)),
}
# parts left out (sheet px): the thin crackle above the streak reads as loose arrowheads once the piece is squashed,
# and the left edge of the streak's box catches the right rim of the ring next to it
DROP = {'streak': [(405, 28, 515, 66), (222, 28, 262, 112)]}
E_LAYERS = ['s0', 's1', 'e0', 'e1', 'e2', 'e3']
SMOOTH = dict(sigma=5, corner_deg=135, merge_tol=1.0, min_area=30, close_px=2)
BLUR = 2.2 * UP / 2


def disk(r):
    return np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r


def clean(mask, min_px):
    mask = ndi.binary_opening(mask, structure=disk(2))
    lab, n = ndi.label(mask)
    if n:
        sz = ndi.sum(mask, lab, range(1, n + 1))
        mask = np.isin(lab, 1 + np.flatnonzero(sz >= min_px))
    lab, n = ndi.label(~mask)
    if n:
        sz = ndi.sum(~mask, lab, range(1, n + 1))
        mask = mask | np.isin(lab, 1 + np.flatnonzero(sz < 2 * min_px))
    return mask


def trace(mask, ax, ay):
    m = clean(ndi.gaussian_filter(mask.astype(np.float32), BLUR) > .5, 40 * UP)
    if m.sum() < 30:
        return ''
    H, W = m.shape
    cov = cv2.resize(m.astype(np.float32), (W * 2, H * 2), interpolation=cv2.INTER_LINEAR)
    pl, _ = smooth_simplify(cov, ss=2, **SMOOTH)
    d = []
    for segs in pl:
        if segs:
            p = lambda q: f'{(q[0] / UP - ax):.1f},{(q[1] / UP - ay):.1f}'.replace('.0,', ',').replace('.0', '')
            d.append('M' + p(segs[0][0]) + ''.join(f'C{p(s[1])} {p(s[2])} {p(s[3])}' for s in segs) + 'Z')
    return ''.join(d)


def up(a):
    return cv2.resize(a, (a.shape[1] * UP, a.shape[0] * UP), interpolation=cv2.INTER_CUBIC).astype(np.float32)


def energy_masks(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    en = (b > 150) & (b - r > 80)
    grey = (np.abs(r - g) < 16) & (b - r < 42) & (r > 52) & (r < 135)
    m = {'e0': en, 'e1': en & (g > 110), 'e2': en & (g > 200), 'e3': en & (g > 242)}
    m['e2'] |= m['e3']; m['e1'] |= m['e2']
    smoke = ndi.binary_closing(grey, structure=disk(3 * UP))
    smoke |= en & ndi.binary_dilation(grey, structure=disk(6 * UP))
    m['s0'] = smoke
    m['s1'] = smoke & ~en & (r >= 86) | (grey & (r >= 86))
    return m


def main():
    data = {'pieces': {}}
    sheet = np.asarray(Image.open(REF / 'energy-smoke-blue.jpg').convert('RGB')).astype(np.float32)
    for name, ((x0, y0, x1, y1), (ax, ay)) in PIECES.items():
        a = up(sheet[y0:y1, x0:x1])
        m = energy_masks(a)
        for (bx0, by0, bx1, by1) in DROP.get(name, []):
            for l in E_LAYERS:
                m[l][(by0 - y0) * UP:(by1 - y0) * UP, (bx0 - x0) * UP:(bx1 - x0) * UP] = False
        out = {}
        for l in E_LAYERS:
            d = trace(m[l], ax - x0, ay - y0)
            if d:
                out[l] = d
        data['pieces'][name] = {'box': [x0 - ax, y0 - ay, x1 - ax, y1 - ay], 'layers': out}
        print('piece', name, sorted(out), flush=True)
    data['elayers'] = E_LAYERS
    OUT.write_text('// Generated by rebuild_wind_refs.py from ref/vfx/wind-refs/energy-smoke-blue.jpg. '
                   'Paths in reference px, relative to each anchor.\nwindow.VFX_WINDREFS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
