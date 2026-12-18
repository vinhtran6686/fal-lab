# Đòn bắn nước: dựng lại từ ảnh tham khảo (bản cơ bản và bản 2)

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

## 4. Bản 2: quả cầu nước và nước té rõ chi tiết hơn

User góp ý bản cơ bản (2026-12-18): nước té tạm ổn nhưng chi tiết phải rõ hơn; đạn mới là một hình tròn với các dải
thẳng nhọn bám sau, không giống nước. Đạn phải là một khối chất lỏng: ném một cục nước đi thì phần nước bị quán tính kéo
lại nằm phía sau, cong và tròn. Bốn thẻ mới, giữ bốn thẻ bản 1 để so:

| Thẻ | id | Nội dung |
|---|---|---|
| Quả cầu nước | `water_ball` | Quả cầu nước bay ngang, vòng cung nhẹ. |
| Nước té 2 | `water_splash2` | Cùng hình dựng lại, vẽ lại cho rõ mảng. |
| Đòn bắn nước 2 | `water_shot2` | Vòng bắn, quả cầu, nước té 2. |
| Loạt cầu nước | `water_volley2` | Bốn quả cầu nhỏ bay vòng cung khác nhau. |

Quả cầu (`ballBlobs`, `waterBall` trong `vfx_elements.js`) là một trường metaball (`VFX.metaballs`, ngưỡng 0,7) gồm:

- Đầu: một khối tròn hơi dẹt theo hướng bay (st 1,16) và rung nhẹ.
- Đuôi chính: 7 khối tròn, khối thứ k nằm đúng chỗ đầu đã đi qua cách đây k x 0,019 s (nhân thêm cỡ / 1,1, nên quả nhỏ
  có đuôi ngắn), bán kính giảm dần, lệch ngang theo một sóng sin để đuôi lắc qua lại. Vì lấy theo đường bay cũ, đuôi tự uốn
  theo vòng cung.
- Đuôi phụ: 5 khối nhỏ hơn tách sang mép dưới, xa dần về sau: phần nước bị xé ra như một nhánh.
- Giọt rớt: cứ 0,04 đến 0,085 s một giọt tách từ cuối đuôi, giữ 28 % tốc độ, rơi theo trọng lực và nhỏ dần.
- Màu (sửa sau góp ý thứ hai, 2026-12-18: bốn tông phẳng `vstack` tách nhau quá, khối nước trông nặng như cục đá):
  tô mềm theo cách làm quầng của lửa. Một dải chuyển màu ngang hướng bay trong dáng nước (trên `#a8ecff`, giữa `#43aef2`,
  dưới `#2672d4`), dải thứ hai dọc hướng bay làm đuôi sẫm dần (tới 30 %), lõi sáng `#d8f8ff` là mức 2,4 của trường lệch
  lên trên rồi làm nhòe (5 và 9 px) và cắt trong dáng nước, một quầng trắng tròn ở đầu cầu, vệt bóng trắng mép mờ.
  Quầng ngoài là chính dáng nước làm nhòe (9 và 22 px), nên ôm cả đuôi. Tắt trong 0,12 s sau khi trúng.
- Bài học: với chất lỏng, tông cứng có viền làm vật nặng; chuyển màu liền và lõi sáng nhòe làm vật trong và nhẹ.
- Độ trong (góp ý thứ ba): thân chỉ còn 50 đến 74 % độ đậm (trên trong hơn dưới), mép đậm hơn giữa bằng hai nét viền
  mờ trong dáng nước (rộng 0,55 R ở 20 % và 0,22 R ở 28 %: nhìn xiên qua nhiều nước hơn ở mép), lõi sáng giảm còn 50 %.
  Mục tiêu phía sau nhìn xuyên qua được.

Hai thẻ quả cầu lớn (vòng 8, góp ý thứ ba: quả cầu to hơn 50 %, bay nhanh, khí trắng nhạt bao quanh phía trước như một
viên thiên thạch):

| Thẻ | id | Nội dung |
|---|---|---|
| Cầu nước lớn | `water_ball_big` | Cỡ 1,85 (thẻ "Quả cầu nước" 1,25), qua màn trong 0,62 s, có luồng khí. |
| Đòn cầu nước lớn | `water_shot_big` | Vòng bắn, cầu lớn có luồng khí, nước té nhiều (xem dưới). |

- Luồng khí (`airShells`): năm làn khí trắng, mỗi làn là một đoạn parabol đỉnh trước mặt cầu, ôm từ mặt trước vòng qua
  một bên (xen kẽ trên, dưới). Mỗi làn sinh sát mặt trước (đỉnh ở 1,5 R), trượt về sau tới 0,45 R và mở rộng (độ cong và
  chiều dài tăng), độ mờ theo sin của pha (tối đa 0,4). Vẽ bằng một dải tô liền thuôn nhọn hai đầu (không vẽ từng đoạn nét
  vì chỗ nối các đoạn bị chồng màu thành hạt), tô bằng dải chuyển màu nhạt dần về phía sau. Thêm một đốm khí nén trắng
  rất nhạt trước đầu cầu.
