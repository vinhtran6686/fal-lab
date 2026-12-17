# Phòng thử VFX nguyên tố: nghiên cứu và cấu hình lớp

Trang `tools/element_vfx_lab/index.html` vẽ chín hiệu ứng nguyên tố (lửa, nước, băng, sét, đất, gió, độc, ánh sáng, bóng tối) bằng Canvas 2D, không gọi fal.ai (0 USD). Bộ này làm mới từ nghiên cứu, độc lập với `lib-fx/` và các công thức có sẵn trong repo: không dùng chung code, không dùng chung bảng màu. Doc này ghi lại các nguyên tắc đã nghiên cứu, cấu hình lớp của từng nguyên tố và cách thêm nguyên tố mới.

## 1. Chạy

- Mở thẳng `tools/element_vfx_lab/index.html` trong trình duyệt, hoặc `python -m http.server` trong thư mục đó rồi mở `http://127.0.0.1:8000/`.
- Trang có: thẻ chọn nguyên tố, khung xem 480 x 480 (đơn vị logic), nút Phát / Dừng, Phát lại, Lặp, tốc độ 1x / 0,5x / 0,25x, thanh kéo thời gian, thanh ba nhịp (báo trước, va chạm, tan biến), nền tối / sáng / cỏ, mục tiêu (hình nhân xám), rung màn hình, cỡ game (mục tiêu cao khoảng 60 px, đúng cỡ nhân vật trong game).
- Danh sách lớp: bật tắt từng lớp, nút "Riêng" để xem một lớp đứng một mình, thanh thời gian của lớp (vạch mờ là lúc va chạm), một câu nói lớp làm việc gì.

## 2. Nguyên tắc đã nghiên cứu

Nguồn: 80.lv "VFX staples: shape, color and motion", 80.lv "VFX production tips: animation and colors", 80.lv "Constructing VFX worthy of League of Legends", chủ đề mẹo màu sắc trên diễn đàn realtimevfx.com, sách *Elemental Magic* (Joseph Gilland). Phần dưới là tóm tắt bằng lời của mình, áp vào bộ này.

### 2.1 Nhịp: báo trước, va chạm, tan biến

- **Báo trước** cho người chơi biết sắp có gì và ở đâu: tụ hạt, vòng phép, vết nứt, nền tối lại. Độ dài báo trước là một phần của tính cách nguyên tố (sét 0,5 s nhưng đánh tức thì; đất 0,6 s, nặng nề nhất; ánh sáng 0,6 s, trang nghiêm).
- **Va chạm** ngắn, khoảng 0,1 đến 0,15 s: chớp sáng, sóng xung kích, rung màn hình. Đây là khung sáng nhất, to nhất, tương phản cao nhất.
- **Tan biến** chậm hơn, tương phản thấp, độ mờ thấp; các lớp tắt lệch nhau (lõi tắt trước, khói và hạt tắt sau) để hiệu ứng không "biến mất cái bụp".
- Chuyển động dùng đường cong ease (ra nhanh vào chậm khi bùng, vào nhanh khi sụp), có vượt quá rồi dừng ở vật cứng (băng, đá).

### 2.2 Chồng lớp theo vai

Mỗi lớp làm một việc và đọc được khi đứng riêng. Các vai dùng trong bộ:

| Vai | Việc | Hoà màu thường dùng |
|---|---|---|
| Vết đất | neo hiệu ứng xuống đất, tạo nền tối cho phần sáng | thường |
| Báo trước | tụ lực, chỉ chỗ sắp nổ | cộng màu (năng lượng) hoặc thường (vật chất) |
| Thân | hình chính, khối lớn nhất, đọc được trên mọi nền | thường |
| Lõi | điểm sáng nhất, mắt nhìn vào đầu tiên | cộng màu |
| Quầng sáng | nguồn sáng soi xung quanh, mờ, rộng | cộng màu |
| Phụ | vòng, vương miện, mảnh, sóng: cho lực và kích thước | tuỳ chất liệu |
| Hạt, tia lửa | chi tiết, vật lý (trọng lực, lực cản), kéo dài sau va chạm | cộng màu với năng lượng, thường với vật chất |
| Khói, tan biến | mang hiệu ứng ra đi, tương phản thấp | thường |
| Chớp | khung va chạm | cộng màu (bóng tối: chớp tối) |
| Méo | gợn không khí (nhiệt, sóng, khúc xạ) | méo (vẽ lại từng dải ảnh lệch đi) |

### 2.3 Màu

