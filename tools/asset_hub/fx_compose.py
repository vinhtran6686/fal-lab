"""Asset Hub: put a lib-fx effect on a character's animation, frame for frame.

The effect is rendered by lib-fx/build.py in variant mode (--out; the library and catalog.json do not change) at the
sheet's fps, then pasted on canvases the size of the body cell:
  old effects (VARIANTS):  --s, --mirror, --pal; the frame's anchor_2x goes on the chosen point (x, y); one layer, front or back
  fxkit effects (kit):      --from x,y --to tx,ty --seed --pal --s --split; each frame goes on its `origin`; back AND front layers
Body frame i shows effect frame i - start. Output (same layout as holy_commander frames/fx/levelup):
  <out>/<layer>/frames/@2x|@1x/<kind>_<id>_fx_<name>_<layer>_NN.png, fx.json, preview_with_body.gif, preview_fx_only.gif
preview -> <asset>/.work/hub_fx/<name>/ ; save -> <asset>/frames/fx/<name>/ + meta.json "fx" + recipe source/fx/hub_<name>.json
"""
from __future__ import annotations

import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIBFX = ROOT / "lib-fx"
PREVIEW_BG = (200, 200, 190, 255)
NAME = re.compile(r"^[a-z0-9_]{1,40}$")


def palettes() -> list[str]:
    sys.path.insert(0, str(LIBFX / "_core" / "formulas" / "draw"))
    import palettes as p   # noqa: E402
    return list(p.PALETTES)


def _body(asset: pathlib.Path, sheet: str) -> tuple[list[pathlib.Path], float, dict]:
    d = asset / "frames" / sheet
    f2 = sorted((d / "frames" / "@2x").glob("*.png"))
    if not f2:
        raise ValueError(f"sheet {sheet} không có frames/@2x")
    meta = json.loads((asset / "meta.json").read_text(encoding="utf-8")) if (asset / "meta.json").exists() else {}
    state = meta.get("states", {}).get(sheet, {})
    return f2, float(state.get("fps") or 15), meta


def _build(p: dict, fps: float, out: pathlib.Path, kit: bool) -> dict:
    args = [sys.executable, str(LIBFX / "build.py"), p["effect"], "--fps", f"{fps:g}", "--s", f"{float(p.get('scale', 1)):g}",
            "--out", str(out)]
    if p.get("pal"):
        args += ["--pal", p["pal"]]
    if kit:
        args += ["--from", f"{round(p['x'])},{round(p['y'])}", "--to", f"{round(p['tx'])},{round(p['ty'])}",
                 "--seed", str(int(p.get("seed", 0))), "--split"]
    elif p.get("mirror"):
        args += ["--mirror"]
    env = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}
    r = subprocess.run(args, cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace",
                       timeout=600)
    if r.returncode != 0 or not (out / "meta.json").exists():
        raise ValueError("build.py lỗi: " + " ".join((r.stdout + r.stderr).strip().splitlines()[-4:]))
    return json.loads((out / "meta.json").read_text(encoding="utf-8"))


