# Đòn bắn nước: dựng lại từ ảnh tham khảo (bản cơ bản)

Vòng 7 của phòng thử VFX nguyên tố (`tools/element_vfx_lab/`). Ảnh tham khảo (gif 800 x 450, 30 ms một hình, nằm ở
`lib-fx/_study/water-shot/reference.gif`, không vào git) là một đòn bắn nước trên nền cỏ: vòng nước ở chỗ bắn, đạn bay
tới mục tiêu khoảng 0,6 s, nước té ra khi trúng (12 hình, 0,36 s), giọt bắn tan thêm vài hình. Đòn lặp lại ba lần y hệt
(hình 37 đến 72, rồi cộng 66 và 132).

User yêu cầu (2026-12-18): tách hai phần. Nước té làm theo cơ chế của lửa (nhiều hình dạng khác nhau, hình mịn, nét mịn);
đạn là một đường đạn màu xanh nước, sau này dùng lại được (thu nhỏ để bắn nhiều viên liên tiếp, đổi đường bay). Làm bản
cơ bản trước rồi cải tiến sau.

## 1. Bốn thẻ

| Thẻ | Là gì |
|---|---|
| Đạn nước | chỉ phần đạn, bay ngang khung |
| Nước té | chỉ phần nước té ở mục tiêu, cỡ lớn để soi |
| Đòn bắn nước | vòng bắn, đạn bay, trúng, nước té, giọt bắn |
| Loạt đạn nước | ví dụ dùng lại: bốn viên cỡ một nửa, vòng cung khác nhau, cách nhau 0,12 s, mỗi viên té nước thu nhỏ |

Thẻ "Nước" (cột nước phun, vòng 3) giữ nguyên.

## 2. Nước té: dựng lại theo công thức của lửa

`python tools/element_vfx_lab/rebuild_water_shot.py` (dưới một phút) ghi `vfx_water_shot_data.js`. Khác với lửa ở chỗ đọc lớp:

1. Nền có vân cỏ nên không dùng bảng màu của profile: nền là trung vị của các hình trống (74 đến 99), và ba lần lặp của
   đòn được lấy trung bình để bớt nhiễu chấm của gif.
2. Vùng quanh mục tiêu được nhòe nhẹ, phóng to 4 lần (cubic), rồi chia bốn tông theo độ khác nền và độ xanh:
   trắng (sáng), xanh nhạt, xanh dương, và "deep" (mọi chỗ ngả xanh khác nền: quầng quanh chớp lúc đầu, hơi nước tối về sau).
3. Đuôi đạn còn trong 4 hình đầu của nước té được cắt (đạn đã vẽ bằng code); chấm sáng của chính quả cầu mục tiêu bị bỏ.
4. Từ đây là công thức đã duyệt của lửa (`element-vfx-lab-fire-rebuild-lessons.md` §0): lồng lớp (xanh chứa xanh nhạt
   chứa trắng, deep chứa tất cả), nhòe (3 đến 6 px của mặt nạ), cắt ở 0,5, mở hình 2 px, bỏ mẩu và lỗ nhỏ,
   `smooth_simplify` (`sigma` 5, `corner_deg` 135: giữ mũi nhọn của các tia nước hơn lửa một chút).
5. Toạ độ lưu theo px ảnh gốc x4, tính từ tâm mục tiêu, nên đặt nước té ở đâu và cỡ nào cũng được.

Trong phòng thử: ba tông phẳng tô màu thuần (`#2f78dc`, `#86d4f4`, `#effcff`), nhạt dần từ hình 4 như ảnh gốc; quầng của
phần sáng và hơi nước tối là hình nhòe thật (bóng canvas vẽ từ ngoài khung), không có vòng phân tầng.

## 3. Đạn và vòng bắn: vẽ bằng code

Ở ảnh gốc đạn chỉ cao khoảng 25 px và bị nhiễu chấm, dựng lại sẽ thô, còn user cần đổi cỡ và đường bay, nên đạn vẽ bằng
code theo số đo của ảnh: đầu hình liềm xanh ngọc viền trắng, thân xanh thon về sau, đuôi là các dải xanh đậm thon dần
đan chéo thành chữ X, quầng xanh mềm quanh đầu, vài giọt rơi lại phía sau. Đuôi dài ra từ 30 lên 140 (px ảnh gốc) khi
bay, rồi co vào chỗ trúng trong 0,09 s. Mọi mép là đường kín làm tròn bằng Chaikin.

Dùng lại trong `vfx_elements.js` (khối WATER SHOT):

- `shot(A, B, t0, fl, s, h, seed)`: một đòn từ A tới B, bắn lúc `t0`, bay `fl` giây, cỡ `s`, vòng cung cao `h` px (0 là thẳng).
- `mkLayers(shots, splashScales, opt)`: các lớp cho một hay nhiều đòn; `opt.noSplash`, `opt.noLaunch` bỏ phần tương ứng.
- Hàm rời: `bullet`, `bulletGlow`, `trailDrops`, `launch`, `splashBody`, `splashGlow`, `splashHaze`, `splashDrops`.

## 4. Việc có thể cải tiến sau

- Nước té mới có bốn tông; ảnh gốc còn bọt li ti và gợn sáng trong mảng nước.
- Hơi nước tối còn nhạt trên nền sáng.
- Đạn chưa có đuôi uốn theo đường cong (đạn bay vòng cung vẫn là thân thẳng xoay theo hướng bay).
- Vòng bắn mới là một elip mảnh; ảnh gốc có thêm tia nước bắn ngược ở chỗ bắn.