- **Thang giá trị:** mỗi nguyên tố có dải 7 màu từ tối đến trắng. Độ sáng quyết định chỗ mắt nhìn: lõi sáng nhất, thân giữa, viền tối nhất.
- **Đổi sắc theo độ sáng:** lửa càng sáng càng ngả vàng, băng càng sáng càng nhạt và lạnh, sét có lõi trắng viền xanh tím. Không chỉ làm sáng một màu lên.
- **Cộng màu chỉ cho ánh sáng:** thân vẽ thường để còn hình trên nền sáng (cộng màu trên nền sáng thành trắng và mất màu). Lõi, quầng, tia, chớp cộng màu. Ánh sáng là ngoại lệ có thêm lớp "Mép vàng" vẽ thường để giữ màu vàng trên nền sáng.
- **Nền tối làm sáng nổi hơn:** vết cháy dưới lửa, nền tối lại trước sét, vũng tối dưới bóng tối. Hiệu ứng tối (bóng tối, độc) cần ánh sáng phía sau và viền sáng mới đọc được trên nền tối.
- **Màu nhấn đối nhau, dùng ít:** độc xanh lá với tím, ánh sáng vàng với viền xanh lạnh, đất nâu với một ánh vàng trong khe nứt.
- **Độ bão hoà cao ở giữa dải, thấp ở hai đầu:** vùng tối và vùng trắng ít màu, vùng giữa đậm màu nhất.

### 2.4 Ngôn ngữ hình theo nguyên tố

| Nguyên tố | Hình | Chuyển động |
|---|---|---|
| Lửa | giọt ngược, chữ S, lưỡi nhọn | đi lên, rung rinh, tách mẩu |
| Nước | vòng cung, parabol, khối tròn | lên rồi rơi theo trọng lực, bắn gợn |
| Băng | góc cạnh, tam giác, mặt phẳng | bật ra, vượt quá, đứng im, nứt vỡ |
| Sét | gấp khúc, chẻ nhánh | tức thì, nháy, đổi hình, đánh lại |
| Đất | khối vuông vức, răng cưa | tích lực chậm, trồi nhanh, rơi nặng, rung |
| Gió | đường cong, xoắn ốc, vệt mảnh | liên tục, đều, cuốn vật theo |
| Độc | tròn méo, bọt, giọt | chậm, phình, vỡ, ở lại lâu |
| Ánh sáng | hình học sạch, thẳng đứng, đối xứng | đập xuống, thu hẹp, bay lên chậm |
| Bóng tối | xúc tu, khói, hướng vào tâm | hút vào, tăng tốc, sụp |

## 3. Cấu hình lớp của từng nguyên tố

Bảng dưới lấy từ `vfx_elements.js` (lớp sau mục tiêu đứng đầu, rồi các lớp trước mục tiêu theo thứ tự vẽ). "Sống" là khoảng thời gian lớp được vẽ, tính từ đầu hiệu ứng.

### Lửa: Cột lửa bùng

Dài 2,00 s, va chạm lúc 0,42 s. Dải màu (tối đến sáng): `#4a0c06` `#9a1d0c` `#d63d18` `#f2752a` `#ffad3a` `#ffde74` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Giọt nước ngược và đường cong chữ S, mọi thứ đi lên. Lưỡi lửa nhọn ở đỉnh, tách ra thành mẩu nhỏ rồi tắt.
- **Màu:** Đỏ thẫm ở rìa, cam ở giữa, vàng rồi trắng ở lõi: càng sáng càng ngả vàng. Thân vẽ thường (không cộng màu) để còn đọc được trên nền sáng; lõi, quầng và tàn lửa mới cộng màu.
- **Nhịp:** Báo trước 0,42 s (tàn tụ về, mặt đất ấm lên), bùng nhanh trong 0,15 s, cháy rung rinh, tắt dần từ hai bên vào giữa, khói kéo dài sau cùng.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vết cháy (sau mục tiêu) | Vết đất | thường | 0,42 đến 2,00 | Mảng đất cháy sẫm dưới chân: neo hiệu ứng xuống đất và tạo nền tối cho lửa sáng lên. |
| Khói (sau mục tiêu) | Tan biến | thường | 0,57 đến 2,00 | Khói nâu sẫm bốc lên sau lửa, độ mờ thấp, tương phản thấp: mang hiệu ứng ra đi mà không giành chú ý. |
| Tàn tụ về | Báo trước | cộng màu | 0,00 đến 0,47 | Đốm tàn xoáy vào điểm nổ, mặt đất ấm dần: người chơi biết chỗ sắp cháy. |
| Thân lửa | Thân | thường | 0,40 đến 1,80 | Các lưỡi lửa hình giọt ngược: lớp đỏ thẫm bên ngoài, lớp cam bên trong. Lưỡi giữa cao nhất, tắt dần từ hai bên vào. |
| Lõi nóng | Lõi | cộng màu | 0,40 đến 1,80 | Phần trong cùng vàng trắng, cộng màu: điểm sáng nhất, mắt nhìn vào đây đầu tiên. |
| Quầng sáng | Quầng sáng | cộng màu | 0,30 đến 1,70 | Ánh cam lớn, mờ, rung theo nhịp lửa: lửa phát sáng nên phải soi sáng xung quanh. |
| Sóng xung kích | Phụ | cộng màu | 0,42 đến 0,82 | Vòng cam chạy nhanh trên mặt đất lúc bùng: cho cú nổ có lực và kích thước. |
| Tàn lửa | Hạt | cộng màu | 0,42 đến 2,00 | Tàn nhỏ bay lên (trọng lực âm), chậm dần vì lực cản, nguội từ vàng sang đỏ rồi tắt. |
| Chớp bùng | Chớp | cộng màu | 0,42 đến 0,56 | Một chớp vàng trắng rất ngắn (0,14 s) đúng khung va chạm: đánh dấu giây phút mạnh nhất. |
| Hơi nóng | Méo | méo | 0,42 đến 1,80 | Không khí phía trên lửa gợn sóng nhẹ: chi tiết nhỏ nhưng làm lửa có nhiệt. |

