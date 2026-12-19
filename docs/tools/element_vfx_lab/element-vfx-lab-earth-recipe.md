# Phòng thử VFX nguyên tố: công thức đất (Đất 2 và Đất 3, đã duyệt)

User duyệt "Đất 2" (núi đá trồi) và "Đất 3" (đường dư chấn) ngày 2026-12-18 ("chuẩn nha, đẹp", "đất 3 rất đẹp rồi"). Doc này giữ công thức để làm lại hoặc dùng lại cho hiệu ứng khác: dáng đá, màu, cách vẽ không viền, chuyển động, vết nứt, và các lỗi đã sửa. Code: `tools/element_vfx_lab/vfx_elements.js`, khối `EARTH` (phần "Earth 2" và "Earth 3"). Cấu hình lớp: `element-vfx-lab-guide.md` mục 2.11, 2.12 và §3. Ảnh tham khảo: `ref/vfx/earth-rocks/rock-sheet.png` (bộ đá vector) và `glowing-crack.png` (vết nứt phát sáng).

## 1. Viên đá (dùng chung cho cả hai thẻ)

1. **Dáng cố định, chọn từ bộ đá mẫu.** Mỗi dáng (`KIND`) là ba đa giác trong toạ độ đơn vị (ngang -1..1 nhân nửa bề rộng, dọc 0..-1 nhân chiều cao): viền ngoài, mặt đỉnh, mặt bên (bóng). Mặt trước là phần còn lại của viền ngoài.
   - `column`: trụ cao, đỉnh bằng.
   - `spire`: đá nhọn.
   - `block`: khối dẹt rộng, mặt đỉnh có bậc.
   - `boulder`: đá tròn.
   - `shard` (thêm cho Đất 3): đá mảnh dài, đỉnh lệch.
2. **Mỗi viên lệch nhẹ** khỏi dáng gốc (mỗi điểm dịch ±4 % ngang, ±3 % dọc, theo seed), có thể lật ngang. Đá lật vẫn giữ ánh sáng từ trên trái: mặt bên được dựng lại ở bên phải.
3. **Góc bo** (`round`): đường cong bậc hai qua từng góc (k 0,4 đến 0,5), không có góc nhọn sắc như dao.
4. **Không viền.** Hình đọc ra nhờ ba mặt khác độ sáng. Mỗi mặt là một dải chuyển màu dọc có một bậc gắt (tô cứng, chắc hơn lửa và nước):

| Mặt | Màu (trên xuống) | Bậc |
|---|---|---|
| Đỉnh | `#eec894` rồi `#dba970` | ở 60 % |
| Trước (cả hình) | `#c58a52`, `#ab7243`, rồi `#8f5a33` | ở 42 % |
| Bên (bóng, bên phải) | `#74472a`, `#5e3920`, rồi `#452814` | ở 50 % |

5. **Chi tiết vẽ trong hình** (cắt theo viền ngoài), đều là nét thuôn hai đầu tô kín, không phải nét viền:
   - 2 đến 3 vân sáng `#f7e2bb` (50 %) chạy từ mép đỉnh xuống mặt trước;
   - 2 đến 3 mẻ sáng (90 %) ở mép đỉnh;
   - 1 đến 2 rãnh tối `#4a2c18` (55 %) trên mặt bên;
   - chân tối dần vào đất: dải `#2e1b0e` từ 60 % ở mặt đất về 0 ở 30 % chiều cao.
6. **Đá nhỏ** (đá văng, sỏi; `smallRock`): nền `#ab7243`, một mặt sáng `#eec894`, một mặt tối `#5e3920`, góc bo, không viền.

## 2. Chuyển động (dùng chung)

