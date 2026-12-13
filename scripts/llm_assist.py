"""Cheap text / vision helper on fal.ai (`fal-ai/any-llm`), for the jobs that do not need Claude.

Claude stays the main model (plans, writes the final image prompts, reviews). This script covers the small, high-volume
jobs for which a small model is enough: prompt suggestions for a pose, rewriting a user's note into a clear instruction,
a plain-language description of an image. Cost is a fraction of a cent per call (see docs/tools/redesign_board/).

  python scripts/llm_assist.py ask "question" [--model M] [--system S]
  python scripts/llm_assist.py suggest --image pose.png --hero gale_archer --pose "skill arrow rain" [--note "..."] [--prompt-file p.txt]
        -> stdout: JSON {"rewrite": "...", "ideas": ["...", ...]}   (Vietnamese, short, for a non-technical user)
  python scripts/llm_assist.py ideas "nữ cung thủ gió" [--kind "anh hùng"]   -> {"ideas": [{"title", "text"}, ...]} (6 character ideas)
  python scripts/llm_assist.py models      (the models tried, with measured time and a token-based cost estimate)

Needs FAL_KEY in the environment or .env (same loader as gen_image.py; never printed). Spending goes through hub.charge.
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import re
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

DEFAULT_MODEL = "google/gemini-3.1-flash-lite"
# USD per million tokens (input, output), from the provider price list at the time of writing; estimates only.
PRICE = {
    "google/gemini-2.5-flash-lite": (0.10, 0.40),
    "google/gemini-3.1-flash-lite": (0.25, 1.50),
    "google/gemini-2.5-flash": (0.30, 2.50),
    "qwen/qwen3-vl-30b-a3b-instruct": (0.20, 0.70),
    "meta-llama/llama-4-scout": (0.08, 0.30),
    "google/gemini-flash-1.5": (0.075, 0.30),
    "google/gemini-2.0-flash-001": (0.10, 0.40),
    "openai/gpt-4o-mini": (0.15, 0.60),
}


def load_dotenv(path: pathlib.Path) -> None:
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def _client():
    load_dotenv(ROOT / ".env")
    if not os.environ.get("FAL_KEY"):
        sys.exit("FAL_KEY is not set.")
    import fal_client
    return fal_client


def estimate(model: str, tin: int, tout: int, images: int = 0) -> float:
    pi, po = PRICE.get(model, (0.15, 0.60))
    return (tin + 258 * images) / 1e6 * pi + tout / 1e6 * po


def call(prompt: str, system: str = "", model: str = DEFAULT_MODEL, image: str | None = None, max_tokens: int = 700) -> dict:
    """One call; returns {"text", "seconds", "cost_usd"}. The cost is an estimate from the token counts (~4 chars a token)."""
    from hub.charge import charge
    fc = _client()
    charge(estimate(model, (len(prompt) + len(system)) // 4, max_tokens, 1 if image else 0), "llm_assist " + model)
    args = {"model": model, "prompt": prompt, "max_tokens": max_tokens, "temperature": 0.4}
    if system:
        args["system_prompt"] = system
    ep = "fal-ai/any-llm"
    if image:
        ep = "fal-ai/any-llm/vision"
        args["image_urls"] = [fc.upload_file(image)]
    t = time.time()
    r = fc.subscribe(ep, arguments=args)
    out = r.get("output") or ""
    cost = round(estimate(model, (len(prompt) + len(system)) // 4, len(out) // 4, 1 if image else 0), 5)
    try:  # one row in the shared spend log, as gen_image.py does (estimate from token counts)
        log = ROOT / "out" / "costs.csv"
        with log.open("a", encoding="utf-8", newline="") as f:
            f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')},llm_assist:{ep},{model},text,,False,{round(time.time() - t, 1)},{cost:.4f},True\n")
    except OSError:
        pass
    return {"text": out, "seconds": round(time.time() - t, 1), "cost_usd": cost}


SYSTEM_SUGGEST = (
    "Bạn là trợ lý cho một người KHÔNG rành kỹ thuật đang chỉnh ảnh nhân vật game 2D. Họ nhìn ảnh và muốn sửa. "
    "Hãy đưa ra gợi ý ngắn, cụ thể, dễ hiểu, bằng tiếng Việt đời thường (không thuật ngữ, không tên mô hình AI). "
    "Trước hết nhìn kỹ và tìm điểm YẾU thật sự của ảnh khi dùng làm sprite game nhỏ (khoảng 60 px): bóng hình khó đọc, tay chân không cân, "
    "vũ khí lệch hoặc quá mỏng, mặt không rõ, màu chìm vào nền, chi tiết quá nhỏ, tư thế cứng. Mỗi gợi ý sửa MỘT điểm yếu cụ thể bạn thấy, "
    "nói rõ bộ phận nào và sửa thế nào, tối đa 16 từ, không gợi ý đổi hẳn thiết kế hay màu chủ đạo. "
    "Chỉ trả về JSON hợp lệ, không văn bản khác."
)


def suggest(image: str, hero: str, pose: str, note: str = "", prompt: str = "", model: str = DEFAULT_MODEL) -> dict:
    ask = (f"Nhân vật: {hero}. Pose: {pose}.\n" + (f"Ghi chú hiện tại của người dùng: {note}\n" if note else "")
           + (f"Prompt đã dùng để vẽ (rút gọn): {prompt[:900]}\n" if prompt else "")
           + 'Trả về JSON: {"rewrite": "ghi chú của người dùng viết lại rõ ràng (hoặc để trống nếu chưa có ghi chú)", '
             '"ideas": ["6 gợi ý chỉnh sửa khác nhau, dựa trên điều bạn THẤY trong ảnh"]}')
    r = call(ask, SYSTEM_SUGGEST, model, image, 600)
    m = re.search(r"\{.*\}", r["text"], re.S)
    try:
        d = json.loads(m.group(0)) if m else {}
    except json.JSONDecodeError:
        d = {}
    ideas = [str(x).strip() for x in (d.get("ideas") or []) if str(x).strip()][:8]
    return {"rewrite": str(d.get("rewrite") or "").strip(), "ideas": ideas, "model": model, "seconds": r["seconds"], "cost_usd": r["cost_usd"]}


SYSTEM_IDEAS = (
    "Bạn giúp một người làm game 2D phòng thủ tháp (không rành kỹ thuật) nghĩ ra nhân vật. Từ vài chữ họ gõ, đề xuất 6 ý tưởng nhân vật KHÁC NHAU. "
    "Mỗi ý: tên ngắn tiếng Việt, và một câu mô tả dễ hình dung (hình dáng, vũ khí, màu chủ đạo, tính cách), tối đa 25 từ, không thuật ngữ AI. "
    'Chỉ trả về JSON hợp lệ: {"ideas": [{"title": "...", "text": "..."}]}'
)


def ideas(seed: str, kind: str = "", model: str = DEFAULT_MODEL) -> dict:
    """6 character ideas from a few words (no image). `kind` is the plain-language role the user picked, e.g. "anh hùng", "kẻ địch"."""
    ask = f"Vai trò: {kind or 'chưa chọn'}. Gợi ý của người dùng: {seed or '(chưa gõ gì, hãy đề xuất đa dạng)'}"
    r = call(ask, SYSTEM_IDEAS, model, None, 700)
    m = re.search(r"\{.*\}", r["text"], re.S)
    try:
        d = json.loads(m.group(0)) if m else {}
    except json.JSONDecodeError:
        d = {}
    out = [{"title": str(x.get("title", "")).strip()[:40], "text": str(x.get("text", "")).strip()[:220]} for x in (d.get("ideas") or []) if isinstance(x, dict) and x.get("text")][:8]
    return {"ideas": out, "model": model, "seconds": r["seconds"], "cost_usd": r["cost_usd"]}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("ask"); a.add_argument("text"); a.add_argument("--model", default=DEFAULT_MODEL); a.add_argument("--system", default="")
    s = sub.add_parser("suggest"); s.add_argument("--image", required=True); s.add_argument("--hero", required=True); s.add_argument("--pose", required=True)
    s.add_argument("--note", default=""); s.add_argument("--prompt-file"); s.add_argument("--model", default=DEFAULT_MODEL)
    i = sub.add_parser("ideas"); i.add_argument("seed", nargs="?", default=""); i.add_argument("--kind", default=""); i.add_argument("--model", default=DEFAULT_MODEL)
    sub.add_parser("models")
    n = ap.parse_args()
    if n.cmd == "ask":
        print(json.dumps(call(n.text, n.system, n.model), ensure_ascii=False))
    elif n.cmd == "suggest":
        pr = pathlib.Path(n.prompt_file).read_text(encoding="utf-8") if n.prompt_file else ""
        print(json.dumps(suggest(n.image, n.hero, n.pose, n.note, pr, n.model), ensure_ascii=False, indent=1))
    elif n.cmd == "ideas":
        print(json.dumps(ideas(n.seed, n.kind, n.model), ensure_ascii=False, indent=1))
    else:
        for m, (i, o) in PRICE.items():
            print(f"{m:40s} in {i:.3f}  out {o:.2f} USD / 1M tokens")


if __name__ == "__main__":
    main()
