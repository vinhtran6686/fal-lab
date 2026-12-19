#!/usr/bin/env python3
"""Split one still into RGBA layers with Qwen-Image-Layered on fal.ai (fal-ai/qwen-image-layered, 0.05 USD a call).

  python scripts/qwen_layered.py <image.png> --out <dir> [--layers 8] [--prompt "caption"] [--seed 42] [--steps 28]

Writes <dir>/layer_00.png ... (as returned, order not guaranteed by the API), <dir>/layers_sheet.png (each layer on grey)
and <dir>/qwen_layered.json (settings, cost, source URLs). Logs the cost in out/costs.csv.
"""
import argparse, csv, json, os, pathlib, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
ENDPOINT = "fal-ai/qwen-image-layered"
PRICE = 0.05


def load_dotenv(path: pathlib.Path) -> None:
    """Minimal .env loader (no extra dependency). Existing env vars win."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("image")
    p.add_argument("--out", required=True)
    p.add_argument("--layers", type=int, default=8, help="1-10 (default 8)")
    p.add_argument("--prompt", default=None, help="caption of the input image")
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--steps", type=int, default=28)
    a = p.parse_args()

    load_dotenv(ROOT / ".env")
    if not os.environ.get("FAL_KEY"):
        sys.exit("FAL_KEY is not set. Copy .env.example to .env and paste your key.")
    import fal_client, requests
    from PIL import Image

    from hub.charge import charge   # asks the Asset Hub first when run inside one of its sessions; no-op otherwise
    charge(PRICE, f"qwen_layered {a.layers} layers -> {a.out}")
    args = {"num_layers": a.layers, "num_inference_steps": a.steps, "output_format": "png"}
    if a.prompt:
        args["prompt"] = a.prompt
    if a.seed is not None:
        args["seed"] = a.seed
    t0 = time.time()
    try:
        args["image_url"] = fal_client.upload_file(a.image)
        result = fal_client.subscribe(ENDPOINT, arguments=args, with_logs=False)
    except Exception as e:
        sys.exit(f"fal.ai request failed: {e}")
    elapsed = round(time.time() - t0, 1)
    images = result.get("images") or []
    if not images:
        sys.exit(f"No images returned. Raw response: {json.dumps(result)[:500]}")

    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    meta = {"model": ENDPOINT, "input": str(pathlib.Path(a.image).resolve()), "arguments": {k: v for k, v in args.items() if k != "image_url"},
            "seed": result.get("seed"), "seconds": elapsed, "cost_usd": PRICE, "source_urls": [i["url"] for i in images]}
    (out / "qwen_layered.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    log_path = ROOT / "out" / "costs.csv"
    new_log = not log_path.exists()
    with log_path.open("a", newline="", encoding="utf-8") as fh:
        log = csv.writer(fh)
        if new_log:
            log.writerow(["time", "file", "model", "quality", "size", "transparent", "seconds", "cost_usd", "approx"])
        log.writerow([time.strftime("%Y-%m-%d %H:%M:%S"), str(out / "qwen_layered.json"), ENDPOINT, "-", "-", True, elapsed, PRICE, False])

    tiles = []
    for i, img in enumerate(images):
        path = out / f"layer_{i:02d}.png"
        for attempt in range(3):
            try:
                r = requests.get(img["url"], timeout=120)
                r.raise_for_status()
                path.write_bytes(r.content)
                break
            except Exception as e:
                if attempt == 2:
                    print(f"download failed ({e}); URL kept in qwen_layered.json", file=sys.stderr)
        if path.exists():
            im = Image.open(path).convert("RGBA")
            t = Image.new("RGBA", im.size, (70, 80, 90, 255))
            t.alpha_composite(im)
            tiles.append(t.convert("RGB").resize((256, 256)))
            print(path)
    if tiles:
        sheet = Image.new("RGB", (256 * min(5, len(tiles)), 256 * ((len(tiles) + 4) // 5)), (30, 30, 30))
        for k, t in enumerate(tiles):
            sheet.paste(t, ((k % 5) * 256, (k // 5) * 256))
        sheet.save(out / "layers_sheet.png")
    print(f"cost: ~${PRICE} for {len(images)} layer(s) [{ENDPOINT}] in {elapsed}s", file=sys.stderr)


if __name__ == "__main__":
    main()
