# Phòng thử VFX nguyên tố

Bộ hiệu ứng nguyên tố cơ sở (lửa, sét, bóng tối, nước, mưa, đất, băng, độc, gió, ánh sáng) và các hiệu ứng trạng thái lặp liền bám trên thân (cháy, đóng băng, nhiễm độc, tê điện, ướt, trói gió) vẽ bằng Canvas 2D (0 USD); xem và bật tắt từng lớp, nút "Nhiều quân" để xem trên nhiều mục tiêu nhỏ, và các thẻ đánh lan trên nhóm sáu hình nộm (`vfx_spread.js`, công thức `docs/tools/element_vfx_lab/element-vfx-lab-spread-recipe.md`). Danh sách và công thức: `docs/tools/element_vfx_lab/element-vfx-lab-base-effects.md`.

- Chạy: mở `index.html` trong trình duyệt, hoặc `python -m http.server` trong thư mục này rồi mở `http://127.0.0.1:8000/`.
- Doc đầy đủ (nghiên cứu, cấu hình lớp từng nguyên tố, cách thêm nguyên tố): `docs/tools/element_vfx_lab/element-vfx-lab-guide.md`.
- Dựng lại dữ liệu lửa và sét từ ảnh tham khảo: `python tools/element_vfx_lab/export_burst.py` (bản 1), `python tools/element_vfx_lab/rebuild_burst2.py` (bản 2); cần các khung của `vectorfx.py ingest smoke-burst` trong `lib-fx/_study/` (ảnh gốc lưu ở `ref/vfx/fire-smoke-burst/reference.gif`, chép sang `lib-fx/_study/smoke-burst/reference.gif` trước khi ingest).
- Dựng lại nước té của đòn bắn nước: `python tools/element_vfx_lab/rebuild_water_shot.py`; ảnh gốc `ref/vfx/water-shot/reference.gif` (hoặc bản trong `lib-fx/_study/water-shot/`). Doc: `docs/tools/element_vfx_lab/element-vfx-lab-water-shot-rebuild.md`.
- Dựng lại hình xoáy chém của "Gió A": `python tools/element_vfx_lab/rebuild_wind_swirl.py` (ảnh gốc `ref/vfx/swirl-slash/frames/`, cần opencv, scipy, scikit-image). Các cách vẽ nét đã duyệt gom một chỗ: `docs/tools/element_vfx_lab/element-vfx-lab-stroke-techniques.md`.
- Dựng lại sáu mảnh năng lượng có khói của các thẻ "Gió B, E, F, G": `python tools/element_vfx_lab/rebuild_wind_refs.py` (ảnh gốc `ref/vfx/wind-refs/energy-smoke-blue.jpg`).
