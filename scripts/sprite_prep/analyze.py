"""Frame checks: flag suspicious frames of one hero in one clip, score the seam of a loop, pick frames automatically.

Every frame is split into the BODY (the connected piece that overlaps the previous frame's body; the biggest piece for frame 0) and
FOREIGN pieces (everything else of >= 30 px: a slash crescent the model drew, a loose arrow, a neighbour's weapon, a flying part).
Flags are measured against the neighbouring frames, not against frame 0 or the clip median (those mislead when frame 0 already holds a
big bow or shield, or when the pose changes a lot, like a fall):
  edge     the silhouette touches the window edge (cut off, or a neighbour's part reached in)
  foreign  foreign pieces are >= 12% of the body (and >= 80 px): an effect, a loose object, a neighbour's part
  jump     the body area changed by more than 30% against the previous frame (a pose pop, or a part that appeared / vanished)
  spike    the opaque area is > 1.35 x the median of the 12 neighbouring frames
  pink     at least max(40, neighbour median) more magenta-tinted opaque pixels than the neighbours' median: key leftover, smear, a pink effect
  empty    nothing left
"""
from __future__ import annotations

import numpy as np
from PIL import Image
from scipy import ndimage

from .edits import render
from .workspace import Workspace

ALPHA = 24
EIGHT = np.ones((3, 3))


def metrics(img: np.ndarray, prev_body: np.ndarray | None = None) -> dict:
    """Area, box, pink count and the body / foreign split of one frame. Returns the body mask under "_body" (for the next frame)."""
    a = img[..., 3]
    al = a > ALPHA
    solid = a > 127
    area = int(solid.sum())
    if not al.any():
        return {"area": 0, "box": None, "pink": 0, "body": 0, "foreign": 0, "_body": None}
    ys, xs = np.nonzero(al.any(axis=1))[0], np.nonzero(al.any(axis=0))[0]
    r, g, b = (img[..., i].astype(int) for i in range(3))
    pink = int((solid & (np.minimum(r, b) - g > 45) & (r > 150)).sum())
    lab, cnt = ndimage.label(al, structure=EIGHT)
    sizes = np.asarray(ndimage.sum(al, lab, range(1, cnt + 1)))
    big = [i + 1 for i, z in enumerate(sizes) if z >= 30] or [int(np.argmax(sizes)) + 1]
    body_id = max(big, key=lambda i: sizes[i - 1])
    if prev_body is not None and prev_body.any():
        near = ndimage.binary_dilation(prev_body, iterations=6)      # the body moves a few pixels between two frames
        ov = {i: int((near & (lab == i)).sum()) for i in big}
        if max(ov.values()) > 0:
            body_id = max(ov, key=ov.get)
    body = lab == body_id
    body_area = int((body & solid).sum())
    foreign = int(sum((((lab == i) & solid).sum()) for i in big if i != body_id))
    return {"area": area, "box": [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1], "pink": pink,
            "body": body_area, "foreign": foreign, "_body": body}


def frame_metrics(ws: Workspace, clip: str, hero: str) -> list[dict]:
    info = ws.split_info(clip, hero)
    edits = ws.edits(hero, clip)
    ms, prev = [], None
    for f in range(info["frames"]):
        m = metrics(render(ws, clip, hero, f, edits), prev)
        prev = m.pop("_body") if m["area"] else prev
        ms.append(m)
    return ms


def _nbr_median(vals: list[float], f: int, k: int = 6) -> float:
    nb = [vals[i] for i in range(max(0, f - k), min(len(vals), f + k + 1)) if i != f and vals[i]]
    return float(np.median(nb)) if nb else float(vals[f])


def clip_flags(ws: Workspace, clip: str, hero: str) -> list[dict]:
    info = ws.split_info(clip, hero)
    if not info:
        return []
    return flags_from(frame_metrics(ws, clip, hero), info["window"])


def flags_from(ms: list[dict], window) -> list[dict]:
    w, h = window
    areas, pinks = [m["area"] for m in ms], [m["pink"] for m in ms]
    out = []
    for f, m in enumerate(ms):
        fl = []
        if not m["box"]:
            fl.append("empty")
        else:
            x0, y0, x1, y1 = m["box"]
            if x0 <= 1 or y0 <= 1 or x1 >= w - 1 or y1 >= h - 1:
                fl.append("edge")
            if m["foreign"] >= 80 and m["foreign"] >= 0.12 * max(1, m["body"]):
                fl.append("foreign")
            if f > 0 and ms[f - 1]["body"] and abs(m["body"] - ms[f - 1]["body"]) > 0.30 * ms[f - 1]["body"]:
                fl.append("jump")
            if m["area"] > 1.35 * _nbr_median(areas, f):
                fl.append("spike")
            pm = _nbr_median(pinks, f)
            if m["pink"] - pm >= max(40, pm):
                fl.append("pink")
        med = _nbr_median(areas, f)
        out.append({"f": f, "flags": fl, "area": m["area"], "ratio": round(m["area"] / med, 2) if med else 0, "box": m["box"],
                    "body": m["body"], "foreign_ratio": round(m["foreign"] / m["body"], 2) if m["body"] else 0})
    return out


