# Phòng thử VFX nguyên tố

Chín hiệu ứng nguyên tố vẽ bằng Canvas 2D (0 USD), cộng lửa, sét và đòn bắn nước dựng lại từ ảnh tham khảo; xem và bật tắt từng lớp.

- Chạy: mở `index.html` trong trình duyệt, hoặc `python -m http.server` trong thư mục này rồi mở `http://127.0.0.1:8000/`.
- Doc đầy đủ (nghiên cứu, cấu hình lớp từng nguyên tố, cách thêm nguyên tố): `docs/tools/element_vfx_lab/element-vfx-lab-guide.md`.
- Dựng lại dữ liệu lửa và sét từ ảnh tham khảo: `python tools/element_vfx_lab/export_burst.py` (bản 1), `python tools/element_vfx_lab/rebuild_burst2.py` (bản 2); cần các khung của `vectorfx.py ingest smoke-burst` trong `lib-fx/_study/`.
- Dựng lại nước té của đòn bắn nước: `python tools/element_vfx_lab/rebuild_water_shot.py`; cần ảnh `lib-fx/_study/water-shot/reference.gif` (không vào git). Doc: `docs/tools/element_vfx_lab/element-vfx-lab-water-shot-rebuild.md`.