1. **Giữ nguyên hình**: cả viên tịnh tiến ra khỏi đất, bị cắt ở mặt đất (`clip` tới chân + 3 px). Không co giãn, không đổi dáng.
2. **Trồi** chậm dần (`ease.outC`), không vượt rồi bật lại. Lúc trồi có rung nhẹ ±1,2 px, tắt dần.
3. **Lún** (`ease.inQ`) cũng giữ nguyên hình, sâu tới 105 % chiều cao.
4. **Đất đội lên ở chân** lúc trồi: hai mảng `lumpy` phẳng (`#5e3920` rồi `#8f5a33`), tắt khi lún.
5. **Vẽ từ sau ra trước** (sắp theo `dy`).

## 3. Vết nứt (dùng chung, cũng dùng cho Sét 2 với màu xanh)

1. **Hình nêm** (`crackPoly`): mỗi rãnh là một đường gấp khúc thẳng; bề rộng to ở gốc, nhọn ở đầu (`W0 * (1 - s)^0,85`), mở dần từ gốc ra (tham số `q`), đầu đang mở thì nhọn.
2. **Bốn tông, không viền đen:**
   - lòng rãnh tối `#24140a`;
   - thành xa (thành quay về phía người xem, chọn theo phía có y trung bình nhỏ hơn) sáng nâu `#6b4227`, rộng 55 % nửa bề rộng;
   - môi sáng mảnh `#d8b07f` (50 đến 55 %, 1 px) ở mép gần;
   - lòng rãnh phát sáng gần tâm: dải tròn `#ffe08a` rồi `#ff9a2e` rồi `#c2481a` nhạt về 0, bán kính 60 px (Đất 2) hoặc 14 đến 44 px (Đất 3), cắt trong rãnh; tắt sau khi đá trồi.
3. **Nhánh**: 1 đến 2 nhánh ba điểm từ một khúc giữa, mảnh hơn (4 đến 6 px), mở sau rãnh chính.

## 4. Đất 2: núi đá trồi

1. **Chín viên** xếp thành ngọn núi (toạ độ so với chân mục tiêu):

| Viên | dx, dy | Cao x rộng | Dáng |
|---|---|---|---|
| giữa, sau | 0, -14 | 170 x 34 | column |
| hai bên | -46, -6 / 48, -8 | 122 x 32 / 112 x 31 | spire (bên phải lật) |
| ngoài | -90, 4 / 92, 6 | 66 x 34 / 92 x 24 | block / column |
| trước | -18, 10 / 30, 12 | 54 x 36 / 52 x 30 | block / boulder |
| hai đầu | -130, 14 / 132, 16 | 40 x 28 / 44 x 24 | boulder |

2. **Nhịp**: đập 0,6 s; viên giữa trồi trước, viên ngoài trễ thêm `|dx| / 700` s; trồi 0,4 đến 0,6 s; lún từ 1,45 s trong 0,55 s; hiệu ứng dài 2,4 s. Nghiêng nhẹ ra ngoài (`dx * 0,0012` rad).
3. **Nứt**: 8 rãnh chính 3 đến 4 khúc, dài 95 đến 150 px, rộng 9 đến 13 px, cộng nhánh; mở dần trước cú đập (báo trước), sáng nhất lúc đập, tắt trong 0,6 s.
4. **Lớp** (sau 5 lớp bị bỏ ở vòng 10): Nứt đất, Sỏi nảy, Khối đá, Sóng đất, Bụi tung, Đá văng.

## 5. Đất 3: đường dư chấn

