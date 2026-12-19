# Rà soát toàn bộ hiệu ứng VFX trên main (2026-12-19)

Rà soát làm trên main commit `0b1411d` (Gió B bản 8, gió đã vào main). Chỉ xem và lên kế hoạch: không sửa code hiệu ứng, không đổi artifact "Phòng thử VFX nguyên tố".

Cách xem: dựng từng thẻ của `tools/element_vfx_lab/` bằng Node + `@napi-rs/canvas` (máy vẽ `vfx_engine.js` chạy nguyên văn), 10 khung đều nhau trên nền tối, nền cỏ và cỡ game (mục tiêu cao khoảng 60 px), thêm khung dày quanh lúc trúng cho thẻ ngắn. `lib-fx/` xem qua `preview.gif` của từng hiệu ứng (4 khung quanh `hit_frame`). Chấm theo các bài học đã duyệt: nhiều tông lồng nhau, mép mềm, không viền tối, nghĩ theo vật lý, tương tác với mục tiêu (vòng ôm thân như Gió E), đọc được trên ba nền.

Ảnh các khung yếu nhất: `/mnt/project-files/vfx-review/vfx-review-weakest-2026-12-19.png` (không đưa vào git).

## 1. Phòng thử nguyên tố: 38 thẻ

| Nhóm | Thẻ | Đánh giá |
|---|---|---|
| Lửa | Lửa tái tạo 2, Sét tái tạo, Lửa 2 + sét | Tốt, đã duyệt. Khoảng 0,8 s đầu gần như trống trước khi bùng (nhịp của gif gốc): khi làm skill nên cắt bớt. |
| Lửa cũ | Lửa tái tạo (bản 1) | Chỉ giữ để so. Nên xoá khỏi phòng thử. |
| Bóng tối | Bóng tối 2 | Đã duyệt (vòng 17). Trên nền tối, khói tím đen gần như chìm hẳn, chỉ còn lõi trắng tím. |
| Nước, đạn | Đạn nước, Quả cầu nước, Cầu nước lớn | Ổn. Cầu không méo khi bắn ra và khi chạm (đã ghi từ trước). |
| Nước, té | Nước té, Nước té 2 và 4 thẻ đòn ghép (Đòn bắn nước 1, 2, lớn, Loạt đạn 1, 2) | **Yếu nhất.** Xem mục 2.1. |
| Mưa | Mưa xối, Mưa nhẹ, Mưa theo dải | **Yếu.** Xem mục 2.2. |
| Sét | Sét 2 | Tốt, đã duyệt. |
| Sét cũ | Sét (vòng 1) | Nét mảnh kiểu cũ, làm tối cả khung hình (trong bản đồ nhiều quân thì cả màn hình chớp tối). Đã có Sét 2 thay. Nên xoá. |
| Đất, băng | Đất 2, Đất 3, Băng 2 đến 5 | Đẹp, đã duyệt. Mục tiêu bị đá che kín và không có phản ứng gì (mục 2.4). |
| Độc | Độc, Đầu lâu độc, Dải độc | Tốt, đã duyệt. Trên nền cỏ xanh lá, độc xanh lá khó tách nền. |
| Gió | Gió A đến H | Vừa duyệt xong. Gió A chỉ "tạm được": vệt bụi xám dưới chân trông như vết bẩn, móc xoáy lẻ tẻ. Có thể nâng sau bằng vòng ôm thân của E. |
| Ánh sáng | Ánh sáng (cột sáng thánh, vòng 1) | **Yếu theo chuẩn mới.** Xem mục 2.3. |

## 2. Hiệu ứng cần sửa hoặc làm lại, xếp theo mức xấu

### 2.1 Nước té (sửa, ảnh hưởng 6 thẻ)

Thấy gì:
- Mảng té nằm lơ lửng ngang ngực rồi tan tại chỗ; không giọt nào rơi xuống thành vũng, trái với quy tắc "chất lỏng rơi xuống đất và chảy thành vũng".
- Lớp "Hơi nước tối" (mảng xanh đậm sau mục tiêu) còn lại 0,3 đến 0,5 s trông như vết bẩn bay trong không khí, nhất là trên nền cỏ và nền sáng.
- Mảng té lúc đầu là hình răng cưa sắc, đọc giống sét hơn nước.
- Không có gì ôm quanh thân mục tiêu.
- Cầu nước không bẹt ra khi chạm.

