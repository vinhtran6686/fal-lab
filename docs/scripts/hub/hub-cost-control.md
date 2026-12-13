# scripts/hub: duyệt chi phí fal.ai khi Claude chạy trong Asset Hub

Hai module dùng chung cho các script trả phí khi chúng chạy trong một phiên Claude của Asset Hub (`docs/tools/asset_hub/asset-hub-guide.md`, mục "Tab Claude"). Ngoài Hub chúng không làm gì: chạy script từ terminal hay VS Code như cũ.

| File | Việc |
|---|---|
| `scripts/hub/charge.py` | `charge(amount, what)`: gọi ngay trước request trả phí. Có `HUB_URL` trong môi trường (phiên Hub truyền xuống mọi tiến trình con) thì hỏi Hub và chờ; Hub từ chối thì script thoát trước khi gửi gì tới fal.ai. Không có `HUB_URL` thì bỏ qua |
| `scripts/hub/cost_gate.py` | ước giá một dòng lệnh shell mà không chạy nó: `python scripts/hub/cost_gate.py "<lệnh>"` in JSON `{paid, usd, items, quality, note}` |

## Ai gọi `charge`

| Script | Chỗ gọi | Số tiền |
|---|---|---|
| `scripts/gen_image.py` | trước `fal_client.subscribe` | `estimate_cost(model, quality, size, prompt) × n` |
| `scripts/fal_video.py video` | trước khi upload và `submit` | `estimateUsd` của request (giá model × số giây) |
| `scripts/motion_proxy/text2motion.py` | trước vòng seed | giá model × số seed (giá chưa biết: Hub luôn hỏi) |
| `*.run.py` của route reference-to-video (`out/heroes/surya/.../skill_rising_uppercut_side_t01.run.py`, `out/heroes/moon_crane/.../skill_sweep_ref_t01.run.py`: mẫu để chép) | trước `fal_client.subscribe` | 0,05 USD × số giây |

`charge(amount, what, quality)`: quality khác `low` thì Hub luôn hiện thẻ (quy tắc cost guard của `CLAUDE.md`). Script mới gọi fal.ai phải gọi `charge` trước request trả phí; system prompt của phiên Hub nhắc điều này. Lớp thứ hai: `cost_gate.py` coi mọi lệnh có `fal_client`, `fal-ai/`, `minimax/` hoặc chạy một `*.run.py` là trả phí, giá chưa biết, nên luôn hiện thẻ. Giới hạn còn lại: một đoạn Python tự nạp `.env` và gọi fal mà không nêu các chữ đó thì không bị chặn bằng code.

## Hub quyết định thế nào (`tools/asset_hub/agent.py`)

- **Lệnh Bash** (mod `tools/asset_hub/mod` gửi mọi lệnh tới `/api/agent/gate`): `cost_gate.py` ước giá. Không trả phí → chạy. Trả phí, quality low, giá biết được và ≤ **ngưỡng mỗi lệnh** (mặc định **0,05 USD**, chỉnh trong ⚙ của tab Claude) và còn trong ngân sách phiên và ngày → chạy **không hỏi** (một ảnh low khoảng 0,014 USD luôn dưới ngưỡng này; muốn xem từng ảnh trước khi vẽ thì bật ⚙ "Luôn xem và sửa prompt trước khi vẽ" hoặc hạ ngưỡng về 0). Còn lại (giá không biết vì vòng lặp, quality medium/high, quá ngưỡng) → thẻ "Lệnh trả phí cần duyệt"; duyệt thì phiên có một khoản cho phép (số đã duyệt + 10 %, hiệu lực 30 phút) để các `charge` của lệnh đó trừ dần.
- **Khoản chi** (`/api/agent/charge`): trong khoản cho phép, hoặc ≤ ngưỡng mỗi lệnh và còn ngân sách → cho; còn lại → thẻ "Khoản chi fal.ai cần duyệt". Đây là chốt thật: vòng lặp 3 ảnh gọi `charge` 3 lần.
- Mọi khoản đã cho ghi vào `out/.work/hub_sessions/ledger.jsonl` (phiên, ngày, số tiền, việc); ngân sách ngày cộng từ sổ này. `out/costs.csv` vẫn do script ghi như cũ.
- `cost_gate.py` chạy thành tiến trình riêng: Hub không nạp `.env`, và phiên Claude chạy với môi trường đã bỏ `FAL_KEY` (script tự nạp `.env` khi cần).
