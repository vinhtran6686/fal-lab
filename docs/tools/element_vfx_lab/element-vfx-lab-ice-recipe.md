# Phòng thử VFX nguyên tố: công thức băng (Băng 2 đến 5, đã duyệt)

User duyệt bốn thẻ băng ngày 2026-12-18 ("chuẩn chỉnh rồi không cần sửa gì") và bỏ thẻ "Băng" cũ (gai băng trồi). Doc này giữ công thức để làm lại hoặc dùng lại. Code: `tools/element_vfx_lab/vfx_elements.js`, khối `Ice 2-5` ngay sau Đất 3 trong khối `EARTH`. Đá gốc và vết nứt: `element-vfx-lab-earth-recipe.md`. Ảnh đá mẫu: `ref/vfx/earth-rocks/rock-sheet.png`. Cấu hình lớp: `element-vfx-lab-guide.md` mục 2.15 và §3.

## 1. Cách làm: cùng thẻ đất, chỉ đổi bảng màu

1. **Không vẽ lại.** "Băng 2" và "Băng 3" dùng chính `build` và các lớp của Đất 2 và Đất 3: bố cục, chuyển động, nứt, nhịp y hệt.
2. **Đổi màu lúc vẽ.** Hàm `theme(src, extra, descs, sharpMap)` chép thẻ đất. Khi vẽ từng lớp, nó tạm thay ba bảng (`RC` màu đá, `CR` màu vết nứt, `LDUST` bụi) bằng bảng băng rồi trả lại. Vì thế ba bảng này là `let`, không phải `const`.
3. **Khối nhọn** ("Băng 4 (nhọn)", "Băng 5 (nhọn)"): `sharpMap` đổi dáng đá rồi dựng lại hình; phần còn lại vẫn là thẻ đất.

## 2. Màu băng (`ICE_RC`, `ICE_CR`, `ICE_DUST`)

Ánh sáng vẫn từ trên trái, ba mặt tô cứng có bậc như đá.

| Phần | Màu |
|---|---|
| Đỉnh | `#f6fdff` xuống `#d8f3ff` |
| Mặt trước | `#aee4fb`, `#82caf1`, `#56a3db` |
| Mặt bên | `#4a8fcb`, `#3570ae`, `#27548f` |
| Vân, mẻ | trắng; rãnh `#1f4c84`; chân `#163f70` |
| Đất đội ở chân | tuyết sương `#bfe0f0`, `#e6f6fd` |
| Vết nứt | lòng `#10243a`, thành xa `#3d709a`, môi `#e2f7ff`, lòng rãnh trắng rồi `#7fdcff` rồi `#2f86e0` (thay cho cam) |
| Bụi | sương băng trắng xanh |

## 3. Trong suốt và ánh băng

1. Thân khối vẽ ở 80 % (`RC.alpha`): thấy mờ nền và mục tiêu phía sau.
2. Quầng xanh nhạt `#9fe6ff` nhòe 10 px quanh hình (`RC.halo`).
3. Hai dải sáng chéo trắng (28 % và 16 %) trong thân như ánh khúc xạ (`RC.shine`).
4. Không viền, như đá của Đất 2 và 3.

## 4. Khối nhọn

Ba dáng mới chọn từ cùng bộ đá mẫu, đều có `sharp: 1` (góc bo 0,12 thay cho 0,5 nên đỉnh sắc):

1. `fang`: đá tam giác (hàng trên của bộ mẫu).
2. `horn`: đá nhọn lệch một bên (hàng hai, bên phải).
3. `crystal`: lăng trụ cao như viên trụ bên phải nhưng đỉnh nhọn; hẹp hơn 18 %, cao hơn 8 %.

Mặt sáng là mặt vát bên trái đỉnh, mặt tối là phần bên phải.

| Thẻ | Gốc | Đổi dáng |
|---|---|---|
| Băng 4 (nhọn) | Đất 2 (núi đá trồi) | trụ và khối dẹt thành `crystal`, đá nhọn tù thành `fang`, đá tròn thành `horn` |
| Băng 5 (nhọn) | Đất 3 (đường dư chấn) | đá tròn thành `horn`, đá mảnh dài thành `crystal`, đá nhọn tù thành `fang` |

## 5. Lưu ý

1. Trên nền cỏ, quầng chân màu xanh lơ cộng sáng của Băng 3 và Băng 5 hơi ngả xanh lá; user chưa góp ý, giữ nguyên.
2. Thời gian vẽ mỗi khung khi thử: Băng 2 khoảng 60 ms, Băng 4 khoảng 42 ms, Băng 3 khoảng 22 ms, Băng 5 khoảng 9 ms.

Quy tắc: muốn một nguyên tố mới có cùng dáng với một hiệu ứng đã duyệt thì mượn nguyên thẻ đó và chỉ đổi bảng màu lúc vẽ; đổi dáng bằng cách thay loại khối, không viết lại cách vẽ.
