# Phòng thử VFX nguyên tố: bài học khi dựng lại lửa từ ảnh tham khảo

Doc này giữ những điểm user đã khen và các lỗi user đã chỉ ra ở hiệu ứng lửa dựng lại từ ảnh gif tham khảo (thẻ "Lửa tái tạo", "Lửa tái tạo 2", "Sét tái tạo" của `tools/element_vfx_lab/`), cùng cách làm tương ứng. Khi mọi điểm đều đạt, phần này được gộp vào kiến thức lửa chung của `lib-fx/` (bộ vector: `lib-fx/_core/formulas/vector/README.md`). Cách chạy và cấu hình lớp: `element-vfx-lab-guide.md` mục 2.8 và 2.9.

## 1. Điều đã được khen: giữ nguyên

1. **Dựng lại từ ảnh tham khảo bằng bộ tái tạo của repo là đúng hướng.** Lấy chính các lớp màu của bản vẽ tay (profile `smoke-burst`, chế độ `trace`) cho hình và nhịp đúng như designer vẽ, đẹp hơn hẳn tự vẽ lại bằng tay theo cảm nhận. Chỉ đổi màu theo đúng thứ bậc sáng tối (khói tím lam thành nâu tím, lõi lam thành đỏ cam, cam, kem vàng) là đủ ra lửa.
2. **Chi tiết liền mạch, không đứt gãy, không gấp khúc thì mịn mắt.** Ví dụ được khen: lúc lõi đã thắt thành dải chữ S, khói tan thành mảnh trăng khuyết (khoảng 1,5 s). Ở đó mỗi lớp là một mảng lớn với mép cong đều, mũi nhọn gọn, không có mẩu vụn. Đây là chuẩn cho mọi khung khác.
3. **Khói bổ túc với lửa** (nâu tím sau lõi cam) và **lõi nhiều tông lồng nhau** (đỏ cam ngoài, cam giữa, kem vàng trong) cho cảm giác lửa có khối mà vẫn là vector phẳng.

## 2. Lỗi đã chỉ ra và cách sửa

| Lỗi | Vì sao | Cách sửa (bản 2) |
|---|---|---|
| Mép giữa các lớp lõi răng cưa, lộn xộn (vụn cam, trắng lởm chởm trong dải đỏ) | Ảnh gif bị chấm nhiễu; mỗi lớp lấy viền riêng nên hai mép của hai tông kề nhau lệch nhau và để lại vụn | Lớp lồng nhau: mỗi lớp lõi = chính nó và mọi lớp trên nó, nên giữa hai tông chỉ có một đường mép. Làm mượt mặt nạ theo thời gian (trung bình với hình trước và sau, 0,25 / 0,5 / 0,25), làm nhòe, cắt ở 0,5, mở hình (bỏ gai mảnh), bỏ mẩu và lỗ nhỏ, rồi mới lấy viền Bezier |
| Quanh lửa đỏ có ba vòng sáng nhạt dần, nhìn phân tầng | Quầng sáng vẽ bằng ba nét dày trong suốt, mỗi nét là một bậc | Viền ngoài nhạt dần bằng một dải chuyển màu liền: chính hình lửa làm nhòe thật (bóng mờ của canvas), đỏ cam sát mép, đỏ sẫm loang xa hơn, cộng sáng lên nền |
| Sét lẫn trong lửa (chớp chữ V, tia bay chéo, tia cong hai bên, vòng sát đất màu trắng cam) | Ảnh gốc có cả sét và lửa cùng màu lõi | Tách thành hai hiệu ứng: lửa và khói phía sau; sét riêng để chơi kèm cho lửa có lực. Sét giữ mũi nhọn, không làm mượt theo thời gian (sét chỉ sống một hai hình) |

## 3. Quy tắc rút ra

1. Lấy hình từ bản vẽ tay tốt có sẵn, đừng tự nghĩ hình; việc của code là làm sạch và đổi màu.
2. Một mép, một đường: các tông của cùng một khối phải lồng nhau, không lấy viền từng tông riêng.
3. Nguồn bị nhiễu thì làm mượt cả theo không gian (nhòe mặt nạ) lẫn thời gian (hình kề), trước khi lấy viền, không phải sau.
4. Quầng sáng và viền nhạt dần là dải nhòe liền, không bao giờ là các bậc nét chồng nhau.
5. Mỗi hiệu ứng một việc: hiệu ứng phụ (sét, tia, vòng sát đất) tách riêng để dùng lại và chồng lên khi cần lực.
6. Mảng lớn, mép cong đều, mũi nhọn gọn, không vụn: đó là chuẩn để so mọi khung.
