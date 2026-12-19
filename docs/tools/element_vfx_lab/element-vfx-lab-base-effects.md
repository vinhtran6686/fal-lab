# Phòng thử VFX nguyên tố: bộ hiệu ứng cơ sở (đã duyệt)

Ngày 2026-12-18 user chốt bộ hiệu ứng nguyên tố trong `tools/element_vfx_lab/` làm **hiệu ứng cơ sở** để sau này làm skill: mỗi skill lấy một thẻ ở đây, đổi cỡ, đường bay, vị trí hoặc màu, chứ không vẽ lại từ đầu. Các thẻ cũ bị chê (Lửa "Cột lửa bùng", Nước "Cột nước phun", Gió "Lốc xoáy", Bóng tối "Hố bóng tối") đã bị xoá khỏi phòng thử cùng ngày.

Tất cả vẽ bằng Canvas 2D, 0 USD, không gọi fal.ai. Code ở `tools/element_vfx_lab/vfx_elements.js` (mỗi nguyên tố một khối có chú thích đầu khối), máy vẽ chung `vfx_engine.js`, dữ liệu dựng lại từ ảnh ở các file `vfx_*_data.js`. Cấu hình lớp từng thẻ: §3 của `element-vfx-lab-guide.md`.

## 1. Bảng hiệu ứng

| Nguyên tố | Thẻ (id) | Công thức | Ảnh tham khảo |
|---|---|---|---|
| Lửa | "Lửa tái tạo 2" (`burst2`) | `element-vfx-lab-fire-rebuild-lessons.md` | `ref/vfx/fire-smoke-burst/reference.gif` |
| Sét đi kèm lửa | "Sét tái tạo" (`burst_bolt`), "Lửa 2 + sét" (`burst2_full`) | `element-vfx-lab-lightning-recipe.md` §1 | như lửa |
| Bóng tối | "Bóng tối 2" (`shadow2`): lửa tái tạo 2 đổi màu tím đen | guide mục 2.17 | như lửa |
| Nước | "Đạn nước", "Nước té", "Đòn bắn nước", "Loạt đạn nước", "Quả cầu nước", "Nước té 2", "Đòn bắn nước 2", "Loạt cầu nước", "Cầu nước lớn", "Đòn cầu nước lớn" (`water_*`) | `element-vfx-lab-water-shot-rebuild.md` §1 đến §4 | `ref/vfx/water-shot/reference.gif` |
| Mưa | "Mưa nước xối", "Mưa nước nhẹ", "Mưa nước theo dải" (`water_rain*`) | `element-vfx-lab-water-shot-rebuild.md` §5 | không có |
| Sét | "Sét 2" (`lightning2`) | `element-vfx-lab-lightning-recipe.md` §2 | `ref/vfx/lightning/` |
| Đất | "Đất 2" (`earth2`), "Đất 3" (`earth3`) | `element-vfx-lab-earth-recipe.md` | `ref/vfx/earth-rocks/rock-sheet.png`, `glowing-crack.png` |
| Băng | "Băng 2" đến "Băng 5" (`ice2` đến `ice5`) | `element-vfx-lab-ice-recipe.md` | như đất |
| Độc | "Độc" (`poison`), "Đầu lâu độc" (`poison_skull`), "Dải độc" (`poison_stream`) | `element-vfx-lab-poison-recipe.md` | `ref/vfx/poison/poison-sketches.png`, `poison-stream-concept.png` |
| Ánh sáng | "Ánh sáng" (`light`), bản vòng 1 user khen; "Ánh sáng 2" (`light2`), vẽ lại theo cách đã duyệt (chờ duyệt) | guide §3 "Ánh sáng: Cột sáng thánh"; `element-vfx-lab-review-2026-12-19.md` §6 | không có |
| Gió | "Gió A" đến "Gió H" (`wind_a` đến `wind_h`) | `element-vfx-lab-stroke-techniques.md` | `ref/vfx/wind-refs/`, `ref/vfx/swirl-slash/` |
| Trạng thái (lặp liền) | "Cháy", "Đóng băng", "Nhiễm độc", "Tê điện", "Ướt", "Trói gió" (`st_*`) và sáu bản "(vòng quay)" (`st_*_ring`) | `element-vfx-lab-status-recipe.md` | đá băng: `ref/vfx/earth-rocks/rock-sheet.png` |
| Đánh lan trên nhóm hình nộm | mười thẻ "Lan: …" (`sp_*`) và năm trạng thái mới "Choáng", "Chậm do nước", "Chậm do băng", "Suy yếu bóng tối", "Suy yếu ánh sáng" (vòng quay) | `element-vfx-lab-spread-recipe.md` | không |

