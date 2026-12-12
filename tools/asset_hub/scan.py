"""Asset Hub scanner: what every character should have (class template), what it says it has (brief.md manifest)
and what is really on disk (source/, frames/), merged into one list of slots per character.

  python tools/asset_hub/scan.py                 one row per character (same counts as scripts/asset_status.py)
  python tools/asset_hub/scan.py heroes/surya    one character's slots as JSON

Sources, never copied into this tool:
  .claude/skills/fal-image/classes/<class>.md §6   the rows every character of a class needs (filtered by role,
                                                   `<name>` rows expanded once per skill)
  out/<class>/<id>/brief.md "## Asset manifest"    the declared status (read with scripts/asset_status.read_manifest)
  out/<class>/<id>/{source,frames}/                the files (stills, clips, sheets, fx)
Read-only: nothing is written.
"""
from __future__ import annotations

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "out"
CLASSES_MD = ROOT / ".claude" / "skills" / "fal-image" / "classes"
sys.path.insert(0, str(ROOT / "scripts"))
from asset_status import read_manifest  # noqa: E402

CLASS_DIRS = {"heroes": "hero", "allies": "ally", "enemies": "enemy", "bosses": "boss"}
GROUPS = ("still", "anim", "fx", "other")
DEFAULT_FPS = 15
SKILL_RE = re.compile(r"^(?:pose_skill|skill)_(.+?)(?:_p\d+)?(?:_side)?$")
VERSION_RE = re.compile(r"_(?:v|t|p)(\d+)$")


def rel(p: pathlib.Path) -> str:
    return p.resolve().relative_to(ROOT).as_posix()


# ---------------------------------------------------------------- class template


def template(cls: str) -> list[dict]:
    """Rows of the §6 table in classes/<cls>.md: {keys, from, kind, role, ref}."""
    path = CLASSES_MD / f"{cls}.md"
    if not path.exists():
        return []
    lines = path.read_text(encoding="utf-8").splitlines()
    try:
        start = next(i for i, l in enumerate(lines) if l.startswith("## 6"))
    except StopIteration:
        return []
    rows = []
    for line in lines[start + 1:]:
        if line.startswith("## "):
            break
        if not line.strip().startswith("|"):
            continue
        c = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(c) < 4 or c[0].lower() == "asset" or set("".join(c)) <= set("-: "):
            continue
        keys = [slot_key(k) for k in c[0].split(",")]
        rows.append({"keys": [k for k in keys if k], "from": c[1], "kind": c[2], "role": c[3].lower(),
                     "ref": c[4] if len(c) > 4 else "", "later": "⏭" in line or "later" in line.lower()})
    return rows


def slot_key(asset: str) -> str:
    """'master (= idle)' -> master, '`pose_skill_<name>`' -> pose_skill_{name}, 'rig (plate...)' -> rig."""
    s = asset.replace("`", "").strip()
    s = re.sub(r"<name>", "{name}", s)
    m = re.match(r"[\w{}*]+", s)
    return m.group(0) if m else ""


def group_of(key: str, kind: str = "") -> str:
    k = kind.lower()
    if key.startswith("fx_"):
        return "fx"
    if "tĩnh" in k or "tinh" in k or "still" in k:
        return "still"
    if "loop" in k or "one-shot" in k:
        return "anim"
    if "hiệu ứng" in k or "effect" in k:
        return "fx"
    if key in ("rig", "package") or "rig" in k or "gói" in k:
        return "other"
    if key.startswith("skill_"):
        return "anim"
    if key in ("master", "icon", "projectile") or key.startswith(("pose_", "view_")):
        return "still"
    return "anim"


# ---------------------------------------------------------------- brief


def brief_info(brief: pathlib.Path | None, folder_cls: str) -> dict:
    text = brief.read_text(encoding="utf-8") if brief and brief.exists() else ""
    m = re.search(r"class:\s*\**\s*(hero|ally|enemy-flying|enemy|boss)\b", text, re.I) or \
        re.search(r"\bclass\s+(hero|ally|enemy-flying|enemy|boss)\b", text, re.I)
    cls = m.group(1).lower() if m else folder_cls
    roles = set(r.lower() for r in re.findall(r"\brole\W{0,8}(melee|ranged|summoned)", text, re.I))
    roles |= set(r.lower() for r in re.findall(r"vai trò\W{0,4}(cận chiến|tầm xa)", text, re.I))
    roles = {{"cận chiến": "melee", "tầm xa": "ranged"}.get(r, r) for r in roles}
    t = re.search(r"tier\s*\**\s*([A-Z]{1,2})\b", text)
    return {"cls": cls, "roles": sorted(roles), "tier": t.group(1) if t else ""}