### Nước: Cột nước phun

Dài 2,10 s, va chạm lúc 0,50 s. Dải màu (tối đến sáng): `#061a38` `#0c3b7c` `#1670c4` `#2ea4ea` `#7fd8ff` `#d2f5ff` `#ffffff`, màu nhấn `#2ea4ea`.

- **Hình:** Vòng cung và đường parabol, khối tròn. Nước nặng: đi lên rồi rơi xuống theo trọng lực, giọt kéo dài theo hướng bay, chạm đất thì bắn gợn nhỏ.
- **Màu:** Xanh dương đậm ở thân, sáng dần lên xanh nhạt và trắng ở bọt và chỗ phản chiếu. Nước không tự phát sáng: thân vẽ thường, chỉ ánh phản chiếu và gợn mới cộng màu, quầng sáng rất nhẹ.
- **Nhịp:** Báo trước 0,5 s (gợn sóng co vào, bọt sủi), phun lên trong 0,22 s, đứng 0,2 s, đổ sụp theo trọng lực, giọt rơi lả tả, vũng nước rút dần.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng nước (sau mục tiêu) | Vết đất | thường | 0,50 đến 2,10 | Vũng nước loang rồi rút: cho thấy nước có khối lượng và ở lại một chút sau cú đánh. |
| Gợn co và bọt sủi | Báo trước | thường | 0,00 đến 0,50 | Vòng gợn co vào tâm và bọt nhỏ sủi lên: báo trước mà không cần ánh sáng. |
| Cột nước | Thân | thường | 0,50 đến 1,40 | Thân chính: cột thon dần, mép gợn, viền xanh đậm để đọc được trên nền sáng, dải giữa nhạt hơn cho cảm giác trong. |
| Vương miện bắn | Phụ | thường | 0,50 đến 1,10 | Vành tia nước bắn ra quanh chân cột, đầu mỗi tia có giọt sắp tách. Tia phía sau tối hơn: độ sáng tạo chiều sâu. |
| Giọt nước | Hạt | thường | 0,50 đến 2,10 | Giọt bay theo parabol, kéo dài theo vận tốc, có chấm sáng; chạm đất thì nở thành gợn nhỏ. |
| Bọt trắng | Phụ | thường | 0,50 đến 1,80 | Bọt trắng mềm ở chân cột: giá trị sáng nhất của nước nằm ở đây, nơi va chạm. |
| Gợn lan | Phụ | cộng màu | 0,50 đến 1,70 | Bốn vòng gợn lan ra nối tiếp nhau trên mặt đất: nhịp đều, mỏng dần. |
| Ánh phản chiếu | Lõi | cộng màu | 0,50 đến 1,40 | Vệt sáng trắng mảnh chạy dọc cột: nước đọc ra "ướt" nhờ những điểm phản chiếu này, không nhờ quầng sáng. |
| Ánh nước | Quầng sáng | cộng màu | 0,45 đến 1,50 | Quầng xanh rất nhẹ: nước không phát sáng, chỉ cần một chút để tách khỏi nền tối. |
| Chớp nước | Chớp | cộng màu | 0,50 đến 0,60 | Chớp nhỏ, nhạt, ngắn: va chạm của nước mềm hơn lửa và sét. |
| Khúc xạ | Méo | méo | 0,50 đến 1,50 | Mặt đất quanh chân cột gợn méo như nhìn qua lớp nước. |
| Hơi nước | Tan biến | thường | 0,85 đến 2,10 | Hơi nước nhạt trôi đi, độ mờ thấp: kết thúc êm. |

### Băng: Gai băng trồi

