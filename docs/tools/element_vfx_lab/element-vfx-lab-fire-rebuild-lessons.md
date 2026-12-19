# Phòng thử VFX nguyên tố: bài học khi dựng lại lửa từ ảnh tham khảo

Doc này giữ công thức dựng lại lửa từ một ảnh gif tham khảo, những điểm user đã khen và các lỗi user đã chỉ ra cùng cách sửa (thẻ "Lửa tái tạo", "Lửa tái tạo 2", "Sét tái tạo", "Lửa 2 + sét" của `tools/element_vfx_lab/`). User duyệt "Lửa tái tạo 2" ngày 2026-12-18: đây là công thức chuẩn để dựng lại hiệu ứng từ ảnh tham khảo (lửa, rồi nước và các nguyên tố khác). Cách chạy và cấu hình lớp: `element-vfx-lab-guide.md` mục 2.8 và 2.9; bộ vector: `lib-fx/_core/formulas/vector/README.md`.

## 0. Công thức (đã duyệt)

1. **Chọn ảnh tham khảo** vẽ tay tốt, có nhiều lớp màu phẳng. Chép vào `lib-fx/_study/<tên>/reference.gif` (không vào git, không ghi tên game).
2. **Lập profile** `lib-fx/_core/formulas/vector/profiles/<tên>.json`: `vectorfx.py init`, cắt khung quanh hiệu ứng, phóng x2, `fit.mode = trace`, mỗi tông một lớp (từ tối đến sáng), thêm màu cho tới khi `check` báo phần không thuộc lớp nào dưới khoảng 5 %. Rồi `ingest`, `measure`.
3. **Tách hiệu ứng phụ** khỏi thân: phần mảnh, sống ngắn (sét, tia, vòng sát đất) cùng màu với lõi thì tách theo hình (mở hình bằng đĩa lớn, khối lớn nhất là thân) và theo thời gian (các hình trước va chạm là hiệu ứng phụ). Mỗi phần thành một hiệu ứng riêng.
4. **Lớp lồng nhau:** mỗi tông của một khối = chính nó và mọi tông sáng hơn bên trong; khói tối chạy tiếp ra sau thân và sau phần đã tách, lấp lỗ.
5. **Làm mượt trước khi lấy viền:** trung bình mặt nạ với hình trước và sau (0,25 / 0,5 / 0,25), nhòe (lõi 3,5 đến 4 px, khói 5 px), cắt ở 0,5, mở hình 2 px, bỏ mẩu và lỗ nhỏ. Hiệu ứng phụ chỉ nhòe nhẹ, không làm mượt theo thời gian.
6. **Lấy viền Bezier** bằng `smooth_simplify` (`sigma` 6, `corner_deg` 125, `merge_tol` 1,2; hiệu ứng phụ `sigma` 4, `corner_deg` 140), ghi path theo toạ độ phòng thử (`tools/element_vfx_lab/rebuild_burst2.py` là mẫu).
7. **Đổi màu theo thứ bậc sáng tối** của bản gốc: mỗi lớp một màu mới cùng độ sáng tương đối, khói chọn màu bổ túc với thân.
8. **Viền nhạt dần và quầng:** chính hình làm nhòe thật (bóng mờ canvas, hai tầng: gần và xa), cộng sáng; không dùng các vòng nét chồng nhau.
9. **Kiểm tra:** trên nền tối, sáng, cỏ, ở cỡ game; so từng khung với chuẩn "mảng lớn, mép cong đều, mũi nhọn gọn, không vụn".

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
