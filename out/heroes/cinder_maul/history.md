| date | sheet/still | vNN | model | score | approved/rejected/final/awaiting user | issue | change for next version | requested by (pipeline/user: "...") |
|---|---|---|---|---|---|---|---|---|
| 2026-11-27 | master | v01 | gpt-image-2 low (ref: ảnh tham khảo lật ngang) | 8.5 | approved (user: "đẹp đó -> chốt") | thiết kế khớp ảnh gốc (mũ mào đỏ, búa 3 khối đá + ngọc cam, ngực trần + dây, váy vải rách, áo choàng); khe mắt cam; đọc tốt ở 84/60 px; chiếm 95% chiều cao khung (mục tiêu ~70%), lề dưới 26 px | nếu cần: thu nhỏ vào khung (miễn phí) thay vì vẽ lại | user: "vẽ lại master image cho nhân vật này dựa trên ảnh tham khảo" |

## 2026-12-13: Asset Hub
- `attack_side`: ✅ clip attack_t01 (chưa tách khung) → ⏳ exported 17 hình @15, hit 11 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner). Khung: `out/heroes/_lineups/heroic_ref_five/prep/cinder_maul/*.seq.json`
- `death_side`: ✅ clip death_t01 (chưa tách khung; bỏ khung có lửa) → ⏳ exported 16 hình @15 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner). Khung: `out/heroes/_lineups/heroic_ref_five/prep/cinder_maul/*.seq.json`
- `run_side`: ✅ clip run_t01 (chưa tách khung) → ⏳ exported 7 hình @15 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner). Khung: `out/heroes/_lineups/heroic_ref_five/prep/cinder_maul/*.seq.json`
- `death_side`: ⏳ exported 16 hình @15 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner) → ✅ exported 16 hình @15 (Asset Hub 2026-12-13: khung chọn tự động; sửa trong Frame Tuner) (duyệt 2026-12-13)
- `attack_side`: ⏳ exported 17 hình @15, hit 11 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner) → ✅ exported 17 hình @15, hit 11 (Asset Hub 2026-12-13: khung chọn tự động; sửa trong Frame Tuner) (duyệt 2026-12-13)
- `run_side`: ⏳ exported 7 hình @15 (Asset Hub 2026-12-13: khung chọn tự động, chờ duyệt; sửa trong Frame Tuner) → ❌ exported 7 hình @15 (Asset Hub 2026-12-13: khung chọn tự động; sửa trong Frame Tuner) (trả lại 2026-12-13)