Ngày 2026-12-19 (sửa sau rà soát) hai thẻ chỉ để so là "Lửa tái tạo" (`burst`, bản 1) và "Sét" (`lightning`, vòng 1) đã bị bỏ khỏi phòng thử; code của chúng còn trong `vfx_elements.js` vì các khối sau dùng lại hàm. Các sửa nước té, mưa, đất, băng, bóng tối, độc ngày đó ghi ở `element-vfx-lab-review-2026-12-19.md` §6.

## 2. Hai cách vẽ đã duyệt (dùng cho hiệu ứng mới)

1. **Dựng lại từ ảnh tham khảo** (lửa, sét đi kèm, nước té): tách khung ảnh, vẽ lại từng lớp màu thành đường Bezier mượt bằng bộ tái tạo vector của repo (`lib-fx/_tools/vectorfx.py`), làm mượt mỗi lớp cùng hai hình kề trước sau, lồng các lớp lõi vào nhau, viền ngoài nhạt dần bằng nhòe thật. Đổi màu bằng bảng màu, giữ nguyên hình. Lệnh: `python tools/element_vfx_lab/rebuild_burst2.py` (cần các khung của `python lib-fx/_tools/vectorfx.py ingest smoke-burst`; ảnh gốc chép từ `ref/vfx/fire-smoke-burst/reference.gif` sang `lib-fx/_study/smoke-burst/reference.gif`), `python tools/element_vfx_lab/rebuild_water_shot.py` (đọc thẳng `ref/vfx/water-shot/reference.gif` khi không có bản trong `lib-fx/_study/`).
2. **Vẽ bằng code theo phong cách vector phẳng** (đạn và cầu nước, mưa, sét 2, đất, băng, độc): hình khép kín bezier, không viền tối, hai đến ba tông chồng nhau với gradient mượt, quầng là chính hình làm nhòe (vẽ hình ra ngoài canvas, chỉ để bóng nhòe rơi vào), chất lỏng chuyển màu mềm, vật rắn tô cứng có bậc.

## 3. Dùng lại cho skill

1. **Đổi màu**: hiệu ứng dựng lại nhận bảng màu (ví dụ `smokeLayers(tag, cols, lut)` và `fireLayers(cols, glow)` trong khối `BURST 2`); đất nhận bảng `RC`, `CR`, `LDUST` qua hàm `theme` (cách băng được làm).
2. **Đổi cỡ, đường bay, số lượng**: đạn và cầu nước vẽ bằng code theo tham số (cỡ, đường bay, số viên), xem `element-vfx-lab-water-shot-rebuild.md` §3 và §4; mưa đổi cường độ (số hạt mỗi giây) và vùng (tròn hoặc dải).
3. **Đổi dáng nhưng giữ cách vẽ**: đổi loại khối (`KIND` của đá) hoặc đường tâm (dải độc), không viết lại cách tô.
4. Khi đưa một hiệu ứng vào nhân vật, dùng quy trình của `lib-fx/` (neo ở chân, xem ở cỡ game H = 60 px).

## 4. Quy tắc chung rút ra từ các vòng duyệt

1. Khi user khen cách vẽ của một hiệu ứng, giữ nguyên cách vẽ và chỉ thay hình và màu.
2. Không viền tối trên vector phẳng; đọc hình bằng hai tông và quầng nhòe.
3. Một lớp dùng hình của lớp khác phải đứng sau lớp đó trong danh sách (hoặc tính hình chung qua `memo` mỗi khung).
4. Nghĩ theo vật lý trước khi vẽ: chất lỏng rơi xuống đất và chảy thành vũng, khối rắn giữ nguyên hình khi trồi, sét tắt liền một mạch.
5. Xem mọi hiệu ứng trên ba nền (tối, sáng, cỏ) trước khi báo xong.