def role_ok(row_role: str, roles: list[str]) -> bool:
    if row_role.startswith(("all", "per ")):
        return True
    wanted = [r for r in ("melee", "ranged", "summoned") if r in row_role]
    if not wanted:
        return True
    if not roles:   # role unknown: show melee and ranged rows, never summoned
        return "summoned" not in wanted
    return any(r in roles for r in wanted)


# ---------------------------------------------------------------- disk


def latest(paths: list[pathlib.Path]) -> pathlib.Path | None:
    def ver(p):
        m = VERSION_RE.search(p.stem)
        return int(m.group(1)) if m else -1
    return max(paths, key=lambda p: (ver(p), p.stat().st_mtime)) if paths else None


def frame_list(d: pathlib.Path) -> list[pathlib.Path]:
    for sub in ("frames/@2x", "frames/@1x", "frames", "front/@2x", "@2x"):
        f = sorted((d / sub).glob("*.png")) if (d / sub).is_dir() else []
        if f:
            return f
    return []


def sheet_media(d: pathlib.Path, fps: float, label: str) -> dict | None:
    """One folder of cut frames: its gifs, its frames (for the player) and the sheet."""
    if not d.is_dir():
        return None
    gifs = sorted(d.glob("*.gif"), key=lambda p: (p.name != "preview.gif", "with_body" not in p.name, p.name))
    frames = frame_list(d)
    sheet = d / "sheet.png"
    pngs = sorted(d.glob("*.png"))
    if not (gifs or frames or pngs):
        return None
    thumb = gifs[0] if gifs else (frames[len(frames) // 2] if frames else (sheet if sheet.exists() else pngs[0]))
    return {"type": "sheet", "label": label, "dir": rel(d), "thumb": rel(thumb), "gifs": [rel(g) for g in gifs],
            "frames": [rel(f) for f in frames], "fps": fps, "sheet": rel(sheet) if sheet.exists() else None,
            "mtime": max(p.stat().st_mtime for p in [*gifs, *frames[:1], *pngs[:1]])}


def image_media(p: pathlib.Path, label: str, versions: int = 1) -> dict:
    return {"type": "image", "label": label, "thumb": rel(p), "src": rel(p), "versions": versions,
            "mtime": p.stat().st_mtime}


def video_media(p: pathlib.Path, label: str) -> dict:
    label = label.replace("clip clip", "clip " + p.parent.name)   # lineup clips are <take>/clip.mp4
    return {"type": "video", "label": label, "src": rel(p), "thumb": None, "mtime": p.stat().st_mtime}


def stills_for(design: pathlib.Path, key: str) -> list[dict]:
    """The newest version of <key>_vNN.png, and of each phase <key>_pN_vNN.png, in one design folder."""
    if not design.is_dir():
        return []
    out = []
    plain = [p for p in design.glob(f"{key}_v*.png") if re.fullmatch(rf"{re.escape(key)}_v\d+", p.stem)]
    if plain:
        out.append(image_media(latest(plain), latest(plain).stem, len(plain)))
    phases = {}
    for p in design.glob(f"{key}_p*_v*.png"):
        m = re.fullmatch(rf"{re.escape(key)}_(p\d+)_v\d+", p.stem)
        if m:
            phases.setdefault(m.group(1), []).append(p)
    for ph in sorted(phases):
        best = latest(phases[ph])
        out.append(image_media(best, best.stem, len(phases[ph])))
    return out


def clean_clips(paths) -> list[pathlib.Path]:
    return sorted(x for x in paths if not x.stem.endswith(("_dearc", "_keyed")))


def media_from_note(asset: pathlib.Path, note: str) -> list[dict]:
    """Backticked paths in a manifest note (out/... from the repo root, others from the asset): a clip, a folder of
    clips or frames, or a clip name without its extension."""
    found = []
    for ref in re.findall(r"`([\w./-]+/[\w./-]*)`", note):
        p = (ROOT / ref) if ref.startswith("out/") else (asset / ref)
        try:
            p.resolve().relative_to(OUT.resolve())
        except ValueError:
            continue
        if p.is_file() and p.suffix == ".mp4":
            found.append(video_media(p, "clip " + p.stem))
        elif p.is_dir():
            m = sheet_media(p, DEFAULT_FPS, rel(p))
            if m:
                found.append(m)
            found += [video_media(v, "clip " + v.stem) for v in clean_clips(p.glob("*.mp4"))[:2]]
        elif p.parent.is_dir():
            found += [video_media(v, "clip " + v.stem + " (chưa cắt khung)") for v in clean_clips(p.parent.glob(p.name + "*.mp4"))[:1]]
    return found


# ---------------------------------------------------------------- one character


def scan_character(asset: pathlib.Path) -> dict:
    folder_cls = CLASS_DIRS.get(asset.parent.name, asset.parent.name)
    brief = asset / "brief.md"
    info = brief_info(brief if brief.exists() else None, folder_cls)
    manifest = read_manifest(brief) if brief.exists() else None
    meta = {}
    if (asset / "meta.json").exists():
        try:
            meta = json.loads((asset / "meta.json").read_text(encoding="utf-8"))
        except ValueError:
            meta = {}
    states = meta.get("states", {})
    design = asset / "source" / "design"
    frames_dir = asset / "frames"
    sheets = sorted(d.name for d in frames_dir.iterdir() if d.is_dir() and d.name not in ("fx", "skills")) \
        if frames_dir.is_dir() else []

    # skills: from the manifest, the pose stills and the skill sheets
    skills: list[str] = []
    names = [slot_key(k) for r in (manifest or []) for k in r["asset"].split(",")]
    names += [p.stem.rsplit("_v", 1)[0] for p in design.glob("pose_skill_*.png")] if design.is_dir() else []
    for n in names:
        m = SKILL_RE.match(n)
        if m and "*" not in n and "{" not in n and m.group(1) not in skills:
            skills.append(m.group(1))
    skills = [s for s in skills if not any(s != o and s.startswith(o + "_") for o in skills)]

    slots: dict[str, dict] = {}

    def add(key, label, group, src="", kind="", role="", ref="", origin="template", later=False):
        if key in slots:
            return slots[key]
        slots[key] = {"key": key, "base": key, "label": label, "group": group, "from": src, "kind": kind, "role": role,
                      "ref": ref, "origin": origin, "manifest": None, "media": [], "alts": [], "skill": None,
                      "tpl_later": later}
        return slots[key]

    for row in template(info["cls"]):
        if not role_ok(row["role"], info["roles"]):
            continue
        for key in row["keys"]:
            if "{name}" in key:
                for s in skills:
                    k = key.replace("{name}", s)
                    add(k, k, group_of(k, row["kind"]), row["from"], row["kind"], row["role"], row["ref"],
                        later=row["later"])["skill"] = s
                if not skills:
                    k = key.replace("{name}", "*")
                    add(k, key.replace("{name}", "<skill>") + " (chưa chọn skill)", group_of(k, row["kind"]), row["from"],
                        row["kind"], row["role"], row["ref"])
            else:
                label = "master (= idle)" if key == "master" else key
                add(key, label, group_of(key, row["kind"]), row["from"], row["kind"], row["role"], row["ref"],
                    later=row["later"])

    for r in manifest or []:
        keys = [slot_key(k) for k in r["asset"].split(",")]
        for key in [k for k in keys if k]:
            if key == "pose_skill_*" and skills:
                continue
            if key in slots and slots[key]["manifest"]:   # a second row for the same asset ("x (có fx)"): its own slot
                n = 2
                while f"{key}~{n}" in slots:
                    n += 1
                s = add(f"{key}~{n}", r["asset"], slots[key]["group"], r["from"], r["kind"], origin="manifest")
                s["base"] = key
            else:
                s = add(key, "master (= idle)" if key == "master" else key, group_of(key, r["kind"]), r["from"],
                        r["kind"], origin="manifest")
            s["manifest"] = {"status": r["status"], "state": r["state"], "note": r["note"], "from": r["from"],
                             "line": r["line"], "raw": r["raw"], "asset": r["asset"]}
            if s["from"] == "" or s["origin"] == "template":
                s["from"] = r["from"] or s["from"]
    for key in [k for k, s in slots.items() if s["origin"] == "template" and not s["manifest"]]:
        if any(o.startswith(key + "_p") and slots[o]["manifest"] for o in slots):
            del slots[key]   # the manifest lists this pose per phase (pose_skill_x_p1, _p2)
    if skills:
        slots.pop("pose_skill_*", None)
        slots.pop("skill_*_side", None)
        slots.pop("fx_*", None)

    # disk -> media
    for s in slots.values():
        key = s["base"]
        fps = float(states.get(key, {}).get("fps") or DEFAULT_FPS)
        if s["group"] == "still":
            s["media"] += stills_for(design, key)
            if key == "icon":
                m = sheet_media(frames_dir / "icon", fps, "frames/icon")
                if m:
                    s["media"].insert(0, m)
        elif s["group"] == "anim":
            m = sheet_media(frames_dir / key, fps, f"frames/{key}")
            if m:
                s["media"].append(m)
        elif s["group"] == "fx" and key.startswith("fx_"):
            name = key[3:]
            s["media"] += stills_for(design, key) + stills_for(asset / "source" / "vfx" / name / "design", key)
            for d, lab in ((frames_dir / "fx" / name, f"frames/fx/{name}"), (asset / "source" / "vfx" / name, f"source/vfx/{name}")):
                m = sheet_media(d, DEFAULT_FPS, lab)
                if m:
                    s["media"].append(m)
        elif key == "rig":
            plate = latest(list((asset / "source" / "rig").glob("plate_v*.png")))
            if plate:
                s["media"].append(image_media(plate, plate.stem))
        if not s["media"] and s["manifest"]:
            s["media"] += media_from_note(asset, s["manifest"]["note"])
        if not s["media"] and s["group"] == "anim" and (asset / "source" / "video").is_dir():
            clips = clean_clips((asset / "source" / "video").glob(f"{key}_*.mp4"))
            if clips:
                s["media"].append(video_media(clips[-1], "clip " + clips[-1].stem + " (chưa cắt khung)"))

    # disk sheets that no slot claimed: alternate takes of a slot (levelup_puppet_side -> levelup_side), else extras
    claimed = {m["dir"] for s in slots.values() for m in s["media"] if m.get("dir")}
    for name in sheets:
        d = frames_dir / name
        if rel(d) in claimed:
            continue
        m = sheet_media(d, float(states.get(name, {}).get("fps") or DEFAULT_FPS), f"frames/{name}")
        if not m:
            continue
        base = None
        if name.endswith("_side"):
            stem = name[:-5]
            cands = [k for k in slots if k.endswith("_side") and stem.startswith(k[:-5] + "_")]
            base = max(cands, key=len) if cands else None
        if base:
            m["label"] = f"{name} (bản khác)"
            slots[base]["alts"].append(m)
        else:
            add(name, name, "anim", origin="disk")["media"].append(m)
    fx_root = frames_dir / "fx"
    if fx_root.is_dir():
        for d in sorted(x for x in fx_root.iterdir() if x.is_dir()):
            if rel(d) in claimed:
                continue
            m = sheet_media(d, DEFAULT_FPS, f"frames/fx/{d.name}")
            if m:
                key = "fx_" + d.name
                target = slots.get(key)
                if target is None:
                    target = add(key, key, "fx", origin="disk")
                target["media"].append(m)

    # template skill slots another slot already covers (moon_crane: skill_sweep for skill_sweep_side; fx_skill_sweep)
    for key in [k for k, s in slots.items() if s["origin"] == "template" and s["skill"] and not s["manifest"]
                and not s["media"]]:
        sk = slots[key]["skill"]
        prefix = "fx_" if key.startswith("fx_") else "skill_"
        if any(o != key and slots[o]["group"] == slots[key]["group"] and o.startswith(prefix) and sk in o for o in slots):
            del slots[key]

    # final state per slot
    counts = {"done": 0, "wait": 0, "todo": 0, "later": 0, "found": 0}
    for s in slots.values():
        man = s["manifest"]
        has = bool(s["media"] or s["alts"])
        if man:
            state = man["state"]
        else:
            state = "found" if has else ("later" if s["tpl_later"] else "todo")
        s["state"] = state
        s["has_media"] = has
        s["warn"] = "manifest ghi xong nhưng không thấy file" if man and state == "done" and not has \
            and s["group"] in ("still", "anim", "fx") and key_expects_files(s) else ""
        if not man and s["origin"] == "template":
            s["note_hint"] = "chưa có dòng trong manifest"
        counts[state] += 1

    master = next((m for m in slots.get("master", {}).get("media", []) if m["type"] == "image"), None)
    if not master and design.is_dir():
        any_still = latest(list(design.glob("master_v*.png")))
        master = image_media(any_still, any_still.stem) if any_still else None
    mtimes = [m["mtime"] for s in slots.values() for m in [*s["media"], *s["alts"]]]
    if brief.exists():
        mtimes.append(brief.stat().st_mtime)
    ordered = sorted(slots.values(), key=lambda s: (GROUPS.index(s["group"]), s["skill"] or "", order_hint(s["key"])))
    return {"id": asset.name, "folder": asset.parent.name, "path": rel(asset), "cls": info["cls"],
            "roles": info["roles"], "tier": info["tier"], "has_brief": brief.exists(),
            "has_manifest": manifest is not None, "skills": skills, "counts": counts,
            "total": sum(v for k, v in counts.items() if k != "later"),
            "thumb": master["thumb"] if master else None, "mtime": max(mtimes) if mtimes else asset.stat().st_mtime,
            "slots": ordered}


def key_expects_files(s: dict) -> bool:
    """A done row without files is only a warning when the row names something this tool knows how to find."""
    return s["key"] not in ("package",) and "*" not in s["key"]


ORDER = ["master", "view_front", "view_back", "icon", "projectile", "pose_respawn", "idle_side", "run_side", "walk_side",
         "walk_down", "walk_up", "idle_fly", "fly_side", "fly_down", "fly_up", "attack_side", "attack2_side", "shoot_side",
         "death_side", "respawn_side", "raise_side", "levelup_side", "fx_respawn", "fx_levelup", "projectile_fly",
         "projectile_hit"]


def order_hint(key: str) -> tuple:
    if key in ORDER:
        return (0, ORDER.index(key), key)
    return (1 if key.startswith(("pose_skill", "skill_", "fx_")) else 2, 0, key)


# ---------------------------------------------------------------- all characters


def character_dirs() -> list[pathlib.Path]:
    found = []
    for folder in sorted(OUT.iterdir()):
        if not folder.is_dir() or folder.name.startswith((".", "_")) or folder.name not in CLASS_DIRS:
            continue
        for asset in sorted(folder.iterdir()):
            if asset.is_dir() and not asset.name.startswith((".", "_")):
                found.append(asset)
    return found


RANK = {"done": 5, "found": 4, "wait": 3, "todo": 2, "later": 1}


def skill_state(c: dict, skill: str) -> str:
    """Best state over the animation slots of one skill (skill_x_side, skill_x_puppet_side, skill_x ...)."""
    states = [s["state"] for s in c["slots"] if s["group"] == "anim" and s["key"].startswith("skill_" + skill)]
    return max(states, key=RANK.get) if states else "todo"


def summary(c: dict) -> dict:
    keep = ("id", "folder", "path", "cls", "roles", "tier", "has_brief", "has_manifest", "skills", "counts", "total",
            "thumb", "mtime")
    out = {k: c[k] for k in keep}
    out["matrix"] = {s["key"]: s["state"] for s in c["slots"]}
    out["skill_states"] = {sk: skill_state(c, sk) for sk in c["skills"]}
    out["next"] = [s["label"] if ("*" in s["key"] or "~" in s["key"]) else s["key"] for s in c["slots"] if s["state"] in ("wait", "todo")][:4]
    return out


def scan_all() -> list[dict]:
    return [scan_character(a) for a in character_dirs()]


if __name__ == "__main__":
    if len(sys.argv) > 1:
        c = scan_character(OUT / sys.argv[1])
        print(json.dumps(c, ensure_ascii=False, indent=1))
    else:
        for c in scan_all():
            k = c["counts"]
            print(f"{c['folder']:8} {c['id']:18} {c['cls']:6} {','.join(c['roles']) or '-':8} done {k['done']:2} "
                  f"wait {k['wait']:2} todo {k['todo']:2} later {k['later']:2} found {k['found']:2}  skills {c['skills']}")
