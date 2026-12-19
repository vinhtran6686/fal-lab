# Phòng thử VFX nguyên tố: các cách vẽ nét hiệu ứng đã duyệt

Gom mọi cách vẽ nét (hình, mép, tông, quầng, chuyển động của nét) đã được duyệt trong `tools/element_vfx_lab/` thành một chỗ, để làm nguyên tố mới bằng cách ghép lại chứ không nghĩ lại từ đầu. Công thức chi tiết của từng nguyên tố vẫn nằm ở doc riêng (`element-vfx-lab-fire-rebuild-lessons.md`, `-water-shot-rebuild.md`, `-lightning-recipe.md`, `-earth-recipe.md`, `-ice-recipe.md`, `-poison-recipe.md`); danh sách thẻ cơ sở ở `element-vfx-lab-base-effects.md`.

## 1. Hai cách vẽ gốc

Mọi thẻ đã duyệt đều dùng một trong hai cách, hoặc ghép cả hai.

| Cách | Khi nào dùng | Các bước | Thẻ đã duyệt |
|---|---|---|---|
| **1. Dựng lại từ ảnh tham khảo** | Có ảnh hoặc gif đẹp, hình phức tạp khó viết bằng công thức (lửa bùng, nước té, xoáy chém) | Tách tông theo màu gần nhất, xếp lồng nhau (tông dưới chứa tông trên), làm mượt theo hình kề trước sau (0,15 / 0,7 / 0,15), nhòe rồi cắt ở 0,5, mở hình để bỏ nét mảnh và vụn, lấy viền Bezier bằng `smooth_simplify` (sigma 5 đến 6, góc 125 đến 140 độ), lưu đường dẫn theo từng hình; khi vẽ chỉ đổi màu theo thứ tự sáng tối | Lửa tái tạo 2, Sét tái tạo, Bóng tối 2, Nước té 2 |
| **2. Vector phẳng bằng code** | Hình đơn giản cần điều khiển (đạn, khối đá, vũng, tia) hoặc cần đổi dáng theo tư thế | Hình kín Catmull-Rom sang Bezier (`smoothPath`, giữ góc nhọn ở mũi), 2 đến 3 tông chồng lên, chuyển màu tuyến tính mượt, không viền tối; chất lỏng chuyển mềm, chất rắn chuyển cứng | Quả cầu nước, Mưa, Sét 2, Đất 2 và 3, Băng 2 đến 5, Độc, Đầu lâu độc, Dải độc |

Hai quy tắc chung cho cả hai cách: **không viền tối** (tách tông bằng độ sáng và lồng nhau), và **quầng sáng là chính hình đó làm nhòe** (hình vẽ thật xa ngoài khung, chỉ bóng mờ `shadowBlur` rơi vào khung, hai tầng: gần sáng 9 đến 14 px, xa đậm 26 đến 40 px, hoà `add`). Không vẽ quầng bằng vòng tròn hay nhiều vòng đồng tâm.

## 2. Bảng các nét

| Nét | Vẽ cái gì | Cách làm | Trong code (`vfx_elements.js`) |
|---|---|---|---|
| Tông lồng nhau | Mép giữa hai tông là một đường cong liền | Lớp dưới chứa lớp trên, mỗi lớp lấy viền riêng; tô từ tối tới sáng | `fillSet` (khối BURST), dữ liệu `vfx_*_data.js` |
| Quầng nhòe | Viền sáng nhạt dần ra nền | Hình vẽ ngoài khung, chỉ bóng mờ vào khung | `soft` (BURST, POISON 2, WIND) |
| Dải thon | Lưỡi lửa, làn khí, đuôi, vệt chém | Đường tâm và bề rộng từng điểm, hai mép thành một hình kín, nhọn hai đầu | `ribbonPath` (POISON 2, WIND), `taper` (engine) |
| Dải bám đường bay | Đuôi uốn theo đường đi | Mỗi điểm của đường tâm là chỗ vật đã đi qua một chút trước (0,014 đến 0,016 s mỗi điểm) | lưỡi độc của Đầu lâu độc, đuôi của Gió B |
| Làn khí bị đẩy | Không khí bị vật bay ép, ôm mép trước | Cung parabol thon, sinh sát mép trước, trượt về sau và rộng ra, nhạt dần về sau | `airShells` (Cầu nước lớn), Gió B |
| Metaball | Chất lỏng dính, giọt, cầu nước | Tổng trường tròn rồi lấy đường đồng mức | `metaballs`, `ballBlobs` |
| Khối giữ dáng | Đá, băng trồi lên không đổi hình | Đa giác bo góc, mặt sáng và mặt tối tô cứng, trồi bằng dịch chuyển chứ không co giãn | khối EARTH 2, `smallRock`, `theme()` của băng |
| Rãnh nứt hình nêm | Vết nứt, rãnh sét | Rộng ở đầu, nhọn ở cuối, mở dần theo thời gian | `crackPoly` |
| Tia gấp khúc | Sét | Đường gấp khúc chẻ nhánh, dày trên mỏng dưới, tắt cả khối từ dưới lên | khối LIGHTNING 2 (`rag`, `cut`) |
| Trường nhiễu tô màu | Bụi, khói mềm, khí độc | Trường mật độ (đám mây chuyển động) cộng nhiễu fBm, tô qua bảng màu | `field`, `paint`, `dustField` |
| Hạt bay parabol | Giọt toé, đá văng, lá | Vị trí theo công thức đạn đạo, rơi lại, nằm yên hoặc tan | `land`, `drawDrops` |
| Quấn quanh hình trụ | Vật quấn quanh người (vòng sét, lốc) | Mỗi dải chia hai phần: nửa gần vẽ trước người (sáng), nửa xa vẽ sau người (tối, `back: true`) | sét quấn của `lib-fx` (vectorfx `--style wrap`), Gió C |
| Móc xoáy | Đầu cuộn của dòng xoáy | Dải thon chạy thẳng rồi cuộn tròn ở cuối, mọc dài rồi rút đuôi lại | `hook` (WIND) |
| Dải trên vòng 3D | Gió quấn có chiều sâu (lốc, sóng đất) | Điểm của một vòng quanh trục bất kỳ, mỗi điểm có độ sâu; một dải thon chỉ vẽ phần gần (sáng, trước người) hoặc phần xa (tối, sau người) | `ringAt`, `band` (WIND) |
| Mảnh dựng lại còn sống | Dùng một hình dựng lại từ ảnh tĩnh cho chuyển động | Đặt mảnh bằng dịch, xoay, co giãn, lật; đẩy các điểm của hình theo trường nhiễu trôi theo thời gian nên mép uốn động mà vẫn mượt; khói, quầng, năng lượng là ba lớp riêng | `piecePath`, `drawPiece` (WIND), Gió B, E, F, G |
| Cắt nửa vòng | Vòng ôm quanh người | Cùng một vòng vẽ hai lần, cắt lấy nửa trên ở lớp sau người và nửa dưới ở lớp trước người | Gió E |

