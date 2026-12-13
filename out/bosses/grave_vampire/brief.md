# grave_vampire (Ma cà rồng mồ hoang)

style: heroic (`docs/styles/heroic-vector-style/`), tags: male, brute boss, dark, undead. Vẽ lại từ ảnh tham khảo `ref/style_board/boss_ref/vampire_brute_gaunt.png` (bản gửi model đã xoá chữ ký và nhãn: `.work/ref_clean.png`).

## Request
User (2026-12-14): boss cỡ trung, không quá lớn; gửi ảnh tham khảo, tạo lại master theo phong cách của dự án; lần này chỉ master. Chọn: size XL, style heroic, tay không giữ nguyên.

## Class / size
- Class: boss (`classes/boss.md`), tier XL, `{H}` 120 px, canvas 308x204 @1x
- Role: melee (mặc định, chưa hỏi); skills: chưa chọn (lần này chỉ master)

## Design note (preflight)
- Thân hình: gầy khỏe, ~4 đầu (ảnh gốc ~6,5 đầu; model kéo cao hơn số xin, chấp nhận 4-5), vai ngực rất lớn, tay rất dài tới gối, nắm đấm lớn, chân dài, chân trần.
- Một thứ khổng lồ: bờm tóc và râu đen (4 cụm + 3 cụm) cùng đôi nắm đấm. Tay không, không vũ khí.
- Tay: bên TRÁI ảnh (gần) nắm chặt buông bên hông; bên PHẢI ảnh (xa) xòe 4 móng vuốt cong, nghiêng trước ~20 độ.
- Trang phục (≤6 mảng): dây vải trắng chéo ngực, đai xám đá phiến, khố trắng dài tới gối rách 4 khấc, 4 vòng vàng + 1 nhẫn.
- Góc nhìn: ảnh gốc nhìn chính diện, vẽ lại nhìn nghiêng phải 30° (mục NOT visible đã viết).
- Khung: không có vũ khí cao hơn đầu; xin 66% chiều cao khung.
- Mặt: lông mày nhăn nặng, mắt trắng phát sáng, nanh 4 chiếc, tai nhọn.
- COLOUR PLAN (hex): da lục xám `#3C5C58 #6E9A8C #A6CCBF`; tóc râu xanh đen `#151826 #2C3040 #566078`; vải kem `#B7AE92 #EDE6CC`; đai `#2C2E3E #505468`; vàng `#A87A12 #F0B92E #FFE07A`; mắt và nanh `#F4FFFB`; điểm sáng `#FFF8E4`.
- Ước chi phí: 1 ảnh low 1024x1024 khoảng 0,016 USD.

## Asset manifest (boss, melee; lần này chỉ master)
| Slot | Trạng thái | Ghi chú |
|---|---|---|
| master | ⏳ | `source/design/master_v01.png` |
| view_front, view_back, icon | ❌ | chưa làm |
| walk_side/down/up, attack_side, death_side | ❌ | chưa làm |

## Review master_v01 (2026-12-14, 8/10)
- Đạt: bờm 4 cụm + râu, mắt trắng, nanh, dây vải chéo ngực, đai, khố rách, 4 vòng + nhẫn vàng, tay trái nắm đấm, tay phải 4 móng, nhìn nghiêng phải ~30°, nền magenta sạch, đọc rõ ở 120 và 60 px.
- Lệch: da xanh lục bão hoà hơn "lục xám nhạt" (hợp style heroic); thân ~5 đầu (dài hơn 4 xin); cao 90% khung, đỉnh bờm cách mép trên 4% (model vẽ to ~1,36 lần số xin như bảng đo); hai chân đều thấy gần đủ (chân xa không bị che nhiều). Chưa sửa; chờ người dùng.

## Skills (người dùng chọn 2026-12-14: đòn tay không, cơ bắp)
1. Claw Sweep: tay phải xoè móng quét từ sát đất lên trời về phía phải, thân và hông xoay theo.
2. Night Howl: ngửa đầu, ưỡn ngực, gầm; bờm dựng ra sau.
3. Lunge Bite: lao tới một bước dài, hai tay chộp, cúi đầu cắn xuống.
Đã thử (đều loại, đã xoá): ba clip ba con khác (t02: chỉ ý tưởng, t03: ý tưởng + sáng tạo: cả ba con làm cùng một động tác), và hai clip một con cho Claw Sweep (pose đỉnh vẽ tay xa nên clip kết thúc sai tay; bản không ảnh cuối cho tay đúng nhưng kết thúc đơ). Bài học ở `docs/scripts/lineup/lineup-heroes-skill-design.md`.
Giữ lại: clip chung ba con `source/video/skills_three_t01/clip.mp4` (768P 4 s, đầu vào `source/design/lineup_input_three.png`, prompt `source/video/prompts/skills_three_p01.txt`; trái = Claw Sweep, giữa = Lunge Bite, phải = Night Howl); người dùng chỉ giữ cú Lunge Bite (con giữa). Chưa tách khung.

## Video khác
- `source/video/walk_side_t02.mp4`: đi nghiêng phải, 480P 4 s, đúng hướng (bản đầu xoay về camera đã xoá). Chờ duyệt; cổng `feet`/`zoom` báo nhẹ, đoạn dùng được khung 23-51.

## Asset manifest (boss, melee)
| Slot | Trạng thái | Ghi chú |
|---|---|---|
| master | ⏳ | `source/design/master_v01.png` (người dùng khen "đẹp") |
| view_front, view_back, icon | ❌ | chưa làm |
| walk_side | ⏳ | clip `walk_side_t02`, chưa xuất khung |
| walk_down, walk_up, attack_side, death_side | ❌ | chưa làm |
| skill_lunge_bite_side | ⏳ | clip gốc `skills_three_t01` (con giữa), chưa tách khung, chưa có pose |
| skill_claw_sweep_side, skill_night_howl_side | ❌ | các lần thử đã loại |
