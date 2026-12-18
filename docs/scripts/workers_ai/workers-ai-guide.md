# Cloudflare Workers AI trong gen_image.py

`scripts/workers_ai/client.py` gọi model ảnh của Cloudflare Workers AI qua REST API (chỉ dùng `requests`, không cần SDK).
`scripts/gen_image.py --model flux-2-klein-4b` dùng nó: cùng tên file, `.json` sidecar, `out/costs.csv` và bước duyệt chi phí
của Asset Hub (`hub.charge`) như model fal.ai.

## Cài khóa

| Biến | Lấy ở đâu |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard → Workers AI, hoặc trang Overview của một domain (cột bên phải) |
| `CLOUDFLARE_API_TOKEN` | My Profile → API Tokens → Create Token → template **Workers AI** (quyền tài khoản *Workers AI*: Read, Edit) |

- Chạy trên máy: thêm hai dòng vào `.env` ở gốc repo (mẫu trong `.env.example`). `.env` không vào git.
- Phiên cloud của Claude Code: đặt hai biến trong phần biến môi trường của môi trường. Mạng phải cho phép
  `api.cloudflare.com`.
- Không dán token vào chat. Script không bao giờ in token hay ghi nó vào sidecar.

## Dùng

```bash
python scripts/gen_image.py "a knight with a round shield, flat magenta background" \
  --model flux-2-klein-4b --size 1024x1024 --png --name knight --versioned --out out/heroes/knight/source/design
```

| Cờ | Với flux-2-klein-4b |
|---|---|
| `--size` | mỗi cạnh 256–1920, bội số của 16 (mặc định của script 1024x1024) |
| `--n` | 1–4 ảnh, mỗi ảnh một lần gọi, seed tăng dần |
| `--seed` | cố định để vẽ lại đúng ảnh; bỏ trống thì ngẫu nhiên (seed ghi trong sidecar) |
| `--ref` | tối đa 4 ảnh, gửi thành `input_image_0..3`, tự thu nhỏ dưới 512x512. Prompt gọi chúng là "image 0", "image 1" |
| `--png` | lưu PNG (ảnh trả về được đổi định dạng nếu cần) |
| `--transparent` | không hỗ trợ: dùng nền magenta phẳng + `--png` như mọi ảnh nhân vật |
| `--quality` | bị bỏ qua (model chạy cố định 4 bước) |

## Giá và gói free

Theo trang giá Workers AI (đọc 2026-12-18): 26,05 neuron cho mỗi ô 512x512 của ảnh ra, 5,37 neuron cho mỗi ảnh `--ref`.
Ảnh 1024x1024 = 4 ô = khoảng 104 neuron. Gói free có 10.000 neuron mỗi ngày (đặt lại lúc 00:00 UTC, tức 7:00 giờ Việt Nam),
khoảng 96 ảnh 1024x1024. Quá mức đó cần gói Workers Paid, 0,011 USD cho 1.000 neuron (khoảng 0,0011 USD một ảnh 1024x1024).

`costs.csv` và sidecar ghi giá theo mức trả phí (`cost_usd`) và số neuron; trong hạn mức free thì thực tế là 0 USD.
Số neuron đã dùng trong ngày xem ở dashboard Cloudflare → Workers AI.

## Thêm model Cloudflare khác

Thêm một mục vào `MODELS` trong `scripts/workers_ai/client.py` (id `@cf/...`, neuron mỗi ô, giới hạn cạnh, số ảnh ref).
Model nhận JSON thay vì multipart thì cần thêm nhánh gửi trong `generate()`.
