"""Asset Hub: hand-repair the frames of one exported sheet (erase pixels, drop broken frames), then rebuild @1x,
sheet.png and preview.gif the way video_to_sheet.py / puppet.py write them.

Only for sheets the Frame Tuner does not own: a sheet whose meta.json state has `prep` comes from a sprite_prep
sequence, and the next Frame Tuner export would overwrite a pixel edit made here; those are edited in the Frame Tuner
(Clean tab = erase, Sequence tab = drop frames). The first save copies the original frames to
<asset>/.work/hub_edits/<sheet>/ so "Khôi phục bản gốc" can put them back.
"""
from __future__ import annotations

import base64
import io
import json
import pathlib
import re
import shutil

from PIL import Image

PREVIEW_BG = (200, 200, 190, 255)   # video_to_sheet.py preview background
NUM = re.compile(r"^(.*?)(\d+)\.png$")


def _meta(asset: pathlib.Path) -> dict:
    p = asset / "meta.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def _save_meta(asset: pathlib.Path, meta: dict) -> None:
    (asset / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")


def frames(d: pathlib.Path, scale: str) -> list[pathlib.Path]:
    return sorted((d / "frames" / scale).glob("*.png"))


def linked_fx(asset: pathlib.Path, sheet: str) -> list[str]:
    """fx layers matched frame for frame to this sheet (fx.json "state" == sheet)."""
    out = []
    for f in sorted((asset / "frames" / "fx").glob("*/fx.json")):
        try:
            if json.loads(f.read_text(encoding="utf-8")).get("state") == sheet:
                out.append(f.parent.name)
        except ValueError:
            pass
    return out


def backup_dir(asset: pathlib.Path, sheet: str) -> pathlib.Path:
    return asset / ".work" / "hub_edits" / sheet


def info(asset: pathlib.Path, sheet: str) -> dict:
    d = asset / "frames" / sheet
    state = _meta(asset).get("states", {}).get(sheet, {})
    f2, f1 = frames(d, "@2x"), frames(d, "@1x")
    reason = ""
    if state.get("prep"):
        reason = "sheet này xuất từ Frame Tuner (sprite_prep): sửa trong Frame Tuner, nếu không lần xuất sau sẽ ghi đè"
    elif not f2:
        reason = "thư mục không có frames/@2x: không sửa được ở đây"
    return {"sheet": sheet, "frames_2x": [p.as_posix() for p in f2], "count": len(f2), "has_1x": bool(f1),
            "fps": state.get("fps") or 15, "hit": state.get("hit_frame"), "loop": state.get("loop"),
            "prep": bool(state.get("prep")), "fx": linked_fx(asset, sheet), "editable": not reason, "reason": reason,
            "backup": backup_dir(asset, sheet).is_dir(),
            "stale_manifest": (asset / "frames" / "export_manifest.json").exists()}


def _rebuild(d: pathlib.Path, fps: float) -> None:
    cells = [Image.open(p).convert("RGBA") for p in frames(d, "@2x")]
    if not cells:
        return
    w, h = cells[0].size
    strip = Image.new("RGBA", (w * len(cells), h), (0, 0, 0, 0))
    for n, c in enumerate(cells):
        strip.paste(c, (n * w, 0))
    strip.save(d / "sheet.png")
    prev = [Image.alpha_composite(Image.new("RGBA", c.size, PREVIEW_BG), c).convert("P") for c in cells]
    prev[0].save(d / "preview.gif", save_all=True, append_images=prev[1:], duration=round(1000 / fps), loop=0)


def _renumber(files: list[pathlib.Path]) -> None:
    """Rename the kept files to _01.._NN in order (two passes, so no name is overwritten)."""
    tmp = []
    for i, p in enumerate(files):
        t = p.with_name(f"__hub_tmp_{i:03d}.png")
        p.rename(t)
        tmp.append((t, p))
    for i, (t, orig) in enumerate(tmp):
        m = NUM.match(orig.name)
        width = len(m.group(2)) if m else 2
        prefix = m.group(1) if m else orig.stem + "_"
        t.rename(orig.with_name(f"{prefix}{i + 1:0{width}d}.png"))


def save(asset: pathlib.Path, sheet: str, edits: dict[int, str], delete: list[int]) -> dict:
    """edits: frame index (0-based) -> PNG data URL of the edited @2x frame. delete: frame indices to drop."""
    st = info(asset, sheet)
    if not st["editable"]:
        raise ValueError(st["reason"])
    if delete and st["fx"]:
        raise ValueError("sheet có lớp fx khớp từng khung (" + ", ".join(st["fx"]) + "): chỉ tẩy được, không xoá khung")
    d = asset / "frames" / sheet
    f2, f1 = frames(d, "@2x"), frames(d, "@1x")
    if delete and len(set(delete)) >= len(f2):
        raise ValueError("không xoá hết mọi khung")
    bk = backup_dir(asset, sheet)
    if not bk.exists():   # first save: keep the originals
        shutil.copytree(d, bk / "folder")
        state = _meta(asset).get("states", {}).get(sheet)
        (bk / "state.json").write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
    size = Image.open(f2[0]).size
    for i, url in edits.items():
        i = int(i)
        if not 0 <= i < len(f2):
            raise ValueError(f"khung {i + 1} không có")
        im = Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGBA")
        if im.size != size:
            raise ValueError(f"khung {i + 1}: cỡ {im.size} khác {size}")
        im.save(f2[i])
        if f1:
            im.resize((size[0] // 2, size[1] // 2), Image.LANCZOS).save(f1[i])
    gone = sorted(set(int(i) for i in delete))
    for i in gone:
        f2[i].unlink()
        if f1 and i < len(f1):
            f1[i].unlink()
    if gone:
        _renumber([p for i, p in enumerate(f2) if i not in gone])
        if f1:
            _renumber([p for i, p in enumerate(f1) if i not in gone])
    meta = _meta(asset)
    state = meta.get("states", {}).get(sheet)
    if state is not None and gone:
        state["frames"] = len(f2) - len(gone)
        hit = state.get("hit_frame")
        if hit:
            if hit - 1 in gone:
                state["hit_frame"] = None
            else:
                state["hit_frame"] = hit - sum(1 for g in gone if g < hit - 1)
        _save_meta(asset, meta)
    _rebuild(d, st["fps"])
    return {"ok": True, "edited": len(edits), "deleted": len(gone), "frames": len(f2) - len(gone),
            "warn": "frames/export_manifest.json có thể đã cũ: chạy lại tools/frame_tuner/build_export_manifest.py khi xuất gói"
            if st["stale_manifest"] else ""}


def restore(asset: pathlib.Path, sheet: str) -> dict:
    bk = backup_dir(asset, sheet)
    if not (bk / "folder").is_dir():
        raise ValueError("không có bản gốc đã lưu cho sheet này")
    d = asset / "frames" / sheet
    shutil.rmtree(d)
    shutil.copytree(bk / "folder", d)
    state = json.loads((bk / "state.json").read_text(encoding="utf-8"))
    if state is not None:
        meta = _meta(asset)
        meta.setdefault("states", {})[sheet] = state
        _save_meta(asset, meta)
    shutil.rmtree(bk)
    return {"ok": True}