Kế hoạch:
1. Cầu bẹt lại 2 đến 3 khung khi chạm, rồi vỡ thành mảng té (cầu nước vốn là metaball, chỉ cần nén theo hướng bay).
2. Bỏ hoặc làm nhạt hẳn "Hơi nước tối"; thay bằng một vòng nước dẹt ôm thân (cách của Gió E: nửa sau vẽ sau người, siết rồi bung).
3. Mảng té và giọt rơi theo trọng lực, chạm đất thì gom thành vũng nước mỏng tan dần, dùng lại cách vũng của "Độc" đổi sang bảng màu nước.
4. Làm tròn mép răng cưa của khung đầu, giữ ba tông lồng nhau.
Một lần sửa ở hàm té chung là cả 6 thẻ đòn ghép đều được.

### 2.2 Mưa (làm lại phần lớn, 3 thẻ)

Thấy gì:
- Không có mây (đã ghi từ trước), hạt mưa từ mép trên khung rơi xuống.
- Hạt là nét thẳng một màu, kiểu nét cũ, không phải hình hai tông như các hiệu ứng đã duyệt.
- Mặt đất là một đĩa lấm tấm hạt sáng, đọc như nhiễu hơn là nước.
- Mục tiêu không bị mưa chạm: không giọt té trên đầu, vai.

Kế hoạch:
1. Thêm mây: khói của Bóng tối 2 hoặc Lửa tái tạo 2 đổi màu xám xanh, kéo dẹt, đặt phía trên vùng mưa.
2. Hạt mưa thành giọt thon hai tông, mờ dần ở đuôi.
3. Chỗ chạm đất dùng vương miện té nhỏ của nước té đã sửa (mục 2.1) và vũng nước loang dần theo cường độ.
4. Vài giọt té trên đầu và vai mục tiêu.
Giữ tham số cường độ và vùng (tròn, dải) như cũ.

### 2.3 Ánh sáng (làm lại theo cách vẽ mới, nên hỏi trước)

Thấy gì: thẻ duy nhất còn ở kiểu vòng 1. Cột sáng là các sọc thẳng mép cứng, vòng phép là nét mảnh, tia toả là tam giác thẳng. Trên nền cỏ và nền sáng, cột trắng xoá cả mục tiêu. User khen thẻ này ở vòng 1, trước khi có chuẩn "nhiều tông lồng nhau, mép mềm".

Kế hoạch: giữ nhịp (báo trước, đập xuống, thu hẹp, hạt bay lên chậm), vẽ lại cột sáng bằng bốn tông vàng lồng nhau có mép nhạt dần, vòng sáng ôm thân leo lên (như Gió F), vòng phép thành dải mềm hai tông, giảm độ sáng lõi để mục tiêu vẫn còn hình. Vì user từng khen, nên làm thẻ "Ánh sáng 2" bên cạnh để so, không thay thẻ cũ.

### 2.4 Sửa nhỏ (gom một lần)

1. Đất 2, Đất 3, Băng 2 đến 5: chia khối đá trước và sau mục tiêu theo chiều sâu để mục tiêu vẫn thấy được; thêm một lần rung nhẹ hoặc bụi bắn lên quanh chân lúc khối trồi qua người.
2. Bóng tối 2: thêm quầng tím nhạt mềm ở mép ngoài khói để đọc được trên nền tối (không phải viền tối).
3. Độc trên nền cỏ: đẩy tông sáng nhất sang vàng chanh hoặc thêm quầng sáng dưới vũng.
4. Lửa và bóng tối: thêm tham số cắt phần trống đầu khi đưa vào skill.
5. Xoá "Lửa tái tạo" bản 1 và "Sét" bản 1 khỏi phòng thử (chỉ để so).
6. Bảng ở `element-vfx-lab-base-effects.md` §1 chưa có dòng Gió A đến H: thêm vào.

## 3. Thư viện lib-fx: 171 hiệu ứng

