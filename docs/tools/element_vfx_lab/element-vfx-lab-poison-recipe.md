# Phòng thử VFX nguyên tố: công thức độc ("Độc" và "Đầu lâu độc", đã duyệt)

User duyệt "Độc" (bùn độc nổ bọt) và "Đầu lâu độc" (đầu lâu độc bay tới) ngày 2026-12-18 ("Chuẩn rồi, lưu lại công thức độc nha. Tốt lắm."). Doc này giữ công thức để làm lại hoặc dùng lại: màu, cách vẽ không viền, bùn dính, vũng, khí, đầu lâu, lưỡi lửa độc, và các lỗi đã sửa. Code: `tools/element_vfx_lab/vfx_elements.js`, khối `POISON` ("Độc") và `POISON 2` ("Đầu lâu độc"). Cấu hình lớp: `element-vfx-lab-guide.md` mục 2.14 và §3. Ảnh phác thảo hình dáng: `ref/vfx/poison/poison-sketches.png`.

## 1. Màu (dùng chung)

1. **Một họ xanh độc, không có tím.** Bản cũ có vệt tím, user thấy xấu; bỏ hẳn.
2. **Không viền tối.** Mép của mỗi khối là chính màu thân nhạt dần ra nền, không phải một nét đậm hơn.
3. **Dải màu mềm** (độ mềm của `lut` 0,1 đến 0,12). Các bậc màu cách xa nhau để hoà vào nhau, không thành vòng bậc thang.

| Dùng cho | Dải màu |
|---|---|
| Bùn (`LGOO`) | `#3f9e3c` trong suốt, rồi `#45a83e`, `#62c447`, `#8fdf58`, `#c4f57a`, `#efffd0` |
| Vũng (`LPOOL`) | `#5cc04a` trong suốt ở mép, `#4aa83f` 55 %, `#2f8236` 68 %, `#276f30` 72 % ở lòng |
| Khí độc (`LGAS`) | `#2e6e3c` trong suốt, `#3d8a44` 20 %, `#5aac4c` 30 %, `#98d85e` 38 % chỗ đặc |
| Đầu lâu và lưỡi lửa (`PZ`) | sâu `#0f3d24`, đậm `#1f7034`, giữa `#3aae46`, thân `#76da4e`, sáng `#b8f46a`, nhạt `#eeffc8`, quầng `#7dff52`, khói `#173f2a` |

## 2. "Độc": bùn độc nổ bọt

1. **Nhịp**: chạm ở 0,55 s, dài 2,4 s. Báo trước 0,55 s: gò bùn (9 cục metaball) phồng lên và rung theo nhiễu, bọt nhỏ sủi lệch nhịp. Vỡ không chớp mạnh (chớp xanh nhỏ 0,1 s).
2. **Bùn dính** (metaball): 15 cục to (bán kính 6 đến 13 px) và 18 giọt nhỏ (2,5 đến 4,5 px) bay ra theo parabol, trọng lực 900. Mỗi cục to kéo một đuôi 1 đến 3 khối nhỏ hơn bay trễ 0,035 s mỗi khối, nên giãn thành sợi rồi đứt. Chạm đất thì bẹt chậm trong 0,35 s (cao còn 38 %, rộng 1,7 lần), nằm lại và teo dần.
3. **Ánh sáng giả** trên bùn: so mật độ hai điểm chéo nhau (trên trái, dưới phải) để làm sáng phía trên trái; vẫn qua dải màu mềm, không có viền.
4. **Vũng**: trường nhiễu quanh chân mục tiêu, bán kính 110 px, mép loang theo nhiễu và trôi chậm. Loang ra có vượt quá trong 0,4 s, co lại một phần tư, tan 0,4 s cuối.
5. **Khí độc**: trường mật độ, các cụm khí bốc lên theo dòng nhiễu xoáy, mép bị nhiễu ăn mòn, ở lại lâu nhất.
6. **Bọt vỡ trên vũng**: bọt trong mờ, không viền, có một chấm sáng; phình rồi vỡ thành 4 đến 7 giọt nhỏ bắn lên rồi rơi.
7. **Bào tử**: chấm sáng xanh chanh trôi lên, nhấp nháy theo nhiễu.

## 3. "Đầu lâu độc": đầu lâu bay tới

