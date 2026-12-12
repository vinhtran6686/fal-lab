"""Asset Hub: change the status of one row of a character's Asset manifest (brief.md) and log it in history.md.

Only the text inside the status cell changes (the rest of the row keeps its spacing), and only when the row still reads
what the Hub showed (a Claude session may have edited the brief meanwhile). Rows come from scripts/asset_status.read_manifest
(`line`, `raw`).

  python tools/asset_hub/manifest.py approve-all [--note TEXT]   every ⏳ row of every character -> ✅ (dry run without --apply)
"""
from __future__ import annotations

import argparse
import datetime
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import scan  # noqa: E402
from asset_status import read_manifest  # noqa: E402  (scripts/ is on sys.path via scan)

MARK = {"done": "✅", "wait": "⏳", "todo": "❌", "later": "⏭"}
WORD = {"done": "duyệt", "wait": "chờ duyệt", "todo": "trả lại", "later": "để sau"}
ALL_MARKS = "".join(MARK.values())
WAITING = re.compile(r"[,;]?\s*(?:\(\bchờ\b[^;()|]*\)|\bchờ\b[^;()|]*)")   # "chờ user duyệt", "(chờ user duyệt clip)", ", chờ duyệt;"


def today() -> str:
    return datetime.date.today().isoformat()


def read_lines(path: pathlib.Path) -> tuple[list[str], str]:
    raw = path.read_bytes().decode("utf-8")
    nl = "\r\n" if "\r\n" in raw else "\n"
    return raw.split(nl), nl


def write_lines(path: pathlib.Path, lines: list[str], nl: str) -> None:
    path.write_bytes(nl.join(lines).encode("utf-8"))


def status_column(lines: list[str], line_no: int) -> int:
    """Index of the status column, from the first table row under "## Asset manifest" (as read_manifest does:
    a table may go on after a blank line without repeating its header)."""
    start = max(i for i in range(line_no + 1) if lines[i].strip().lower() == "## asset manifest")
    header = next(l for l in lines[start + 1:] if l.strip().startswith("|"))
    head = [c.strip().lower() for c in header.strip().strip("|").split("|")]
    for k, h in enumerate(head):
        if h in ("trạng thái", "trang thai", "status"):
            return k
    raise ValueError("bảng manifest không có cột Trạng thái")


def cell_span(line: str, col: int) -> tuple[int, int]:
    """Start and end (exclusive) of the text of cell `col` in a `| a | b |` row, without its padding."""
    pipes = [m.start() for m in re.finditer(r"(?<!\\)\|", line)]
    if col + 1 >= len(pipes):
        raise ValueError("dòng manifest thiếu ô")
    a, b = pipes[col] + 1, pipes[col + 1]
    cell = line[a:b]
    return a + (len(cell) - len(cell.lstrip())), b - (len(cell) - len(cell.rstrip()))


def new_status(old: str, to: str, note: str = "") -> str:
    text = re.sub(f"[{ALL_MARKS}]️?", "", old)
    if to in ("done", "todo"):
        text = WAITING.sub(" ", text)
    text = re.sub(r"\(\s*[,;]\s*", "(", text)   # "(, x" -> "(x" after a removed fragment
    text = re.sub(r"\s*[,;]\s*\)", ")", text)
    text = re.sub(r"\(\s*\)", "", text)
    text = re.sub(r"\s+([,;)])", r"\1", text)
    text = re.sub(r"\s{2,}", " ", text).strip(" ,;")
    tag = f"{WORD[to]} {today()}" + (f", {note}" if note else "")
    return f"{MARK[to]} {text} ({tag})".replace("  ", " ").replace(" ()", "").strip()


def log_history(asset: pathlib.Path, text: str) -> None:
    hist = asset / "history.md"
    heading = f"## {today()}: Asset Hub"
    if hist.exists():
        lines, nl = read_lines(hist)
    else:
        lines, nl = [f"# {asset.name}: history", ""], "\n"
    last = max((i for i, l in enumerate(lines) if l.startswith("## ")), default=None)
    while lines and lines[-1].strip() == "":
        lines.pop()
    if last is None or lines[last].strip() != heading:
        lines += ["", heading]
    lines.append(f"- {text}")
    lines.append("")
    write_lines(hist, lines, nl)