Dài 2,30 s, va chạm lúc 0,55 s. Dải màu (tối đến sáng): `#0a1730` `#1c4a8a` `#3a86cc` `#6ec4f0` `#b8ecff` `#e8fbff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Góc cạnh, đường thẳng, tam giác. Gai mọc "bật" ra rồi đứng im (cứng), có hai mặt sáng tối như tinh thể; cuối cùng nứt và vỡ thành mảnh.
- **Màu:** Xanh lạnh, độ bão hoà thấp ở vùng sáng: xanh đậm, xanh lam, xanh nhạt, trắng. Mặt bên trái sáng, bên phải tối, viền xanh đậm: khối đọc rõ trên mọi nền. Lấp lánh trắng là điểm nhấn.
- **Nhịp:** Báo trước 0,55 s (sương giá lan trên đất, hơi lạnh hút vào), gai bật lên rất nhanh 0,12 s có vượt quá rồi dừng, đứng yên lâu, nứt 0,2 s rồi vỡ vụn và tuyết rơi.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Sương giá (sau mục tiêu) | Vết đất | thường | 0,05 đến 2,30 | Tinh thể băng lan nhánh trên mặt đất trong lúc chờ: vừa báo trước, vừa là vết đất ở lại. |
| Hơi lạnh hút vào | Báo trước | cộng màu | 0,00 đến 0,57 | Hạt lạnh bị hút về tâm theo đường xoắn, lõi lạnh sáng dần: dồn năng lượng trước khi bật. |
| Gai băng | Thân | thường | 0,55 đến 1,50 | Thân chính: gai tam giác hai mặt (trái sáng, phải tối), viền xanh đậm, gai sau tối hơn gai trước. Bật ra có vượt quá rồi đứng yên, nứt trước khi vỡ. |
| Cạnh sáng | Lõi | cộng màu | 0,55 đến 1,50 | Đường trắng trên cạnh được chiếu sáng và một dải loé bên trong: làm băng trong và sắc. |
| Chớp lạnh | Chớp | cộng màu | 0,55 đến 0,67 | Chớp trắng xanh ngắn khi gai bật lên. |
| Vòng băng | Phụ | cộng màu | 0,55 đến 1,00 | Vòng xung kích có góc cạnh (đa giác, không tròn): cùng ngôn ngữ hình khối với gai. |
| Lấp lánh | Tia lửa | cộng màu | 0,65 đến 1,50 | Sao bốn cánh loé lên trên gai, mỗi cái 0,22 s: lấp lánh là dấu hiệu của băng. |
| Khói lạnh | Khói | thường | 0,55 đến 2,30 | Sương lạnh bò sát đất và loang ra: khói của băng nằm thấp, không bốc lên như khói lửa. |
| Mảnh vỡ | Tan biến | thường | 1,50 đến 2,30 | Gai vỡ thành mảnh tam giác hai tông, xoay và rơi theo trọng lực: kết thúc có lực chứ không chỉ mờ đi. |
| Tuyết rơi | Hạt | cộng màu | 0,55 đến 2,30 | Hạt tuyết nhỏ rơi chậm, lắc nhẹ: kéo dài cảm giác lạnh sau khi gai biến mất. |

### Sét: Sét đánh xuống

Dài 1,60 s, va chạm lúc 0,50 s. Dải màu (tối đến sáng): `#0b0820` `#2a1f7a` `#4a4be0` `#6f8cff` `#a8d4ff` `#dff3ff` `#ffffff`, màu nhấn `#8fb2ff`.

- **Hình:** Đường gấp khúc, chẻ nhánh, xuất hiện tức thì. Không có chuyển động mượt: tia hiện ra, nháy, đổi hình, đánh lại.
- **Màu:** Tương phản cao nhất bộ: nền tối đi trước khi sét đánh, lõi trắng tinh, viền xanh nhạt, quầng xanh tím. Gần như mọi lớp cộng màu, vì sét là ánh sáng thuần.
- **Nhịp:** Báo trước 0,5 s (nền tối lại, điện bò trên đất, tia dẫn đường từ trên xuống), đánh trong 1 đến 3 khung hình, đánh lại 2 lần yếu dần, điện dư nháy lách tách rồi tắt.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Tối nền (sau mục tiêu) | Vết đất | thường | 0,05 đến 1,25 | Cả khung tối đi trước khi sét đánh: nền tối cho ánh sáng thêm khoảng để chói. Đây là cách tăng tương phản mạnh nhất. |
| Vết cháy (sau mục tiêu) | Vết đất | thường | 0,50 đến 1,60 | Vết cháy hình sao gai dưới đất: sét để lại dấu. |
| Tích điện | Báo trước | cộng màu | 0,00 đến 0,50 | Tia điện nhỏ bò trên đất, dày dần; 0,12 s cuối có tia dẫn đường mờ đi từ trời xuống: báo đúng nơi sắp đánh. |
| Tia chính | Lõi | cộng màu | 0,50 đến 0,83 | Tia gấp khúc từ trời xuống, vẽ ba nét: quầng rộng xanh tím, giữa xanh nhạt, lõi trắng mảnh. Đổi hình mỗi khung, đánh 3 lần yếu dần. |
| Nhánh rẽ | Phụ | cộng màu | 0,50 đến 0,82 | Nhánh ngắn hơn, mảnh hơn, tắt sớm hơn tia chính: thứ bậc rõ, tia chính luôn nổi nhất. |
| Quầng điện | Quầng sáng | cộng màu | 0,50 đến 1,00 | Quầng xanh dọc theo tia và một quầng lớn ở điểm đánh: soi sáng cả khung trong tích tắc. |
| Chớp toàn khung | Chớp | cộng màu | 0,50 đến 0,85 | Khung đầu tiên của mỗi lần đánh sáng trắng toàn khung: cú chớp ngắn nhất và mạnh nhất bộ. |
| Tia nổ mặt đất | Phụ | cộng màu | 0,50 đến 0,75 | Tia thẳng toả ra trên mặt đất và một vòng: cho thấy năng lượng đập xuống rồi tản ra. |
| Tia lửa điện | Tia lửa | cộng màu | 0,50 đến 1,25 | Vệt thẳng bắn rất nhanh rồi phanh gấp (lực cản lớn), từ trắng nguội sang xanh. |
| Điện dư | Tan biến | cộng màu | 0,80 đến 1,60 | Tia nhỏ nháy lách tách quanh mục tiêu, thưa dần: dư âm của cú đánh. |
| Khói khét | Khói | thường | 0,60 đến 1,60 | Vài cụm khói xám nhỏ bốc lên từ vết cháy. |