| Đổi màu theo bảng | Dùng lại hình đã duyệt cho nguyên tố khác | Giữ nguyên hình và nhịp, chỉ truyền bảng màu khác | Bóng tối 2 (từ lửa), Băng (từ đá) |

## 3. Quy tắc chuyển động của nét

1. Báo trước, va chạm, tan biến (guide §2.1). Nét tan nguyên khối (sét, lưỡi gió), không vỡ vụn trừ khi vật liệu vỡ thật (băng, đá).
2. Lớn hơn thì thêm mảnh, không phóng to một mảnh (bài học của nước té). Mảnh phụ chậm 0,03 đến 0,12 s so với mảnh chính.
3. Nghĩ vật lý trước: khí bị đẩy ôm mép trước, chất lỏng chảy và loang sát đất, đá không đổi hình, khói và lá bị cuốn theo dòng.
4. Mỗi nét mọc dài rồi rút đuôi lại (đầu đi trước, đuôi đuổi theo), thay cho hiện lên rồi mờ đi tại chỗ.
5. Xem mỗi hiệu ứng trên nền tối, nền sáng và nền cỏ, và ở cỡ trong game (người cao khoảng 60 px). Tông sáng gần trắng không đọc được trên nền sáng: luôn có một tông giữa đậm hơn bọc ngoài (ví dụ làn khí trắng có viền xanh ngọc).

## 4. Ví dụ ghép: các kiểu gió

Các thẻ "Gió A" đến "Gió G" trong phòng thử, khối `WIND` trong `vfx_elements.js`. User khen Gió C nhất, A tạm được; các bản vẽ bằng dải gió cho B, D, E, F, G bị chê, nên chúng được làm lại theo ba ảnh tham khảo user gửi (`ref/vfx/wind-refs/`), dựng lại nhiều lớp tông như lửa.

| Thẻ | Mượn từ | Nét dùng |
|---|---|---|
| Gió A: xoáy chém | Lửa tái tạo 2 (cách 1) | Hình xoáy chém dựng lại từ `ref/vfx/swirl-slash` (`rebuild_wind_swirl.py`), quầng nhòe, mảnh phụ lật ngược, sợi gió cuộn vào, móc xoáy lúc tan |
| Gió B: lưỡi gió bay | Ảnh tham khảo (cách 1) | Mảnh "luồng có khói" dựng lại bay tới và dài ra, cụm khói tròn hai tông rơi lại dọc đường, mảnh "bùng ngang" lật lại bung xuyên qua người |
| Gió C: lốc xoáy 2 | Sét quấn quanh người, làn khí của cầu nước | Dải thon trên các vòng elip quanh trục lắc, nửa gần trước người và nửa xa sau người, lá bị cuốn, bụi chân |
| Gió D: gió quét | Ảnh luồng bụi gió (vẽ bằng code) | Bốn vệt bụi nhọn mũi có gai chĩa về sau, hai tông bụi lồng nhau, vệt bạc hà, móc trắng vút lên, tia lục |
| Gió E: vòng gió trói | Ảnh tham khảo (cách 1) | Hai mảnh vòng dựng lại ép dẹt quanh người (cắt nửa vòng trước và sau), siết vào rồi bung, mảnh "bùng dưới đất" trồi lên |
| Gió F: gió bốc | Ảnh tham khảo (cách 1) | Hai mảnh "lửa dưới đất" dựng lại trồi lên và dập dềnh, khói tròn bốc lên, vệt gió bốc thẳng |
| Gió G: dư chấn gió | Ảnh tham khảo (cách 1), Gió C | Mảnh luồng xoay dọc lao xuống, mảnh bùng dưới đất, hai mảnh bùng ngang bạt ra hai bên, sóng đất bằng dải của C; ba nhịp yếu dần |
