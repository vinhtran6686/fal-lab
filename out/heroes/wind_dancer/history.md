| date | sheet/still | vNN | model | score | verdict | issue | change for next version | requested by |
|---|---|---|---|---|---|---|---|---|
| 2026-10-17 | master | v01 | gpt-image-2 low | 7 | rejected | face and clothes too detailed (swirl patterns), blade is a blobby swirl, soft shading on scarf | simpler face, no patterns, flat fills | user: "/fal-image hero nữ có biệt tài sử dụng gió --creative" |
| 2026-10-17 | master | v02 | gpt-image-2 low | 7.5 | rejected | face detailed, scarf shading soft, legs mid-stride, not a neutral stance | same | same |
| 2026-10-17 | master | v03 | gpt-image-2 low | 7.5 | rejected | eyes closed, chunky hands, soft sheen on blade | - | pipeline |
| 2026-10-17 | master | v04 | gpt-image-2 low | 8 | awaiting user | blade nearly touches top edge; legs thin, about 4 heads tall; faint softness on scarf | none yet | pipeline |

## 2026-12-13: đưa về main
- Lấy từ nhánh cũ `ccr-b7b162c8-vo0rkh` (2026-10-17), đổi `design/` → `source/design/`, `raw/` → `source/video/`, thêm mục Asset manifest vào brief, chi phí vào `out/costs.csv`. Ứng viên chưa duyệt vẫn còn: duyệt và xoá trong Asset Hub.

## 2026-12-13: Asset Hub
- `master (= idle)`: ⏳ v01-v04 ứng viên → ✅ v01-v04 ứng viên (duyệt 2026-12-13)