### Đất: Trụ đá trồi

Dài 2,40 s, va chạm lúc 0,60 s. Dải màu (tối đến sáng): `#1a120b` `#3b2a1b` `#5e4430` `#86643f` `#b18c5c` `#dcc191` `#f4e6c2`, màu nhấn `#c9a066`.

- **Hình:** Khối to, nặng, góc vuông vức; vết nứt răng cưa. Đất chuyển động nặng nề: tích lực chậm, trồi lên nhanh, rơi theo trọng lực, rung màn hình mạnh.
- **Màu:** Nâu đất độ bão hoà thấp, ba mặt sáng tối rõ (mặt trên sáng, mặt trước vừa, mặt bên tối), viền nâu gần đen. Chỉ một màu nhấn: ánh vàng khoáng trong khe nứt. Chớp đục, không trắng.
- **Nhịp:** Báo trước 0,6 s dài nhất bộ (đất rung, nứt lan, sỏi nảy, khe sáng vàng dần), trụ trồi lên 0,16 s từ giữa ra ngoài, rung mạnh, đá văng, bụi lan sát đất, trụ lún xuống và bụi lắng chậm.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Bóng đè (sau mục tiêu) | Vết đất | thường | 0,60 đến 2,40 | Bóng tối dưới chân trụ: vật nặng phải có bóng để ngồi lên mặt đất. |
| Nứt đất (sau mục tiêu) | Báo trước | thường | 0,05 đến 2,40 | Vết nứt răng cưa lan ra, nhanh dần (tăng tốc): đất đang chịu lực từ bên dưới. |
| Khe sáng vàng (sau mục tiêu) | Báo trước | cộng màu | 0,10 đến 1,20 | Ánh vàng khoáng chạy trong khe nứt, sáng nhất ngay trước khi trồi: màu nhấn duy nhất của đất. |
| Bụi tung (sau mục tiêu) | Phụ | thường | 0,60 đến 2,00 | Bụi lan ngang sát đất (không bốc lên cao), phanh nhanh: cho thấy lực đập xuống đất. |
| Sỏi nảy | Báo trước | thường | 0,10 đến 0,60 | Sỏi nhỏ nảy lên xuống nhanh dần: rung lắc hiện ra bằng vật thể. |
| Trụ đá | Thân | thường | 0,60 đến 2,20 | Thân chính: trụ đá ba mặt (trên sáng, trước vừa, bên tối), viền nâu đen. Trồi từ dưới đất lên nhanh có vượt nhẹ, cuối cùng lún xuống. |
| Chớp đục | Chớp | cộng màu | 0,60 đến 0,70 | Chớp ấm, đục và nhỏ: đất không phát sáng, cú va chạm dựa vào rung và bụi, không dựa vào ánh sáng. |
| Sóng đất | Méo | méo | 0,60 đến 1,15 | Mặt đất gợn lên theo vòng lan ra: nền nhô lên đúng chỗ sóng chạy qua. |
| Đá văng | Hạt | thường | 0,60 đến 2,40 | Mảnh đá văng theo parabol, xoay, rơi nặng (trọng lực lớn), nằm lại rồi mờ đi. |
| Ánh khoáng | Tia lửa | cộng màu | 0,60 đến 1,70 | Vài đốm vàng loé trên đỉnh trụ: giữ màu nhấn vàng sau khi khe nứt tắt. |
| Bụi lắng | Tan biến | thường | 0,80 đến 2,40 | Đám bụi lớn bốc chậm rồi tan, độ mờ thấp: kết thúc kéo dài, nặng nề. |

### Gió: Lốc xoáy