def _small(img: np.ndarray, crop) -> np.ndarray:
    x0, y0, x1, y1 = crop
    im = Image.fromarray(img[y0:y1, x0:x1], "RGBA").resize((64, 64), Image.BILINEAR)
    a = np.asarray(im).astype(np.float32) / 255.0
    return np.concatenate([a[..., :3] * a[..., 3:4], a[..., 3:4]], axis=2)


def seam(ws: Workspace, hero: str, items: list[tuple[str, int]]) -> dict:
    """items = the loop's frames in order (clip, source frame). Score the jump last -> first (0 = identical) and
    suggest the end frame (among the kept frames of the last clip after the middle) whose image is closest to the first."""
    if len(items) < 3:
        return {"score": None}
    crops = {}

    def sm(c, f):
        if c not in crops:
            crops[c] = ws.split_info(c, hero)["crop"]
        return _small(render(ws, c, hero, f), crops[c])

    first = sm(*items[0])
    d = lambda x: float(np.abs(x - first).mean())
    score = d(sm(*items[-1]))
    typical = float(np.mean([np.abs(sm(*items[i + 1]) - sm(*items[i])).mean() for i in range(min(len(items) - 1, 12))]))
    best, best_d = len(items) - 1, score
    for i in range(len(items) // 2, len(items)):
        di = d(sm(*items[i]))
        if di < best_d:
            best, best_d = i, di
    # frame `best` looks like the first one, so the loop should end just before it (the first frame takes its place)
    end = best - 1 if best_d < score and best > len(items) // 2 else len(items) - 1
    return {"score": round(score, 4), "typical_step": round(typical, 4), "ok": score <= 1.5 * typical,
            "closest_index": best, "suggest_end_index": end, "suggest_score": round(best_d, 4)}


# ---------------------------------------------------------------------------------------------------------- automatic frame choice
# (frames, total ms) of a finished sheet, from fal-image/classes/hero.md section 6; other actions (skills) use the default.
TARGETS = {"run": (6, 200), "walk": (6, 300), "attack": (22, 750), "shoot": (22, 750), "death": (9, 300), "default": (30, 1000)}
BAD = {"edge", "foreign", "jump", "spike", "pink", "empty"}


def _kind(action: str) -> str:
    a = action.lower()
    for k in ("run", "walk", "attack", "shoot", "death"):
        if a.startswith(k):
            return k
    return "default"


def _sample_equal_motion(cand: list[int], dist, n: int) -> list[int]:
    """n frames out of `cand` (sorted frame numbers), first and last included, spaced by equal amounts of motion between consecutive candidates."""
    if len(cand) <= 2:
        return list(cand)
    n = max(2, min(n, len(cand)))
    cum = np.concatenate([[0.0], np.cumsum([dist(cand[j], cand[j + 1]) for j in range(len(cand) - 1)])]) + np.arange(len(cand)) * 1e-6  # tiny ramp: strictly increasing
    return sorted({cand[int(np.argmin(np.abs(cum - cum[-1] * k / (n - 1))))] for k in range(n)})


def auto_seq(ws: Workspace, hero: str, action: str, clip: str | None = None, frames: int | None = None, total_ms: int | None = None) -> dict:
    """A first sequence for one action, written by code from the frames of one take; the user edits it in the grid afterwards.

    run / walk (loop): the cycle (start, length) whose end looks most like its start; frames spaced by equal motion inside it; says so when no cycle closes.
    one-shot: trim the still head and the still tail, keep the first and last frame, space the frames by equal motion, swap a flagged frame for the
    nearest clean one (listed in `notes` when none is close), the hit = the frame after the biggest change (attack / shoot / skills).
    ms: spread by phase (the hit frame stays longer, the last frame holds) so the total matches the target of the class table."""
    a = ws.action(hero, action)
    clip = clip or a.get("pick") or a["takes"][0]
    info = ws.split_info(clip, hero)
    if not info:
        raise ValueError(f"{clip} is not split for {hero}")
    n = info["frames"]
    edits = ws.edits(hero, clip)
    crop = info["crop"]
    sm, ms, prev = [], [], None
    for f in range(n):                                   # motion is measured on the BODY only: a drawn effect or a loose object must not count as movement
        img = render(ws, clip, hero, f, edits)
        m = metrics(img, prev)
        body = m.pop("_body")
        prev = body if body is not None else prev
        ms.append(m)
        sm.append(_small(img if body is None else np.where(body[..., None], img, 0).astype(np.uint8), crop))
    fl = {r["f"]: r["flags"] for r in flags_from(ms, info["window"])}
    clean = [f for f in range(n) if not (BAD & set(fl.get(f, [])))]
    dist = lambda i, j: float(np.abs(sm[j] - sm[i]).mean())
    d = np.array([dist(i, i + 1) for i in range(n - 1)] + [0.0])
    kind = _kind(action)
    nf, tms = TARGETS[kind]
    nf, tms = frames or nf, total_ms or tms
    loop = bool(a.get("loop")) or kind in ("run", "walk")
    notes = []
    thr = 0.25 * float(np.percentile(d[:-1], 75)) if n > 2 else 0
    act = [i for i in range(n - 1) if d[i] > thr]
    lo, hi = (max(0, act[0] - 1), min(n - 1, act[-1] + 1)) if act else (0, n - 1)
    if lo or hi < n - 1:
        notes.append(f"bỏ đầu đứng yên (khung 0-{lo - 1})" if lo else "")
        notes.append(f"bỏ đuôi đứng yên (khung {hi + 1}-{n - 1})" if hi < n - 1 else "")
    keep = []
    if loop:
        typical = float(np.mean(d[lo:hi])) if hi > lo else 1.0
        cands = [(dist(s0, s0 + L), s0, L) for L in range(8, min(60, hi - lo) + 1) for s0 in range(lo, hi - L + 1) if s0 in clean]
        best = None
        if cands:
            top = min(c[0] for c in cands)
            best = min((c for c in cands if c[0] <= max(top * 1.6, 0.35 * typical)), key=lambda c: (c[2], c[0]))     # the shortest cycle that still closes
        if best is None:
            keep, loop_ok, seam = _sample_equal_motion([f for f in clean if lo <= f <= hi] or list(range(lo, hi + 1)), dist, nf), False, None
            notes.append("clip quá ngắn để tìm chu kỳ")
        else:
            seam, s0, L = best
            loop_ok = seam <= 1.5 * typical
            keep = _sample_equal_motion([f for f in clean if s0 <= f <= s0 + L - 1] or list(range(s0, s0 + L)), dist, nf)        # the frame after the last kept one is ~ the first: the loop closes
            notes.append(f"chu kỳ {L} khung từ khung {s0}; chỗ nối {seam:.3f} (bước thường {typical:.3f}) " + ("mượt" if loop_ok else "KHÔNG có vòng lặp rõ: clip chỉ lắc tại chỗ hoặc không tuần hoàn"))
    else:
        cand = [f for f in clean if lo <= f <= hi]
        skipped = [f for f in range(lo, hi + 1) if f not in cand]
        if len(cand) < 2:
            cand = list(range(lo, hi + 1)); notes.append("gần như mọi khung đều nghi ngờ: cần dọn")
        keep = _sample_equal_motion(cand, dist, nf)
        if skipped:
            gaps = [f for f in skipped if lo < f < hi]
            notes.append(f"bỏ {len(skipped)} khung nghi ngờ trong đoạn chuyển động ({min(skipped)}-{max(skipped)}): vật lạ hoặc hiệu ứng; dọn chúng trong lưới nếu cần giữ nhịp" if gaps else "")
    hit = None
    if kind in ("attack", "shoot", "default") and len(keep) > 2:
        win = np.arange(lo, hi)
        peak = int(win[int(np.argmax(d[lo:hi]))]) + 1
        hit = int(np.argmin([abs(f - peak) for f in keep]))
    w = np.ones(len(keep))
    if hit is not None:
        w[hit] = 2.5
    if not loop:
        w[-1] = 3.0
    ms = [max(16, int(round(tms * x / w.sum()))) for x in w]
    ms[-1] += tms - sum(ms)
    seq = {"loop": loop, "segments": [{"clip": clip, "keep": [int(f) for f in keep], "ms": ms, "dx": 0, "dy": 0}], "hit": {"seg": 0, "k": hit} if hit is not None else None}
    return {"seq": seq, "notes": [x for x in notes if x], "window": [int(lo), int(hi)], "loop_ok": loop_ok if loop else None}
