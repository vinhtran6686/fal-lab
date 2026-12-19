# Phòng thử VFX nguyên tố: công thức hiệu ứng trạng thái (đã duyệt)

Hiệu ứng ở lại trên thân quân sau khi trúng đòn nguyên tố, lặp mãi tới khi hết trạng thái. User chốt ngày 2026-12-19. Có hai bộ, mỗi bộ sáu nguyên tố: **bộ bám trên thân** (Cháy, Đóng băng, Nhiễm độc, Tê điện, Ướt, Trói gió) và **bộ vòng quay** (các thẻ "(vòng quay)"). Code ở khối `STATUS` cuối `tools/element_vfx_lab/vfx_elements.js`; nguyên tắc chung ở guide mục 2.19, bảng lớp từng thẻ ở guide mục 3.

## 1. Ba yêu cầu chung

1. **Lặp liền.** Mỗi thẻ có `loop: true`, `hit: 0`, độ dài vòng `dur`. Mọi phần chuyển động là một "khe" lặp một lần mỗi vòng (`slots(n, T, life, seed)`, tuổi = thời gian chia lấy dư cho T) hoặc nhiễu lấy trên một đường tròn (`pn(t, T, seed, f)`); mảnh gió dựng lại dùng `per` của `drawPiece`. Khung cuối nối đúng khung đầu: kiểm bằng hiệu điểm ảnh giữa t = T và t = 0 (phải bằng 0) và bước qua chỗ nối không lớn hơn bước trong vòng.
2. **Đọc được khi nhiều quân cùng mang.** Xem bằng nút "Nhiều quân" (bảy quân cao khoảng 55 px, lệch nhịp). Không dùng trường nhiễu `field` / `paint`; trường metaball của lửa là ngoại lệ duy nhất (lưới 2,5 px, nhỏ).
3. **Trước và sau thân.** Thứ ở sau người vẽ ở lớp `back`; thứ trước người nhỏ, thấp, không che mặt. Màu phủ lên thân (ánh lửa, sương, độc, điện, ướt) cắt theo hình mục tiêu (`bodyPath`); trong game là mặt nạ alpha của sprite.

## 2. Bộ bám trên thân

| Thẻ (id) | Vòng | Công thức | Bài học từ các vòng duyệt |
|---|---|---|---|
| Cháy (`st_burn`) | 1,6 s | Trường metaball: 16 cụm lửa sau lưng và 4 cụm trước, mọc từ các gốc nằm sát trong viền thân (vai, sườn, sau đầu, chân), bốc lên 60 đến 90 px/s, kéo giãn theo hướng bay, nhỏ dần trong 0,38 đến 0,55 s; cắt ở ba mức (1; 2,1; 4) bằng `vstack` thành ba tông lồng nhau của "Lửa tái tạo 2" (#f0561c, #ffad3a, #fff1c6), tông trong lệch xuống 2 và 3,5 px; quầng là khối lửa làm nhòe; ánh cam hắt lên thân; khói mỏng trên ngọn | Lưỡi lửa rời trông như hình dán: dùng một khối lửa liền. Lửa phải ít và mỏng, không có tàn lửa. Gốc lửa ló ra ngoài viền thân thành chuỗi hạt tròn: đặt gốc vào trong viền |
| Đóng băng (`st_freeze`) | 2,4 s | Một viên đá của bộ đá mẫu `ref/vfx/earth-rocks/rock-sheet.png`: viên cao đỉnh bằng, góc bo (kiểu `column` của Băng 2), w 38, h 128, vẽ bằng bộ đá của khối EARTH (`VFX_KIT.rock`) với màu băng `ICE_RC`, nhạt 40 %; lòng viên băng sau lưng xanh rất nhạt; sương nhạt trên thân; dải sáng quét 0,9 s đầu vòng, sao lóe ở đỉnh giữa vòng, hơi lạnh rất nhạt | Mảnh băng nhọn quanh chân và khối hộp đều bị chê: dùng một viên đá có sẵn trong bộ mẫu, vẽ nhạt để thấy người bên trong. Viên lăng trụ nhọn (`crystal`) không hợp |
| Nhiễm độc (`st_poison`) | 2 s | Bọt độc ba tông của "Độc" nhiều cỡ mọc từ thân, nổi lên, vỡ thành vòng mảnh; bốn giọt độc rơi vào vũng ba tông dưới chân; bọt vỡ trên vũng; khí độc mờ; thân ngả xanh | Duyệt ở bản đầu |
| Tê điện (`st_shock`) | 1,2 s | Chín tia điện kiểu "Sét 2" (lõi trắng to, viền xanh mảnh, quầng hai tầng) nối nhau giữa hai điểm trên viền thân, đổi hình giữa chừng; quầng điện quanh viền thân; thân loé; tia lửa nhỏ; ba sao choáng quay trên đầu | Duyệt ở bản đầu |
| Ướt (`st_wet`) | 2 s | Giọt hạt lệ của quả cầu nước trượt dọc thân, bốn giọt nhỏ xuống vũng mỏng có gợn; thân sẫm, bóng, vệt sáng chạy dọc | Duyệt ở bản đầu; khó đọc nhất ở cỡ nhỏ |
| Trói gió (`st_windbind`) | 2 s | Hai vòng dựng lại của "Gió E" giữ chặt quanh gối và ngực (nhiễu đi vòng tròn), ba dải gió của "Gió C" chạy trên mỗi vòng, hai lá bay vòng | Duyệt ở bản đầu |

## 3. Bộ vòng quay

Sáu thẻ "(vòng quay)" (`st_burn_ring`, `st_freeze_ring`, `st_poison_ring`, `st_shock_ring`, `st_wet_ring`, `st_wind_ring`) dùng chung hàm `orbitCard` (khối STATUS, mục 7):

- Vòng dẹt ngang eo: tâm cao 42 px trên chân, bán kính 37 x 11, nhấp nhô nhẹ theo góc.
- Ba vật cách đều, quay đúng một vòng mỗi 1,6 s; mỗi vật kéo một đuôi thon hai tông dọc vòng (dài 1,6 rad, to ở đầu, nhọn ở cuối), quầng là đuôi làm nhòe.
- Nửa gần vẽ trước người; nửa xa vẽ sau người, nhỏ hơn (cỡ 0,95 so với 1,25) và nhạt hơn (55 %).
- Vật theo nguyên tố: ngọn lửa ba tông, mảnh băng hình thoi hai mặt, bọt độc ba tông, sao điện chớp nháy, giọt nước, lá theo dải gió.
- Thêm nguyên tố mới: chỉ cần màu đuôi (`outer`, `inner`, `glow`) và một hàm `item` vẽ vật.

## 4. Đưa vào game

Mỗi thẻ là một vòng lặp: xuất các khung của một vòng (ví dụ 24 khung mỗi giây), chia lớp `back` và lớp trước thành hai sheet để chèn sau và trước sprite quân. Màu phủ lên thân thay `bodyPath` bằng mặt nạ alpha của sprite. Đổi cỡ theo chiều cao quân (bản trong phòng thử làm cho mục tiêu cao khoảng 103 px logic).
