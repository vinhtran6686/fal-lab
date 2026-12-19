"""Cloudflare Workers AI image models over the REST API (no Cloudflare SDK, only `requests`).

Used by scripts/gen_image.py (`from workers_ai import client`) for `--model flux-2-klein-4b`. Guide: docs/scripts/workers_ai/workers-ai-guide.md

Credentials come from the environment (or the .env that gen_image.py loads):
  CLOUDFLARE_ACCOUNT_ID   the account id (Cloudflare dashboard, Workers AI or any domain's overview page)
  CLOUDFLARE_API_TOKEN    an API token with the account permission "Workers AI: Read" (and Edit, as Cloudflare's
                          "Workers AI" token template gives); never printed, logged or written to a sidecar

FLUX.2 [klein] 4B (`@cf/black-forest-labs/flux-2-klein-4b`, Cloudflare changelog 2026-01-15):
  multipart/form-data even for a text-only request; prompt (required), width / height 256-1920 (default 1024x768),
  seed, guidance; steps are fixed at 4; up to 4 reference images `input_image_0..3`, each smaller than 512x512
  (the prompt refers to them as "image 0", "image 1" ...). Response: a base64 image (result.image).
Price (Workers AI pricing page, read 2026-12-18): 26.05 neurons per 512x512 output tile, 5.37 per input tile;
10,000 free neurons a day (reset 00:00 UTC), then 0.011 USD per 1,000 neurons on Workers Paid.
"""
from __future__ import annotations

import base64
import io
import math
import os
import pathlib

API = "https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{model}"

MODELS = {
    "flux-2-klein-4b": {
        "id": "@cf/black-forest-labs/flux-2-klein-4b",
        "neurons_out_tile": 26.05,
        "neurons_in_tile": 5.37,
        "min_side": 256,
        "max_side": 1920,
        "max_refs": 4,
        "ref_max_side": 511,     # "smaller than 512x512"
    },
}
USD_PER_NEURON = 0.011 / 1000
FREE_NEURONS_PER_DAY = 10_000


def tiles(w: int, h: int) -> int:
    return math.ceil(w / 512) * math.ceil(h / 512)


def neurons(model: str, w: int, h: int, n_refs: int = 0) -> float:
    m = MODELS[model]
    return tiles(w, h) * m["neurons_out_tile"] + n_refs * m["neurons_in_tile"]


def estimate_usd(model: str, w: int, h: int, n_refs: int = 0) -> float:
    """Price at the paid rate. Inside the 10,000 free daily neurons it costs nothing."""
    return neurons(model, w, h, n_refs) * USD_PER_NEURON


def check_size(model: str, w: int, h: int) -> list[str]:
    m = MODELS[model]
    problems = []
    if not (m["min_side"] <= w <= m["max_side"] and m["min_side"] <= h <= m["max_side"]):
        problems.append(f"each side must be {m['min_side']}-{m['max_side']}")
    if w % 16 or h % 16:
        problems.append("both sides must be multiples of 16")
    return problems


def credentials() -> tuple[str, str]:
    account = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip()
    token = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
    missing = [k for k, v in (("CLOUDFLARE_ACCOUNT_ID", account), ("CLOUDFLARE_API_TOKEN", token)) if not v]
    if missing:
        raise RuntimeError(f"{' and '.join(missing)} not set: add them to .env (see .env.example) "
                           "or to the environment's settings")
    return account, token


def _ref_bytes(path: str, max_side: int) -> bytes:
    """A reference image shrunk to fit under max_side x max_side, as PNG."""
    from PIL import Image
    im = Image.open(path)
    im.load()
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA")
    if max(im.size) > max_side:
        im.thumbnail((max_side, max_side), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def image_ext(data: bytes) -> str:
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return "bin"


def generate(model: str, prompt: str, width: int, height: int, seed: int | None = None,
             guidance: float | None = None, refs: list[str] | None = None, timeout: float = 180) -> bytes:
    """Run one image and return its bytes (PNG or JPEG, see image_ext). Raises RuntimeError with the API's message."""
    import requests
    m = MODELS[model]
    refs = refs or []
    if len(refs) > m["max_refs"]:
        raise RuntimeError(f"{model} takes at most {m['max_refs']} reference images")
    account, token = credentials()
    fields = {"prompt": (None, prompt), "width": (None, str(width)), "height": (None, str(height))}
    if seed is not None:
        fields["seed"] = (None, str(seed))
    if guidance is not None:
        fields["guidance"] = (None, str(guidance))
    for i, r in enumerate(refs):
        fields[f"input_image_{i}"] = (f"ref{i}.png", _ref_bytes(r, m["ref_max_side"]), "image/png")
    r = requests.post(API.format(account=account, model=m["id"]), files=fields,
                      headers={"Authorization": f"Bearer {token}"}, timeout=timeout)
    try:
        body = r.json()
    except ValueError:
        if r.ok and image_ext(r.content) != "bin":   # some models answer with raw image bytes
            return r.content
        raise RuntimeError(f"Cloudflare HTTP {r.status_code}: {r.text[:300]}")
    if not r.ok or body.get("success") is False:
        errs = "; ".join(f"{e.get('code')}: {e.get('message')}" for e in body.get("errors") or []) or r.text[:300]
        raise RuntimeError(f"Cloudflare HTTP {r.status_code}: {errs}")
    result = body.get("result", body)
    b64 = result.get("image") if isinstance(result, dict) else None
    if not b64:
        raise RuntimeError(f"no image in the response: {str(body)[:300]}")
    return base64.b64decode(b64)


if __name__ == "__main__":
    print(__doc__)