def set_status(asset: pathlib.Path, line_no: int, expect: str, to: str, note: str = "") -> dict:
    """One row -> `to` (done | wait | todo | later). Returns the old and new line (for undo)."""
    if to not in MARK:
        raise ValueError("trạng thái phải là done, wait, todo hoặc later")
    brief = asset / "brief.md"
    lines, nl = read_lines(brief)
    if not (0 <= line_no < len(lines)) or lines[line_no] != expect:
        raise ValueError("brief.md vừa thay đổi ở dòng này: tải lại trang rồi thử lại")
    col = status_column(lines, line_no)
    a, b = cell_span(lines[line_no], col)
    old_cell = lines[line_no][a:b]
    new_cell = new_status(old_cell, to, note)
    new_line = lines[line_no][:a] + new_cell + lines[line_no][b:]
    lines[line_no] = new_line
    write_lines(brief, lines, nl)
    name = [c.strip() for c in expect.strip().strip("|").split("|")][0]
    log_history(asset, f"`{name}`: {old_cell} → {new_cell}")
    return {"line": line_no, "old": expect, "new": new_line, "asset": name}


def revert(asset: pathlib.Path, line_no: int, expect: str, restore: str) -> dict:
    brief = asset / "brief.md"
    lines, nl = read_lines(brief)
    if not (0 <= line_no < len(lines)) or lines[line_no] != expect:
        raise ValueError("brief.md đã thay đổi sau lần sửa đó: không hoàn tác được")
    lines[line_no] = restore
    write_lines(brief, lines, nl)
    name = [c.strip() for c in restore.strip().strip("|").split("|")][0]
    log_history(asset, f"`{name}`: hoàn tác lần đổi trạng thái vừa rồi")
    return {"ok": True}


def add_row(asset: pathlib.Path, key: str, src: str, kind: str, to: str, note: str = "") -> dict:
    """A slot the manifest does not list yet (a file found on disk, or a template slot): append a row to the table."""
    brief = asset / "brief.md"
    rows = read_manifest(brief)
    if rows is None:
        raise ValueError('brief.md chưa có mục "## Asset manifest"')
    lines, nl = read_lines(brief)
    if rows:
        at = rows[-1]["line"] + 1
    else:
        at = next(i for i, l in enumerate(lines) if l.strip().lower() == "## asset manifest") + 1
        while at < len(lines) and lines[at].strip().startswith("|"):
            at += 1
    cell = f"{MARK[to]} ({WORD[to]} {today()})"
    row = f"| {key} | {src or '-'} | {kind or '-'} | {cell} | {note or 'thêm từ Asset Hub'} |"
    lines.insert(at, row)
    write_lines(brief, lines, nl)
    log_history(asset, f"`{key}`: thêm dòng manifest {cell}")
    return {"line": at, "new": row}


def waiting_rows() -> list[tuple[pathlib.Path, dict]]:
    out = []
    for asset in scan.character_dirs():
        brief = asset / "brief.md"
        for r in (read_manifest(brief) or []) if brief.exists() else []:
            if r["state"] == "wait":
                out.append((asset, r))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["approve-all"])
    ap.add_argument("--note", default="")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    rows = waiting_rows()
    for asset, r in sorted(rows, key=lambda x: (x[0].name, -x[1]["line"])):   # bottom-up: line numbers stay valid
        print(f"{asset.parent.name}/{asset.name}: {r['asset']}  [{r['status']}] -> {new_status(r['status'], 'done', args.note)}")
        if args.apply:
            set_status(asset, r["line"], r["raw"], "done", args.note)
    print(f"{len(rows)} rows" + ("" if args.apply else " (dry run: add --apply)"))


if __name__ == "__main__":
    main()