1. **Đường bay**: từ trái vào ngực mục tiêu trong 0,6 s theo vòng cung nhẹ (võng lên 28 px). Đầu lâu nghiêng theo hướng bay và lắc nhẹ.
2. **Đầu lâu**: một hình đơn vị dùng chung (sọ tròn, hàm bo góc, hai hốc mắt, hốc mũi tam giác, ba răng). Thân chuyển từ nhạt ở đỉnh qua sáng xuống thân; hốc xanh sâu; quầng là chính hình làm nhòe. Không viền.
3. **Lưỡi lửa độc**: năm dải thuôn mọc sau đầu. Mỗi khúc đi sau khúc trước 0,016 s trên chính đường bay và lắc ngang theo sóng, nên lưỡi uốn theo vòng cung chứ không thẳng. Lưỡi sau sẫm (giữa, đậm rồi sâu), lưỡi trước sáng (sáng, thân, giữa); mỗi lưỡi chuyển màu từ gốc ra ngọn và trong suốt ở ngọn.
4. **Khói đuôi**: chuỗi hình bầu dục dọc 0,3 s đường bay vừa qua, càng cũ càng to và trôi lên; chỉ vẽ phần nhòe của chúng màu khói xanh đen.
5. **Trúng**: sao gai độc 8 cánh dài ngắn xen kẽ, chân cong mềm, đầu nhọn, hai tông chồng nhau, bung trong 0,08 s có vượt quá rồi thu và tan trong 0,3 s; một đầu lâu nhỏ mờ trong lòng sao; khói vỡ tỏa ra (8 cụm, nở to, trôi lên, tan trong 0,8 s); giọt độc hình giọt lệ văng ra và rơi.
6. **Bùn văng như "Độc"**: 11 cục và 12 giọt nhỏ bay ra từ chỗ trúng, chép nguyên hàm bùn dính, dải màu và ánh sáng giả của "Độc"; rơi xuống, bẹt, nằm lại trên vũng và teo dần.
7. **Vũng to như "Độc"**: cùng trường nhiễu bán kính 110 px và cùng dải màu; loang có vượt quá trong 0,4 s khi trúng.
8. **Nhịp**: chạm ở 0,65 s, dài 2,4 s (để bùn kịp nằm trên đất).

## 4. Cách vẽ không viền (dùng chung cho hiệu ứng vector)

1. Hình khép kín là đường cong bezier qua các điểm (Catmull-Rom); chỉ đầu gai giữ góc nhọn.
2. Hai tông chồng nhau: khối ngoài đậm hơn, khối trong nhỏ hơn và sáng hơn; mỗi khối một gradient tuyến tính mượt.
3. Quầng = chính hình đó làm nhòe: vẽ hình ra xa ngoài canvas, chỉ để bóng nhòe (`shadowBlur`) rơi vào đúng chỗ; cộng sáng.

## 5. Lỗi đã sửa và quy tắc rút ra

| Lỗi | Cách sửa |
|---|---|
| Vệt tím không đẹp | Một họ xanh, bỏ bảng tím |
| Viền tối và gradient đục như các bản cũ | Mép là màu thân nhạt dần, dải màu mềm, bọt bỏ nét viền |
| Quầng vẽ theo hình của khung trước (vệt sáng lệch sau đầu lâu) | Lớp dùng hình của lớp khác phải đứng sau lớp đó |
| Vũng dưới đầu lâu nhỏ quá | Dùng đúng vũng của "Độc" |
| Đầu lâu trúng xong chỉ có toé, thiếu sức nặng | Thêm bùn văng rơi xuống nằm lại như "Độc" |
| Hai thẻ "Độc nổ gai" và "Vũng độc sủi" | User bỏ |

Quy tắc:

1. Khi một hiệu ứng đã được duyệt, hiệu ứng cùng nguyên tố mượn nguyên phần của nó (vũng, bùn, dải màu) thay vì vẽ lại theo cách khác.
2. Không viền trên vector phẳng; đọc hình bằng hai tông và quầng nhòe.
3. Vật lỏng chuyển màu mềm; chỉ vật rắn mới có bậc gắt.

## 6. "Dải độc" (vòng 15, duyệt vòng 16)

Dải độc chảy loang sát mặt đất như một vũng nước dài, đầu dải là thùy tròn, theo ảnh concept `ref/vfx/poison/poison-stream-concept.png`, không đầu lâu. Dùng lại bảng `PZ`, cách vẽ không viền (mục 4), và dải màu vũng của "Độc" cho vết đất thấm. Chi tiết: `element-vfx-lab-guide.md` mục 2.16.
