"""Automatic object removal for a folder of RGBA frames: erase the model's own effect pieces that float next to the body.

The video model sometimes draws its own slash crescent, spark or dust beside the character (the `extra objects` gate of
sprite_set.py fails on them). Per frame, in order, the body is the connected piece that overlaps the previous frame's body
(a 6 px dilation, as in analyze.metrics); every other piece is "foreign". A foreign piece is erased when it is

  * a pale, low-colour blob (a white or grey slash crescent, a spark): mean saturation < 0.28 and mean value > 0.62, or
  * tiny (under MIN_KEEP px), or
  * a big neutral white / grey blob anywhere, even touching the body (a crescent that joined the arm), or
  * not a piece of the weapon: its colours are not within 0.18 (hue distance) of the body's own colours is NOT used; a
    coloured foreign piece (the club head in a wide arc, a glove) is kept, because erasing a real weapon is worse than a smear.

So the rule removes what the model added and keeps what belongs to the character. Reports every frame it changed.
WARNING: the neutral-colour rule assumes the character itself has no big white, grey or steel areas; it is switched off automatically when frame 0 has one (pale_seraph, holy_commander, steel blades). Review the result.
Originals are copied once to <dir>.orig (inside .work, not in git). Free, no API call.

  python scripts/sprite_prep/objects.py <frames_dir>            # dry run: which frames and how many pixels
  python scripts/sprite_prep/objects.py <frames_dir> --apply    # erase in place (backup in <dir>.orig)
"""
from __future__ import annotations

import argparse
import colorsys
import pathlib
import shutil
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

MIN_KEEP = 40
PALE_SAT, PALE_VAL = 0.28, 0.62
NEUTRAL_SPREAD, NEUTRAL_MIN, NEUTRAL_AREA = 34, 140, 60   # white / grey slash pieces: R,G,B within 34 of each other, all above 140, at least 60 px


def _pieces(alpha: np.ndarray):
    lab, n = ndi.label(alpha > 24)
    return lab, n


def _is_pale(rgb: np.ndarray, sel: np.ndarray) -> bool:
    px = rgb[sel].astype(np.float32) / 255.0
    if not len(px):
        return True
    mx, mn = px.max(1), px.min(1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    return float(sat.mean()) < PALE_SAT and float(mx.mean()) > PALE_VAL


def _has_neutral_body(files: list[pathlib.Path]) -> bool:
    """True when the FIRST frame already holds a big white / grey area (a pale suit, steel armour, a white mantle): then the colour rule
    would erase real body parts, so only the detached-piece rules run."""
    a = np.array(Image.open(files[0]).convert("RGBA")).astype(np.int16)
    n = (a[..., :3].max(2) - a[..., :3].min(2) < NEUTRAL_SPREAD) & (a[..., :3].min(2) > NEUTRAL_MIN) & (a[..., 3] > 24)
    return int(n.sum()) >= NEUTRAL_AREA


def clean_sequence(files: list[pathlib.Path], apply: bool) -> list[tuple[str, int, int]]:
    changed = []
    use_neutral = not _has_neutral_body(files)
    if not use_neutral:
        print("note: the first frame has a big white / grey area (pale suit, steel, white cloth): the neutral-colour rule is OFF, only detached pieces are erased", file=sys.stderr)
    prev_body = None
    for f in files:
        im = Image.open(f).convert("RGBA")
        a = np.array(im)
        lab, n = _pieces(a[..., 3])
        if n == 0:
            prev_body = None
            continue
        sizes = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
        if prev_body is None:
            body_ids = {int(np.argmax(sizes)) + 1}
        else:
            reach = ndi.binary_dilation(prev_body, iterations=6)
            ids, counts = np.unique(lab[reach & (lab > 0)], return_counts=True)
            body_ids = {int(i) for i in ids[counts > 20]} or {int(np.argmax(sizes)) + 1}
        body = np.isin(lab, list(body_ids))
        erase = np.zeros_like(body)
        for i in range(1, n + 1):
            if i in body_ids:
                continue
            m = lab == i
            if sizes[i - 1] < MIN_KEEP or _is_pale(a[..., :3], m):
                erase |= m
        # a model-drawn crescent often touches the arm or weapon, so it joins the body piece: erase big neutral white/grey blobs by colour too
        rgb = a[..., :3].astype(np.int16)
        neutral = (rgb.max(2) - rgb.min(2) < NEUTRAL_SPREAD) & (rgb.min(2) > NEUTRAL_MIN) & (a[..., 3] > 24)
        nl, nn = ndi.label(neutral)
        if nn and use_neutral:
            ns = ndi.sum(np.ones_like(nl), nl, index=np.arange(1, nn + 1))
            for i in range(1, nn + 1):
                if ns[i - 1] >= NEUTRAL_AREA:
                    erase |= ndi.binary_dilation(nl == i, iterations=3) & (a[..., 3] > 0)
        if erase.any():
            changed.append((f.name, int(erase.sum()), int(body.sum())))
            if apply:
                a[erase, 3] = 0
                Image.fromarray(a).save(f)
        prev_body = body & ~erase
    return changed


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("frames_dir")
    ap.add_argument("--apply", action="store_true")
    a = ap.parse_args()
    d = pathlib.Path(a.frames_dir)
    files = sorted(d.glob("*.png"))
    if not files:
        sys.exit(f"no png frames in {d}")
    if a.apply:
        bak = d.with_name(d.name + ".orig")
        if not bak.exists():
            shutil.copytree(d, bak)
    ch = clean_sequence(files, a.apply)
    for name, e, b in ch:
        print(f"{name}: erased {e} px (body {b} px)")
    print(f"{len(ch)} of {len(files)} frames {'cleaned' if a.apply else 'would change'}")


if __name__ == "__main__":
    main()
