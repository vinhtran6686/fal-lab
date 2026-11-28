# pale_seraph · skill 2 cape_storm (bản xem, chưa phải sheet chính thức)

Tách từ `out/heroes/_lineups/heroic_ref_five/source/video/skill2_t01/clip.mp4` (ô thứ 3), 107 khung, 24 fps, neo chân, cắt vùng 340 × 261 px
(cửa sổ tách `x 40-380, y 495-756`). Đã dọn theo `out/heroes/_lineups/heroic_ref_five/prep/pale_seraph/skill2_t01.edits.json`: khử ám tím
của nền magenta, làm nét, xoá mũi tên của ash_ranger lọt sang ô (khung 48-51).

| File | Nội dung |
|---|---|
| `cape_storm.gif` | thân, không hiệu ứng, nền tối, cỡ tách (thân ~174 px) |
| `cape_storm_x2.gif` | như trên, phóng ×2 để xem / gửi công cụ làm nét |
| `cape_storm_sheet.png` | 107 khung xếp lưới 11 cột (nền trong suốt), theo thứ tự trái sang phải, trên xuống dưới |
| `cape_storm_sheet_white.png` | lưới trên nền trắng |
| `cape_storm_fx_prism_blue.gif` | kèm Charge v2 (Prism Spark xanh), xem `lib-fx/_core/formulas/rules/vfx/lightning/README.md` §8 |

Pha: 0-11 lấy đà, 12-33 cuộn áo xoay, 34-47 bung áo, 48-80 áo hạ, 81-106 về đứng. Làm nét bằng code (`enhance_x2`) user thấy không khá hơn
nhiều (2026-11-28); đang thử làm nét bên ngoài (ChatGPT) với các file này. Sheet chính thức (`video_to_sheet.py`) xuất sau khi chốt khung.