1. **Đường**: từ chỗ đập (x 36, trên chân mục tiêu 16 px) chéo nhẹ về phía người xem tới sau mục tiêu (x 360, dưới chân 10 px).
2. **Mười một cụm**, cỡ tăng theo `u^1,5` (u = 0..1): cao 20 đến 175 px, rộng `7 + cao * 0,19`. Khoảng cách giữa hai cụm là `0,35 + u^1,3` (đã chuẩn hoá theo cả đường), nên khoảng trống dãn theo cỡ và các viên to không dính thành một khối.
3. **Dáng**: hai cụm đầu là đá tròn, sau đó xen kẽ đá nhọn và đá mảnh dài. Khoảng 55 % số cụm (trừ hai cụm đầu) có thêm một viên nhọn nhỏ hơn (45 đến 60 % chiều cao) ở phía sau, nghiêng thêm 0,08 đến 0,2 rad.
4. **Nghiêng về phía trước** theo hướng dư chấn: `0,36 + 0,1u ± 0,05` rad (18 đến 29 độ). Viên **trượt ra theo trục nghiêng** của nó (`axis`), không phải thẳng đứng.
5. **Nhịp**: đập 0,32 s; cụm k trồi ở `0,36 + 0,055k` s; trồi trong `0,12 + 0,12u` s; lún từ `1,55 + 0,03k` s trong 0,4 s; hiệu ứng dài 2,3 s. Đất đội ở chân nhỏ (55 %).
6. **Rung màn hình** theo cỡ viên: `1 + 5u^2` px, tắt trong 0,14 s; cú đập 3 px.
7. **Ở mỗi chân**: chùm 3 đến 5 rãnh nứt (dài `14 + 46u` px, rộng `3 + 6u` px) mở 0,05 s trước khi viên trồi, lòng sáng cam tắt trong 0,5 s; quầng cam nhỏ 0,4 s; cụm bụi cát thấp, dẹt (`dustField`, tan trong `0,8 + 0,5u` s); `2 + 3u` viên đá nhỏ văng, rơi nặng (g 1150), nảy một lần.
8. **Rãnh chính** chạy dọc đường, rộng 5 px, mở đi trước các viên đá một chút.
9. **Lớp**: Cú đập (vòng sóng đất ở chỗ đập), Nứt đất, Ánh nứt, Khối đá, Bụi tung, Đá văng.

## 6. Lỗi đã sửa và quy tắc rút ra

| Lỗi | Cách sửa |
|---|---|
| Các tấm đá bản 1 giống nhau, toàn đá nhọn | Bốn dáng khác nhau xếp thành núi |
| Nét đen đậm ở viền đá: xấu | Bỏ hẳn viền; hình đọc ra nhờ ba mặt tô khác độ sáng |
| Đá nhạt sau khi vẽ lại | Đậm màu mặt trước và mặt bên |
| Ánh vàng lan cả rãnh nứt | Dải sáng tròn 60 px, tắt nhanh ra ngoài |
| Thành sáng của rãnh quá rộng, quá sáng | 55 % nửa bề rộng, màu `#6b4227`, chọn thành xa theo y trung bình |
| Đá Đất 3 dính thành một khối | Khoảng cách dãn theo cỡ, góc nghiêng nhỏ lại |
| Đất đội ở chân Đất 3 như cái đĩa | Thu nhỏ (55 %) |

Quy tắc:

1. Vật rắn giữ nguyên hình, chỉ tịnh tiến (và xoay nếu cần); mềm mại là việc của bụi và ánh sáng, không phải của đá.
2. Không viền đen trên vector phẳng; dùng ba mặt sáng, trung, tối và vài nét chi tiết sáng tối bên trong.
3. Chuyển màu cho vật rắn có một bậc gắt trong mỗi mặt; vật lỏng và ánh sáng thì chuyển màu mềm.
4. Một chuỗi vật to dần: khoảng cách cũng phải to dần theo cỡ, nếu không cuối chuỗi dính thành một khối.
5. Chuyển động có hướng (dư chấn): nghiêng vật theo hướng đi và cho vật trượt ra theo trục của nó.

## 7. Dùng lại cho băng (Băng 2 đến 5)

Bốn thẻ băng dùng chính hai thẻ này: cùng `build`, cùng lớp, chỉ đổi bảng màu đá, vết nứt và bụi lúc vẽ (thân băng trong suốt 80 %, quầng xanh nhạt, dải sáng chéo). Băng 4 và 5 đổi dáng đá sang ba dáng nhọn `fang`, `horn`, `crystal` chọn từ cùng bộ đá mẫu, đỉnh không bo. Chi tiết: `element-vfx-lab-guide.md` mục 2.15.