Dài 2,20 s, va chạm lúc 0,40 s. Dải màu (tối đến sáng): `#0c2b2a` `#1d6a61` `#36a594` `#69d6c1` `#a8f0de` `#dbfff5` `#ffffff`, màu nhấn `#69d6c1`.

- **Hình:** Đường cong, vòng cung, xoắn ốc, vệt dài mảnh. Gió vô hình: phải thấy nó qua vệt tốc độ và vật bị cuốn theo (lá, bụi).
- **Màu:** Xanh ngọc nhạt độ bão hoà thấp, phần lớn trong suốt. Chiều sâu bằng độ sáng: nửa vòng phía sau vẽ thường và tối, nửa phía trước cộng màu và sáng. Lá xanh vàng làm điểm nhấn.
- **Nhịp:** Báo trước 0,4 s (vệt gió cuốn vào), lốc hình thành từ dưới lên, chuyển động liên tục đều (vào ra mềm, không khựng), quay nhanh, cuối cùng nới ra từ trên xuống và kéo thành vệt ngang.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Bóng lốc (sau mục tiêu) | Vết đất | thường | 0,40 đến 2,20 | Bóng mờ dưới chân lốc: neo khối gió xuống đất. |
| Vòng lốc sau (sau mục tiêu) | Thân | thường | 0,40 đến 1,90 | Nửa sau của các vòng xoáy, vẽ thường và tối hơn: tạo chiều sâu, khối lốc tròn ra. |
| Gió cuốn vào | Báo trước | cộng màu | 0,00 đến 0,50 | Vệt cong mảnh xoắn vào tâm: không khí bị hút trước khi thành lốc. |
| Vòng lốc trước | Thân | cộng màu | 0,40 đến 1,90 | Nửa trước: một nét xanh đậm vẽ thường bên dưới, nét sáng cộng màu và lõi trắng bên trên. Nét đậm giữ cho gió đọc được cả trên nền sáng. |
| Vòng nén khí | Chớp | cộng màu | 0,38 đến 0,65 | Gió không chớp sáng: thay vào đó là một vòng khí nén trắng mảnh bật ra. |
| Lưỡi gió | Phụ | cộng màu | 0,40 đến 0,90 | Ba lưỡi gió hình trăng khuyết phóng ra: phần có lực sát thương, cùng ngôn ngữ đường cong. |
| Bụi chân lốc | Khói | thường | 0,40 đến 2,00 | Bụi sáng quay vòng quanh chân lốc rồi bị thổi ra: cho thấy gió có lực trên mặt đất. |
| Lá cuốn | Hạt | thường | 0,40 đến 2,20 | Lá bay theo đường xoắn, lên cao dần rồi bị hất văng ra theo tiếp tuyến: vật thể làm gió hiện hình. |
| Vệt tốc độ | Tia lửa | cộng màu | 0,40 đến 1,65 | Vệt sáng ngắn chạy vòng trên mặt lốc rồi tắt: cảm giác quay nhanh. |
| Gió tan | Tan biến | cộng màu | 1,45 đến 2,20 | Lốc nới ra thành những vệt ngang dài, mỏng và mờ dần: ra đi cũng bằng đường cong. |
| Méo khí | Méo | méo | 0,40 đến 1,75 | Nền sau lốc bị xoắn méo nhẹ: không khí đang chuyển động. |

### Độc: Bùn độc nổ bọt

Dài 2,40 s, va chạm lúc 0,55 s. Dải màu (tối đến sáng): `#1d3a10` `#2f6a18` `#4fa82a` `#7fd43a` `#b6f25a` `#e6ff9e` `#fbffe6`, màu nhấn `#9be24a`.

- **Hình:** Tròn méo, bọt, khối nhão, giọt chảy. Không có cạnh sắc: mọi thứ phình, vỡ, nhỏ giọt.
- **Màu:** Cặp màu đối nhau: xanh lá độc và tím. Tím làm bóng và viền, xanh lá làm thân và chỗ sáng; chính sự đối màu làm nó trông "bệnh". Quầng sáng yếu, nhịp đập chậm.
- **Nhịp:** Nhịp chậm, đáng ngại: báo trước 0,55 s (bọt sủi, mặt đất phồng lên), vỡ toé không có chớp mạnh, khí độc bốc lên chậm và ở lại lâu nhất bộ, bọt cứ sủi rồi vỡ.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng độc (sau mục tiêu) | Vết đất | thường | 0,55 đến 2,40 | Vũng méo nhiều khối tròn, lõi tím sẫm, viền xanh: vùng nguy hiểm đọc rõ trên đất. |
| Bọt sủi, đất phồng | Báo trước | thường | 0,00 đến 0,57 | Bọt nhỏ sủi lên và một khối bùn phồng dần, rung rung: tích áp lực trước khi vỡ. |
| Khối bùn nổ | Thân | thường | 0,55 đến 2,40 | Thân chính: cục bùn văng theo parabol, viền tím, có chấm sáng, chạm đất thì bẹt thành vũng nhỏ. |
| Giọt bắn | Hạt | thường | 0,55 đến 1,75 | Giọt nhỏ bắn xa hơn cục bùn: lớp chi tiết nhỏ cho cú vỡ. |
| Khí độc | Khói | thường | 0,60 đến 2,40 | Mây độc hai tông (đáy tím, trên xanh xám) bốc chậm, ở lại lâu: vùng nguy hiểm kéo dài. |
| Lân quang | Quầng sáng | cộng màu | 0,45 đến 2,40 | Ánh xanh yếu đập chậm như hơi thở: độc không chói, nó âm ỉ. |
| Chớp vỡ | Chớp | cộng màu | 0,55 đến 0,65 | Chớp xanh nhỏ và ngắn khi khối bùn vỡ. |
| Bọt vỡ | Tan biến | thường | 0,80 đến 2,40 | Bọt phình trên vũng rồi vỡ thành vòng giọt nhỏ, cứ thế lặp lại: vũng còn "sống". |
| Bào tử | Tia lửa | cộng màu | 0,55 đến 2,40 | Đốm xanh nhỏ trôi lên trong mây, nhấp nháy chậm. |

