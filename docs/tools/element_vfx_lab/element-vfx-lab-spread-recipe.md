# Phòng thử VFX nguyên tố: công thức đánh lan trên nhóm hình nộm (đã duyệt)

Đòn nguyên tố trúng một nhóm quân rồi lan sang các quân khác theo cách riêng của từng nguyên tố; quân trúng mang vòng trạng thái và đi khác đi. User duyệt ngày 2026-12-19. Code ở `tools/element_vfx_lab/vfx_spread.js` (nạp sau `vfx_elements.js`); năm trạng thái mới ở khối `STATUS` mục 8 của `vfx_elements.js`.

## 1. Khung chung

- **Nhóm sáu hình nộm** (`FORM`) đi sang trái như quân trên đường thủ thành, cỡ 0,5 đến 0,66 theo độ xa (`kOf`), lắc bước theo quãng đã đi. Khoảng cách trên đất tính với hệ số dẹt `KS = 0,62`.
- **Thẻ nhóm** có `multi: true`: engine bỏ mục tiêu đơn và thẻ tự vẽ hình nộm (bóng đổ nằm yên trên đất khi thân bị hất lên). Nút "Nhiều quân" không áp dụng cho thẻ nhóm.
- **Dùng lại thẻ đã duyệt**: `play(c, card, tt, back)` vẽ các lớp của một thẻ khác tại một điểm, thu nhỏ (bỏ lớp `distort`). Đòn đứng trên đất (đá, lửa nổ, lốc) là "đồ vật" xếp chung thứ tự xa gần với hình nộm.
- **Mỗi quân** (`group().spec`): `hit` (lúc trúng, chớp sáng màu của nguyên tố), `sts` (vòng trạng thái, hiện ra có nảy 0,3 s và thu lại khi hết), `mult(t)` (hệ số tốc độ: chậm `slowM`, đứng `stopM`), `off(t)` (bị hất, nâng, đẩy lùi), `lean`, `tint` (thân ngả màu), `jit` (giật).
- **Ba lớp**: vết trên đất (sau mọi thứ), hình nộm và trạng thái cùng đồ vật (xếp theo độ xa), đường lan (trước mọi thứ).

## 2. Mười thẻ

| Thẻ (id) | Đòn mở đầu | Cách lan | Trạng thái và chuyển động |
|---|---|---|---|
| Lan: Lửa (cầu lửa) `sp_fire_ball` | Cầu lửa ba tông bay vòng cung, nổ bằng "Lửa tái tạo 2" x0,6 | Vòng lửa thấp chạy ra 280 px/s tới tầm 118 px, ngọn lửa nhỏ trên vòng | "Cháy (vòng quay)", bị hất nhẹ ra ngoài; quân ngoài tầm không sao |
| Lan: Lửa (đất cháy) `sp_fire_ground` | Vùng đất sém có khoảng mười ngọn lửa ba tông | Quân đi 30 px/s, bước vào vùng là bắt lửa | Cháy tới cuối, kể cả khi đã ra khỏi vùng |
| Lan: Sét (dây chuyền) `sp_lightning` | "Sét 2" x0,78 | Tia kiểu "Sét 2" (bộ `VFX_KIT.bolt2`) nhảy từ ngực quân sang ngực quân gần nhất chưa bị đánh, mỗi bước 0,15 s, sao chớp chỗ chạm | "Tê điện (vòng quay)", giật và đứng 0,6 s |
| Lan: Đất (choáng) `sp_earth` | "Đất 2" x0,42 giữa nhóm | Vòng nứt mảnh có khe vàng chạy 230 px/s, bụi theo vòng, ba phiến đá bật dưới chân | Hất lên 0,38 s, "Choáng (vòng quay)" 2,1 s, đứng lắc lư |
| Lan: Nước (làm chậm) `sp_water` | "Đòn bắn nước 2" x0,72 trúng quân đầu | Giọt nước to bay vòng cung sang quân trong tầm 190 px, "Nước té 2" x0,38 chỗ chạm | "Chậm do nước (vòng quay)", tốc độ còn 35 % |
| Lan: Băng (làm chậm) `sp_ice` | "Băng 4 (nhọn)" x0,4 | Mảng sương băng loang 200 px/s tới quân xa nhất rồi tan, chỉ còn sương dưới chân | "Chậm do băng (vòng quay)", sương leo lên thân, tốc độ còn 22 % |
| Lan: Gió (đẩy lùi) `sp_wind` | "Gió C" x0,62 chạy ngược chiều quân | Lốc quét qua cả nhóm | Bị cuốn 0,6 s, ném lùi 64 px, "Trói gió (vòng quay)" đứng yên 1,6 s |
| Lan: Độc (lây lan) `sp_poison` | "Độc" x0,55 | Quân bệnh sau 0,55 s khạc bọt độc sang quân lành gần nhất (quân đầu khạc hai lần), "Độc" x0,28 chỗ rơi | "Nhiễm độc (vòng quay)", thân ngả xanh |
| Lan: Bóng tối (suy yếu) `sp_dark` | "Bóng tối 2" x0,5 giữa nhóm | Tua tối ba tông lượn trên đất 380 px/s tới chân từng quân, chạm rồi rút | "Suy yếu bóng tối (vòng quay)", khuỵu nhẹ |
| Lan: Ánh sáng (suy yếu) `sp_light` | "Ánh sáng" x0,55 trên một quân | Tia sáng thẳng vàng lõi kem tách từ ngực quân đó sang ngực mọi quân khác | "Suy yếu ánh sáng (vòng quay)", khựng 0,25 s |

Gió (đẩy lùi rồi trói) và độc (lây như bệnh) là cách Claude đề xuất; user duyệt cùng cả bộ.

## 3. Năm trạng thái mới (dạng vòng quay)

`orbitCard` nay nhận hình học riêng (`cy` độ cao trên chân, `rx`, `ry`, `T`, `bob`, `size`) và `mark(c, t, front)` để vẽ thêm (dấu trên đầu, màu trên thân).

- **Choáng** `st_stun_ring`: vòng nhỏ trên đỉnh đầu (cao 112, 18 x 5), ba sao năm cánh vàng hai tông, một vòng mỗi 1,2 s.
- **Chậm do nước** `st_slow_water`, **chậm do băng** `st_slow_ice`: vòng dẹt sát đất quanh bàn chân (30 x 9), quay chậm 3,2 s một vòng; vũng nước hoặc mảng sương dưới chân; chân ngả xanh từ dưới lên.
- **Suy yếu bóng tối** `st_weak_dark`, **suy yếu ánh sáng** `st_weak_light`: vòng eo; lửa tím chúc ngọn xuống hoặc mảnh sáng vàng hình thoi; khiên vỡ đôi trên đầu (nửa sáng, nửa tối, khe nứt zigzag, hai nửa thở ra vào) là dấu "chịu thêm sát thương"; thân sẫm tím hoặc hắt vàng.

## 4. Đưa vào game

Trong game mỗi quân tự mang trạng thái của nó, nên thẻ nhóm chỉ là bản trình diễn cách lan: phần cần xuất là đòn mở đầu (thẻ gốc), đường lan (vòng lửa, tia sét nối, vòng nứt, giọt nước bay, mảng sương, tua tối, tia sáng, bọt độc) vẽ giữa hai điểm hoặc quanh một tâm, và vòng trạng thái lặp liền (xuất như `element-vfx-lab-status-recipe.md` mục 4). Luật lan (tầm, tốc độ lan, thứ tự gần nhất, thời gian chậm hoặc choáng) là số liệu của game, lấy theo bảng trên.
