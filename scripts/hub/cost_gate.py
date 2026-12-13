"""Estimate what a shell command will spend on fal.ai, without running it (Asset Hub cost gate, no model call).

  python scripts/hub/cost_gate.py "<command>"      prints {"paid", "usd", "items", "quality", "note"} as JSON

Used by the Asset Hub to show the price of a Bash command before it runs and to open an approval for it. It is only
the early estimate: the money is held back by the paid scripts themselves (scripts/hub/charge.py asks the Hub right
before each paid request), so a loop or an inline script that this parser cannot read still cannot spend unseen.

  gen_image.py           n x estimate_cost(model, quality, size)        (prompt tokens left out: a few tenths of a cent)
  fal_video.py video     model rate x duration (models.json)
  sprite_set.py run      clips x takes x rate, from the plan when it can be read, else unknown
  text2motion.py         seeds x model price
A command naming fal_client, fal-ai/, minimax/ or running a *.run.py is a direct fal call: paid, price unknown.
--help, --dry-run, fal_video.py models / fetch and every other command cost nothing. A loop (for, while, xargs) or
several paid calls in one command make the total unknown (usd null): the Hub then always asks.
"""
from __future__ import annotations

import json
import pathlib
import re
import shlex
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))

PAID = {"gen_image.py": "image", "fal_video.py": "video", "sprite_set.py": "set", "text2motion.py": "motion"}
LOOP = re.compile(r"(^|[\s;&|(])(for|while|until|xargs|parallel)\b")
FREE_FLAGS = {"--help", "-h", "--dry-run"}


def _words(command: str) -> list[str]:
    try:
        return shlex.split(command, posix=True)
    except ValueError:
        return command.split()


def _opt(words: list[str], name: str, default=None):
    for i, w in enumerate(words):
        if w == name and i + 1 < len(words):
            return words[i + 1]
        if w.startswith(name + "="):
            return w.split("=", 1)[1]
    return default


def _segments(words: list[str]) -> list[list[str]]:
    """Split a command line at shell separators into simple commands."""
    out, cur = [], []
    for w in words:
        if w in ("&&", "||", ";", "|", "&"):
            out.append(cur)
            cur = []
        else:
            cur.append(w)
    out.append(cur)
    return [s for s in out if s]


def _image(seg: list[str]) -> tuple[float, str]:
    import gen_image as g
    model = _opt(seg, "--model", "gpt-image-2")
    quality = _opt(seg, "--quality", "low")
    size = _opt(seg, "--size", "1024x1024")
    n = int(_opt(seg, "--n", "1"))
    unit = g.estimate_cost(model, quality, size, "")
    return unit * n, quality


def _video(seg: list[str]) -> float | None:
    import fal_video as v
    key, spec = v.pick_model(_opt(seg, "--model"), v.load_models())
    duration = float(_opt(seg, "--duration", "5"))
    res = _opt(seg, "--resolution", "480p")
    seconds, _ = v.snap_duration(duration, spec)
    resolution = spec["resolution"]["map"].get(res) if "resolution" in spec else None
    return spec["usd_per_s"][v.price_key(spec, resolution)] * seconds


def _set(seg: list[str]) -> float | None:
    plan = _opt(seg, "--plan")
    if not plan or not pathlib.Path(plan).exists():
        return None
    try:
        p = json.loads(pathlib.Path(plan).read_text(encoding="utf-8"))
        clips = len(p.get("actions") or p.get("clips") or [])
        takes = int(p.get("max_takes") or p.get("maxTakes") or 1)
        per = float(p.get("estimate_usd_per_clip") or p.get("estimateUsdPerClip") or 0) or None
        return clips * takes * per if clips and per else None
    except (ValueError, OSError):
        return None


def _motion(seg: list[str]) -> float | None:
    sys.path.insert(0, str(ROOT / "scripts" / "motion_proxy"))
    import text2motion as t
    spec = t.MODELS.get(_opt(seg, "--model", "fast"), {})
    seeds = [w for w in seg[seg.index("--seeds") + 1:] if not w.startswith("--")] if "--seeds" in seg else ["1"]
    return spec.get("usd") * len(seeds) if spec.get("usd") is not None else None


DIRECT = re.compile(r"fal_client|fal-ai/|minimax/|\.run\.py|queue\.fal\.run|fal\.run/")


def estimate(command: str) -> dict:
    if DIRECT.search(command):   # a direct fal call (reference-to-video, an inline script): price unknown, always a card
        return {"paid": True, "usd": None, "items": [{"script": "direct", "usd": None}], "quality": None,
                "note": "gọi fal.ai trực tiếp (không qua gen_image / fal_video): không ước được giá"}
    words = _words(command)
    items, total, unknown, quality = [], 0.0, False, "low"
    for seg in _segments(words):
        script = next((PAID[pathlib.Path(w).name] for w in seg if pathlib.Path(w).name in PAID), None)
        if not script or FREE_FLAGS & set(seg):
            continue
        if script == "video" and not ("video" in seg):
            continue   # models, fetch
        if script == "set" and "run" not in seg:
            continue   # plan, review, accept: no clip is generated
        try:
            if script == "image":
                usd, quality = _image(seg)
            elif script == "video":
                usd = _video(seg)
            elif script == "set":
                usd = _set(seg)
            else:
                usd = _motion(seg)
        except Exception:   # noqa: BLE001 - an unreadable call is an unknown price, never a crash
            usd = None
        items.append({"script": script, "usd": None if usd is None else round(usd, 4)})
        if usd is None:
            unknown = True
        else:
            total += usd
    if not items:
        return {"paid": False, "usd": 0.0, "items": [], "quality": None, "note": ""}
    note = ""
    if LOOP.search(command):
        unknown, note = True, "lệnh có vòng lặp: không biết chạy bao nhiêu lần"
    elif len(items) > 1:
        note = f"{len(items)} lệnh trả phí trong một dòng"
    return {"paid": True, "usd": None if unknown else round(total, 4), "items": items, "quality": quality, "note": note}


if __name__ == "__main__":
    print(json.dumps(estimate(" ".join(sys.argv[1:])), ensure_ascii=False))