### Ánh sáng: Cột sáng thánh

Dài 2,20 s, va chạm lúc 0,60 s. Dải màu (tối đến sáng): `#5a3a08` `#a8680f` `#e0a024` `#f7c84a` `#ffe485` `#fff6cc` `#ffffff`, màu nhấn `#f7c84a`.

- **Hình:** Hình học sạch: thẳng đứng, đối xứng, vòng tròn, tia toả. Không có hạt bẩn hay khói tối: ánh sáng phải "sạch".
- **Màu:** Vàng kim chuyển sang trắng, gần như mọi lớp cộng màu. Một viền xanh lạnh rất nhẹ ở mép cột (màu bổ sung) làm vàng nổi hơn. Không trộn khói tối vào.
- **Nhịp:** Báo trước 0,6 s (vòng phép vẽ dần trên đất, tia nhỏ rơi xuống), cột sáng đập xuống trong 0,09 s, thu hẹp rồi tắt mềm, hạt sáng bay lên rất chậm.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng phép (sau mục tiêu) | Báo trước | cộng màu | 0,02 đến 2,05 | Vòng tròn hình học vẽ dần trên mặt đất (vòng ngoài, vòng trong, khấc, sao sáu cánh), sáng bừng khi cột đập xuống rồi tắt. |
| Tia toả (sau mục tiêu) | Phụ | cộng màu | 0,60 đến 1,55 | Các tia rộng mờ toả hình quạt lên trời, xoay rất chậm: tạo uy nghi phía sau cột. |
| Tia rơi xuống | Báo trước | cộng màu | 0,28 đến 0,60 | Vài tia mảnh rơi từ trời xuống vòng phép ngay trước khi đánh: mắt được kéo theo hướng của đòn. |
| Mép vàng | Thân | thường | 0,60 đến 1,65 | Hai dải vàng vẽ thường ở mép cột: cộng màu trên nền sáng sẽ thành trắng và mất màu, dải này giữ màu vàng trên mọi nền. |
| Cột sáng | Thân | cộng màu | 0,50 đến 1,65 | Thân chính: cột đứng mép mềm, vàng ra trắng vào trong. Mảnh như sợi chỉ, đập xuống rộng 96 px trong 0,09 s, thu về 60 rồi tắt. |
| Lõi trắng | Lõi | cộng màu | 0,50 đến 1,65 | Dải trắng hẹp ở giữa cột và đốm trắng nơi cột chạm đất: giá trị sáng nhất. |
| Viền lạnh | Quầng sáng | cộng màu | 0,60 đến 1,65 | Viền xanh lạnh mảnh ở hai mép cột: màu bổ sung làm vàng trông ấm và sáng hơn. |
| Lóa | Chớp | cộng màu | 0,60 đến 0,82 | Quầng lớn, vệt lóa ngang dài và sao bốn cánh ở điểm chạm: khoảnh khắc chói nhất. |
| Sóng thánh | Phụ | cộng màu | 0,60 đến 1,40 | Hai vòng mảnh, sạch lan trên mặt đất cách nhau 0,1 s. |
| Hạt sáng | Hạt | cộng màu | 0,60 đến 2,20 | Sao nhỏ bốn cánh bay lên chậm và nhấp nháy: kết thúc êm, nhẹ. |

### Bóng tối: Hố bóng tối

Dài 2,30 s, va chạm lúc 0,65 s. Dải màu (tối đến sáng): `#020104` `#0b0614` `#1a0c2e` `#341458` `#6a2ca8` `#a865ea` `#e8cdff`, màu nhấn `#a865ea`.