- 167 bản nháp, 3 đã duyệt (`force/shock/inferno`, `melee/blade_aura/charge_blue`, `melee/blade_aura/charge_fire`), 1 cần làm lại (`magic/spirit/soulstrike`). Kiểm tra chất lượng: 117 cảnh báo, 1 hỏng.
- Làm bằng fxkit trước khi có chuẩn hiện tại: hình nhỏ, một hai tông, quầng sáng đều, đa số trông chung chung (sao chớp, vòng tròn, chữ V buff). Không cái nào có vòng ôm thân hay rơi theo vật lý.
- Nhóm `element/` (24 hiệu ứng: đất, lửa, băng, sét, nature, độc, nước, gió) đã bị phòng thử nguyên tố vượt qua. Nên đánh dấu là cũ, không dùng cho skill.
- Các nhóm khác (đánh thường, chém, trạng thái, sinh tử, dịch chuyển, bắn xa) còn cần cho game nhưng nên làm lại bằng cách vẽ của phòng thử khi tới lượt, không sửa từng cái.

## 4. Nhóm nên làm tiếp: hiệu ứng trạng thái trên thân theo nguyên tố

Đề xuất: **trạng thái (debuff) theo nguyên tố, loại lặp vòng bám trên thân mục tiêu**: cháy, đóng băng (và làm chậm), nhiễm độc, tê điện (choáng), ướt, trói gió.

Vì sao:
1. Mỗi skill nguyên tố đã có hiệu ứng trúng; thứ còn thiếu là hiệu ứng ở lại trên mục tiêu sau khi trúng. Trong game thủ thành, trạng thái hiện trên hàng chục quân cùng lúc, nên nó là thứ người chơi nhìn nhiều nhất.
2. Dùng thẳng các công thức vừa duyệt: lửa và khói dựng lại, sét tái tạo, mảnh băng của Băng 2, bùn và bọt của Độc, vòng ôm thân của Gió E. Ít rủi ro, nhanh được duyệt.
3. Bản cũ ở `lib-fx/status/debuff/` (burn, freeze, poison, stun, slow ...) là chỗ trống rõ nhất: hình nhỏ, chung chung.

Yêu cầu chung cho nhóm này: lặp liền không giật, đọc được ở cỡ 60 px, không che mặt mục tiêu, có phần trước và sau thân, nhẹ để chạy nhiều bản cùng lúc.

Sau nhóm này: hiệu ứng trúng đòn thường (`impact/hit`, `impact/spark`, `impact/crit`), vì mọi đòn đánh đều dùng.

## 5. Thứ tự đề xuất

1. Sửa nước té (mục 2.1).
2. Làm lại mưa (mục 2.2), dùng nước té vừa sửa.
3. Các sửa nhỏ (mục 2.4), gom một lần.
4. "Ánh sáng 2" (mục 2.3), làm cạnh thẻ cũ.
5. Nhóm trạng thái theo nguyên tố (mục 4).

## 6. Kết quả sửa (2026-12-19, chờ user duyệt)

User trả lời "sửa các điểm đó". Đã sửa trên nhánh riêng, chưa vào main:

1. **Nước té** (9 thẻ có nước té, một chỗ sửa chung trong `withGround`): vòng nước dẹt ôm thân ở chỗ trúng (nửa xa sau mục tiêu, nửa gần trước, mở rộng, mỏng dần, trượt xuống); sáu giọt rơi thẳng xuống đất, chạm đất loang vòng gợn và té ba hạt; vũng nước kiểu "Ướt" dưới chân, khô dần ở 0,35 s cuối; lớp "Hơi nước tối" đổi sang xanh dương nhạt 0,2 và tắt sau hình 7 (hết vệt bẩn); giọt bắn dừng ở mặt đất; quả cầu nước bẹt ra 0,05 s khi chạm.
2. **Mưa** (3 thẻ): mây mưa bốn tông lồng nhau (metaball, sáng từ trên, mép nhòe, tụ lại trước giọt đầu, chạy theo dải ở thẻ dải); giọt mưa hai tông (thân xanh trong, lõi sáng lệch, đầu tròn), ngắn hơn, rơi 1100 px/s từ đáy mây; giọt trên mục tiêu rơi trúng đầu hoặc vai và té ở đó; vũng nước mép gợn kiểu "Ướt" ở thẻ vùng tròn; chớp trắng lúc chạm đất giảm còn 0,3.
3. **Đất 2, Đất 3, Băng 2 đến 5**: lớp khối đá chia hai (`splitRocks`): khối sau mục tiêu vẽ ở lượt sau, nên mục tiêu không còn bị che kín.
4. **Bóng tối 2**: thêm lớp "Quầng khói tím" (chính hình khói làm nhòe, vẽ sau khói) để đọc được trên nền tối.
5. **Độc, Đầu lâu độc**: thêm "Quầng vũng" xanh chanh nhạt, dẹt dưới vũng để tách khỏi nền cỏ.
6. **Bỏ hai thẻ để so**: "Lửa tái tạo" bản 1 và "Sét" vòng 1 (code giữ lại vì khối sau dùng hàm).
7. **Ánh sáng 2** (`light2`, đặt cạnh "Ánh sáng"): cột sáng bốn dải lồng nhau trong suốt mép gợn, quầng là cột làm nhòe, ba vòng sáng dẹt ôm thân leo lên, vòng phép thành hai dải mềm tự vẽ vòng, vũng sáng dưới chân, hạt sáng tròn hai tông.