def compose(asset: pathlib.Path, p: dict, save: bool) -> dict:
    """p: sheet, effect, name, x, y (feet-cell px @2x), tx, ty (fxkit aim), scale, start, layer (front|back, old effects),
    mirror, pal, seed."""
    name = p.get("name", "")
    if not NAME.match(name):
        raise ValueError("tên fx chỉ gồm chữ thường, số, gạch dưới")
    catalog = json.loads((LIBFX / "catalog.json").read_text(encoding="utf-8"))
    if p.get("effect") not in catalog:
        raise ValueError("không có effect này trong lib-fx")
    kit = bool(catalog[p["effect"]].get("kit"))
    body, fps, meta = _body(asset, p["sheet"])
    cell = Image.open(body[0]).size
    work = asset / ".work" / "hub_fx" / name
    if work.exists():
        shutil.rmtree(work)
    fx = _build(p, fps, work / "build", kit)
    n = int(fx["frames"])

    def layer_frames(layer: str) -> list[Image.Image]:
        sub = f"{layer}/@2x" if kit else "frames/@2x"
        return [Image.open(f).convert("RGBA") for f in sorted((work / "build" / sub).glob("*.png"))]

    if kit:
        ox, oy = fx["origin"]
        srcs = {"back": layer_frames("back"), "front": layer_frames("front")}
    else:
        ax, ay = fx["anchor_2x"]
        ox, oy = round(p["x"] - ax), round(p["y"] - ay)
        srcs = {p.get("layer", "front"): layer_frames("")}
    start = int(p.get("start", 0))
    out = (asset / "frames" / "fx" / name) if save else (work / "out")
    if save and out.exists():   # the server moves an old layer to the trash first (overwrite: true)
        raise ValueError(f"đã có frames/fx/{name}")
    kind = meta.get("kind", "hero")
    stacks = {k: [] for k in srcs}
    for i in range(len(body)):
        j = i - start
        for layer, frames in srcs.items():
            c = Image.new("RGBA", cell, (0, 0, 0, 0))
            if 0 <= j < len(frames):
                c.paste(frames[j], (ox, oy), frames[j])
            stacks[layer].append(c)
    layers = []
    for layer, cells in stacks.items():
        if not any(c.getbbox() for c in cells):
            continue
        d2, d1 = out / layer / "frames" / "@2x", out / layer / "frames" / "@1x"
        d2.mkdir(parents=True, exist_ok=True)
        d1.mkdir(parents=True, exist_ok=True)
        stem = f"{kind}_{asset.name}_fx_{name}_{layer}"
        for k, c in enumerate(cells):
            c.save(d2 / f"{stem}_{k + 1:02d}.png")
            c.resize((cell[0] // 2, cell[1] // 2), Image.LANCZOS).save(d1 / f"{stem}_{k + 1:02d}.png")
        layers.append({"id": layer, "z": "behind the body" if layer == "back" else "in front of the body",
                       "files": f"frames/fx/{name}/{layer}/frames/@2x/{stem}_NN.png (also @1x)"})
    if not layers:
        raise ValueError("effect nằm ngoài khung hình: đổi vị trí hoặc khung bắt đầu")
    with_body, fx_only = [], []
    (out / "with_body").mkdir(parents=True, exist_ok=True)
    for i, b in enumerate(body):
        c = Image.new("RGBA", cell, PREVIEW_BG)
        f = Image.new("RGBA", cell, PREVIEW_BG)
        if "back" in stacks:
            c.alpha_composite(stacks["back"][i])
            f.alpha_composite(stacks["back"][i])
        c.alpha_composite(Image.open(b).convert("RGBA"))
        if "front" in stacks:
            c.alpha_composite(stacks["front"][i])
            f.alpha_composite(stacks["front"][i])
        c.save(out / "with_body" / f"{i + 1:02d}.png")
        with_body.append(c.convert("P"))
        fx_only.append(f.convert("P"))
    dur = round(1000 / fps)
    with_body[0].save(out / "preview_with_body.gif", save_all=True, append_images=with_body[1:], duration=dur, loop=0)
    fx_only[0].save(out / "preview_fx_only.gif", save_all=True, append_images=fx_only[1:], duration=dur, loop=0)
    rel = lambda q: q.resolve().relative_to(ROOT).as_posix()   # noqa: E731
    result = {"frames": [rel(q) for q in sorted((out / "with_body").glob("*.png"))], "fps": fps, "fx_frames": n,
              "kit": kit, "layers": [l["id"] for l in layers]}
    if not save:
        return result
    shutil.rmtree(out / "with_body")
    result["frames"] = []
    recipe = {k: p[k] for k in ("sheet", "effect", "name", "x", "y", "tx", "ty", "scale", "start", "layer", "mirror", "pal", "seed") if k in p}
    (asset / "source" / "fx").mkdir(parents=True, exist_ok=True)
    (asset / "source" / "fx" / f"hub_{name}.json").write_text(json.dumps(recipe, ensure_ascii=False, indent=1), encoding="utf-8")
    pivot = meta.get("pivot", [0.5, 0.88])
    (out / "fx.json").write_text(json.dumps({
        "state": p["sheet"], "fx": name, "source": f"lib-fx {p['effect']} via Asset Hub (recipe source/fx/hub_{name}.json)",
        "frames": len(body), "fps": fps, "loop": False, "blend": "normal (straight alpha)",
        "size_2x": list(cell), "size_1x": [cell[0] // 2, cell[1] // 2],
        "pivot_2x": [round(cell[0] * pivot[0]), round(cell[1] * pivot[1])],
        "note": f"same canvas as frames/{p['sheet']}; frame n goes with body frame n of that state",
        "layers": layers,
        "previews": {"fx_only_gif": f"frames/fx/{name}/preview_fx_only.gif", "with_body_gif": f"frames/fx/{name}/preview_with_body.gif"},
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    meta.setdefault("fx", {})[name] = f"frames/fx/{name}/fx.json"
    (asset / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    shutil.rmtree(work, ignore_errors=True)
    result["saved"] = f"frames/fx/{name}"
    return result