- **Hình:** Hướng vào trong: hút, co, sụp. Xúc tu cong uốn lượn, khói đen. Ngược với lửa và ánh sáng: chuyển động hướng vào tâm.
- **Màu:** Đảo giá trị: thân gần đen, chỉ viền và hạt mới sáng (tím hồng). Thân vẽ thường (đen không thể cộng màu), viền và hạt cộng màu. "Chớp" là chớp tối: khung tối sầm lại thay vì sáng lên.
- **Nhịp:** Báo trước dài 0,65 s, tăng tốc dần (hạt bị hút vào nhanh dần), khối tối nở ra rồi sụp vào tâm, xúc tu vươn lên quằn quại, rút xuống, vũng tối co lại.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng tối (sau mục tiêu) | Vết đất | thường | 0,02 đến 2,30 | Vũng đen lớn dần nhanh dần trong lúc chờ, co lại khi hết: nơi mọi thứ bị hút vào. |
| Quầng tím sau (sau mục tiêu) | Quầng sáng | cộng màu | 0,20 đến 2,20 | Quầng tím phía SAU các khối đen: vật tối chỉ đọc được khi có nền sáng hơn sau lưng (đổ bóng ngược sáng). |
| Hút vào | Báo trước | cộng màu | 0,00 đến 0,70 | Hạt tím bị hút về tâm, nhanh dần (ease in): ngược hẳn với lửa toả ra. |
| Khối sụp | Lõi | thường | 0,60 đến 1,05 | Quả cầu đen nở ra rất nhanh rồi sụp về tâm, viền tím sáng: va chạm hướng vào trong. |
| Chớp tối | Chớp | thường | 0,65 đến 0,79 | Cả khung tối sầm trong 0,14 s: "chớp" của bóng tối là bớt sáng, không phải thêm sáng. |
| Xúc tu | Thân | thường | 0,65 đến 2,00 | Thân chính: xúc tu đen vươn lên, uốn cong, quằn quại rồi rút xuống. Xúc tu phía sau vẽ trước. |
| Viền sáng | Quầng sáng | cộng màu | 0,65 đến 2,00 | Nét tím hồng chạy dọc một mép xúc tu và quanh vũng: bóng tối đọc được nhờ viền sáng. |
| Khói đen | Khói | thường | 0,80 đến 2,30 | Khói đen tím bốc lên, độ mờ cao hơn khói lửa: bóng tối "ăn" nền. |
| Hạt tím | Hạt | cộng màu | 0,60 đến 2,30 | Hạt sáng xoáy dần vào tâm suốt hiệu ứng: hút vào vẫn tiếp tục sau va chạm. |
| Méo hút | Méo | méo | 0,55 đến 1,15 | Nền quanh tâm gợn méo lúc khối tối sụp. |

## 4. Code

| File | Nội dung |
|---|---|
| `tools/element_vfx_lab/vfx_engine.js` | `window.VFX`: khung 480 x 480, điểm chân `P`, hàm ease, `rng(seed)` (mulberry32), `noise`, `ramp` (lấy màu theo vị trí trong dải), hình (`glow`, `puff`, `ring`, `taper`, `tongue`, `bolt`, `star`), hạt bắn theo công thức có lực cản và trọng lực (`ball`, `ballVel`) để kéo thời gian tới lui đúng y hệt, méo (`distortRows`, `distortCols`), ba nền, hình nhân, `render`, `shake` |
| `tools/element_vfx_lab/vfx_elements.js` | `window.VFX_ELEMENTS`: chín nguyên tố, mỗi cái `{ id, name, title, dur, hit, pal, accent, shape, colour, timing, shake(t), build(seed), layers }` |
| `tools/element_vfx_lab/index.html` | trang xem: thẻ, khung, điều khiển, danh sách lớp, ghi chú |

Mọi thứ tất định: `build(seed)` gieo sẵn mọi số ngẫu nhiên (vị trí hạt, góc, độ dài) một lần, `draw(c, t, S)` chỉ là hàm của thời gian. Nhờ vậy kéo thanh thời gian về sau hay về trước đều cho đúng khung đó.

## 5. Thêm một nguyên tố

1. Viết dải 7 màu tối đến trắng có đổi sắc, một màu nhấn, và ba câu: hình, màu, nhịp.
2. Chọn `dur` (thường 1,6 đến 2,4 s) và `hit` (lúc va chạm).
3. Liệt kê lớp theo vai ở mục 2.2; mỗi lớp có `t: [bắt đầu, kết thúc]`, `blend` (`add`, `normal`, `distort`), `back: true` nếu vẽ sau mục tiêu, và một câu `desc` nói lớp làm việc gì.
4. Đưa mọi số ngẫu nhiên vào `build(seed)`; trong `draw` chỉ đọc trạng thái và `t`.
5. Thêm object vào mảng trong `vfx_elements.js`. Trang tự có thẻ mới.
6. Kiểm tra trên cả ba nền, bật "Cỡ game", và xem từng lớp riêng: lớp nào không đọc được khi đứng riêng thì chưa có việc rõ.