Chưa làm: tham số cắt phần trống đầu của lửa và bóng tối (để lúc ghép skill), nâng Gió A.

### 6.1 Lượt hai (user: "thiếu art style, phần nước cực thiếu uy lực")

Bài học: các lớp thêm ở lượt một là hình vẽ bằng code (dải elip mỏng, dải chuyển màu, quầng tròn, trong suốt) nên lạc giọng so với các hiệu ứng đã duyệt (hình dựng lại từ ảnh tay vẽ, tông phẳng lồng nhau sắc nét, quầng là chính hình làm nhòe). Lượt hai thay chúng bằng các mảnh dựng lại đã duyệt của bộ gió, đổi màu:

1. **Nước**: cú trúng giờ có một cột nước bùng từ đất sau mục tiêu, cao gần gấp đôi người (mảnh "burst" đổi bốn tông nước, `asWater`), một vòng nước dựng lại ôm ngực (mảnh "ringL", nửa xa sau mục tiêu), bụi nước là khói của mảnh đổi xanh nhạt; nước té dựng lại từ ảnh vẫn ở trên cùng; chín giọt hạt lệ văng lên rồi rơi, chạm đất bắn ba lưỡi nước; vũng nước tô phẳng sắc nét (lòng đậm, mép sau sáng là tông trong dịch lên, vệt bóng trắng). Rung màn hình mạnh hơn (6 đến 10 thay vì 2,5 đến 4).
2. **Mưa**: mây là khói dựng lại của mảnh "burst" (ba bản cạnh nhau, ép dẹt, bản giữa to) đổi màu xám xanh bão, đáy phẳng tối nối liền; vũng mưa tô phẳng sắc nét.
3. **Ánh sáng 2**: cột sáng bốn tông phẳng sắc nét không trong suốt, đứng sau mục tiêu; mảnh "burst" vàng bùng ở chân khi cột đập xuống; ba vòng dựng lại (ringL, ringR) vàng leo quanh thân như Gió F.
4. **Độc**: quầng vũng đổi từ dải chuyển màu tròn sang viền phẳng hai tông xanh chanh.

Mã: `asWater` (khối nước), `asGold` (Ánh sáng 2) và mây mưa tạm đổi `VFX_KIT.RCOL` và `WD.glow/far` lúc vẽ rồi trả lại, nên bộ gió không đổi.

### 6.2 Mây mưa lượt ba (user: mây xấu)

Mây bằng khói dựng lại (lượt hai) vụn và thủng lỗ; mây hạt metaball (lượt một) như ổ bánh mì dẹt; mây từng cụm tròn tô riêng thì thành chuỗi hạt. Bản giữ lại: mây bão kiểu vector gồm hai hàng cụm tròn chồng nửa lên nhau (hàng sau vòm to, giữa cao nhất; hàng trước nhỏ dọc đáy) cộng một khối đáy phẳng, tô bốn tông phẳng bằng cách dịch cả dáng mây lên chính nó (xám xanh đậm, giữa, sáng; dải tối dưới mỗi cụm, đỉnh sáng), vệt sáng nhỏ trên các vòm hàng sau, quầng là dáng mây làm nhòe, cụm phồng xẹp lệch nhịp và hai cụm nhỏ trôi ra hai đầu. Đáy mây ở y 132.
