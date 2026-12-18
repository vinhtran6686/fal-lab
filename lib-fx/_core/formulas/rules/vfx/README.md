# VFX theo từng loại

Mỗi loại hiệu ứng có một thư mục riêng: bản gốc đã đọc, số đo, luật riêng của loại đó, các bộ sinh và việc còn thiếu. Luật chung cho mọi loại
(lớp, nét mịn, cấp bậc màu, vòng đời, ánh sáng, cách đọc bản gốc) nằm ở [../README.md](../README.md) và các file 01-05.

| Loại | Thư mục | Bản gốc đã dựng | Bộ sinh | Trạng thái |
|---|---|---|---|---|
| **Slash** (nhát chém) | [slash/](slash/README.md) | `swirl-slash` (lửa, băng), `slash-trio` (xanh, hồng, vàng) | lưỡi liềm; xoay tại chỗ thường / nặng; chém trước mặt chữ C | có bộ sinh; user: slash đơn sinh mới 9-10/10 (2026-11-09) |
| **Explosion** (nổ / phun từ đất) | [explosion/](explosion/README.md) | `element-trio` (lửa phun, Arcane, Toxic) | chưa có | đọc xong, 10/10 |
| **Lightning** (sét) | [lightning/](lightning/README.md) | `lightning-2` (cung xanh, sét vàng đánh đất, sét xanh lớn; từ video), `lightning` (GIF nét mảnh) | `gen-lightning`: hình remake đặt quanh nhân vật, 6 dáng × 5 màu | **đạt** (2026-11-28), phong cách VFX chính |
| **Theo ảnh tham khảo** (rail, laser, đạn ném, nổ, bụi, nước) | [reference-formula.md](reference-formula.md) | 6 bảng vẽ tay của người dùng (2026-12-17, không lưu) | kind `rf_*` trong `draw/fxkit/layers/refstyle.py` | vòng 2, chờ người dùng xem |

Thêm loại mới: tạo `vfx/<loại>/README.md` theo cùng mẫu (bản gốc + profile + showcase, lớp và màu, vòng đời, luật, bẫy khi đọc, bộ sinh, việc còn
thiếu), dựng lại 2-3 GIF tham khảo của loại đó trước khi viết bộ sinh.