- Không có vệt khí li ti ở lại phía sau (góp ý thứ tư: chỉ cần vệt trắng phía trước quả cầu; bản thử có vệt khí đã bỏ).
- Nước té của cầu lớn (góp ý thứ tư): quả cầu lớn phải té NHIỀU nước hơn, không phải té to hơn; phóng to cùng một hình
  té không đẹp hơn. Cách làm (`splashMany`, `splashSoft`, `softDrops`): hình té dựng lại ở cỡ thường (1,45) cộng hai bản
  nhỏ hơn (72 % và 66 %) xoay lên 31 độ và xuống 17 độ, trễ 0,035 và 0,06 s, nên có nhiều tia và mảnh bung ra hơn; dùng cả
  bốn bộ giọt (52 giọt). Tô mềm như quả cầu: dải chuyển màu dọc trong suốt (60 đến 80 %), mép đậm hơn giữa, phần xanh
  nhạt và phần trắng là lõi nhòe thay cho mảng phẳng có viền; giọt hạt lệ trong suốt không viền đậm; quầng giảm một nửa.
- Trên nền sáng khí trắng gần như không thấy; nếu cần dùng trên nền sáng thì thêm một lớp viền xanh rất nhạt.

Nước té 2 (`splash2Body`, `splash2Glow`, `splash2Drops`):

- Chơi 22 hình mỗi giây (ảnh gốc 33): mỗi hình đứng lâu hơn để mắt đọc được từng mảng.
- Mảng xanh có viền xanh đậm `#173f96` dày 4 px ở cỡ lab, nên từng tia, từng mảnh hình liềm tách khỏi nền.
- Mỗi tông có dải sáng ở mép trên trái (`litFill`: tô màu sáng rồi tô lại màu nền lệch xuống phải 2 px); mảng xanh nhạt
  có thêm đường viền mảnh `#3a8fe0` để các phần sáng dính nhau vẫn thấy ranh giới; mảng trắng có bóng xanh nhạt ở mép
  dưới phải.
- Quầng giảm còn 0,16 và 0,2 (bản 1: 0,42 và 0,38) để không che hình.
- Giọt bắn thành hạt lệ: đầu tròn, đuôi kéo ngược hướng bay (dài hơn khi bay nhanh), viền xanh đậm, thân xanh nhạt và
  chấm sáng; vẫn có vài bọt vòng.

Đã kiểm: nền tối, sáng và cỏ, ở cỡ 200 và 160 px; dưới 20 ms một hình cho loạt bốn quả trên canvas CPU, thường 1 đến 12 ms.

## 5. Mưa nước xối (vòng 9)

Chiêu dồn nhiều hạt nước rơi rất nhanh xuống một vùng, hạt chạm đất thì vỡ ra như nước té của cầu lớn. Code: `rain(o)` trong `vfx_elements.js`, trả về các lớp; ba thẻ:

| Thẻ | Vùng | Cường độ |
|---|---|---|
| `water_rain` Mưa nước xối | bầu dục 240 x 68 px quanh mục tiêu | 140 hạt/s |
| `water_rain_light` Mưa nước nhẹ | như trên, hạt nhỏ hơn 15 % | 40 hạt/s |
| `water_rain_strip` Mưa nước theo dải | dải rộng 110 px chạy từ trái sang phải qua mục tiêu | 120 hạt/s |

Tham số của `rain(o)`: `area` (`circle` với `rx`, `ry`; `strip` với `x0`, `x1`, `band`, `depth`), `rate` (cường độ, hạt mỗi giây ở đỉnh), `t0`, `t1` (lúc mưa), `size`, `speed` (mặc định 1700 px/s), `lean` (độ nghiêng, mặc định 0,1), `seed`. Cường độ dâng lên trong 0,25 s đầu và thưa dần 0,3 s cuối.

- Hạt mưa: một vệt nước dài 80 đến 150 px, rộng 2,4 đến 3,6 px, đuôi trong suốt ở trên, xanh #4ab2f2 dần đậm xuống, đầu tròn xanh sáng #c4f2ff, lõi trắng mảnh gần đầu. Rơi từ trên khung xuống điểm chạm trong khoảng 0,25 s.
- Té nước: một vương miện 4 đến 6 lưỡi nước quanh một vòng đang nở, mỗi lưỡi là hình giọt (đầu tròn ở trên, thân thon dần xuống vòng) chứ không phải gai nhọn, ngả ra ngoài, lên rồi lún xuống trong 0,34 s; tô bằng dải chuyển màu dọc trong suốt như nước té của cầu lớn và chấm trắng ở đầu. Nửa sau vương miện vẽ sau hình nhân, nửa trước vẽ trước. Thêm 2 đến 3 giọt văng lên rồi rơi lại, một vòng gợn mờ trên đất và một chớp trắng nhỏ lúc chạm.
- Vùng: vòng xanh nhạt báo trước 0,3 s, đất ướt dần thành vệt xanh đậm trong suốt rồi rút đi; hơi nước mờ sát đất dày theo lượng hạt đang chạm.

Đã kiểm: nền tối, sáng và cỏ ở cỡ 200 px và phóng to; dưới 11 ms một hình ở 140 hạt/s trên canvas CPU. Trên nền sáng, vệt mưa nhạt hơn nhưng vẫn đọc được.

## 6. Việc có thể cải tiến sau

- Mưa: hạt rơi chưa có mây hay khối nước tụ lại ở trên; té nước của mỗi hạt là vương miện vẽ bằng code, chưa dựng lại từ ảnh.

- Nước té mới có bốn tông; ảnh gốc còn bọt li ti và gợn sáng trong mảng nước.
- Hơi nước tối còn nhạt trên nền sáng.
- Bản 1: đạn chưa có đuôi uốn theo đường cong (bản 2 đã có).
- Quả cầu chưa đổi dáng khi mới bắn (từ vòng bắn phình ra) và khi trúng (dẹt vào mục tiêu): hiện chỉ lớn dần và tắt.
- Vòng bắn mới là một elip mảnh; ảnh gốc có thêm tia nước bắn ngược ở chỗ bắn.
