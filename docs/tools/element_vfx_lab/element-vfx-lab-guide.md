# Phòng thử VFX nguyên tố: nghiên cứu và cấu hình lớp

Trang `tools/element_vfx_lab/index.html` vẽ bộ hiệu ứng nguyên tố cơ sở đã duyệt (lửa, sét, bóng tối, nước, mưa, đất, băng, độc, ánh sáng; danh sách ở `element-vfx-lab-base-effects.md`), trong đó lửa, sét đi kèm và nước té dựng lại từ ảnh tham khảo, bằng Canvas 2D, không gọi fal.ai (0 USD). Bộ này làm mới từ nghiên cứu, độc lập với `lib-fx/` và các công thức có sẵn trong repo: không dùng chung code, không dùng chung bảng màu. Doc này ghi lại các nguyên tắc đã nghiên cứu, cấu hình lớp của từng nguyên tố và cách thêm nguyên tố mới.

Vòng 2 (2026-12-17): sau lần review đầu (sét và ánh sáng đẹp nhất, đất tạm ổn, các nguyên tố còn lại "fake" vì nét thô cứng, không ngẫu nhiên như vật lý), lửa, nước, băng, gió, độc, bóng tối được làm lại từ đầu và đất được làm thật hơn, theo các quy luật ở mục 2.5. Sét và ánh sáng giữ nguyên.

Vòng 3 (2026-12-18): lửa và nước chuyển sang kiểu vector art, nhiều lớp màu phẳng bổ sung nhau. Hai hiệu ứng này giờ vẽ bằng bộ vector (mục 2.6, mục 4); đất được giữ như vòng 2.

Vòng 4 (2026-12-18): lửa làm lại theo từng lớp của một ảnh gif tham khảo (hiệu ứng khói lửa màu lam) đổi sang đỏ cam, để nét mềm hơn và mẩu đứt ra gọn (mục 2.7).

Vòng 5 (2026-12-18): thêm thẻ "Lửa tái tạo": cùng ảnh gif đó được dựng lại bằng bộ tái tạo vector của repo (`lib-fx/_tools/vectorfx.py`) thay cho vẽ tay, rồi đổi màu sang đỏ cam (mục 2.8). Đây là ngoại lệ duy nhất với nguyên tắc độc lập ở trên, theo yêu cầu của user; thẻ "Lửa" vòng 4 vẫn giữ để so.

Vòng 6 (2026-12-18): thêm "Lửa tái tạo 2" (lửa và khói), "Sét tái tạo" (phần sét tách ra từ cùng ảnh) và "Lửa 2 + sét" (hai cái chơi cùng): mép mịn hơn, viền lửa nhạt dần ra nền, sét thành hiệu ứng riêng (mục 2.9). "Lửa tái tạo" giữ lại để so. Điểm user khen và quy tắc rút ra: `element-vfx-lab-fire-rebuild-lessons.md`.

Vòng 7 (2026-12-18): nước làm lại theo một ảnh gif tham khảo là một đòn bắn: "Đạn nước" (đạn vẽ bằng code, đổi cỡ và đường bay được), "Nước té" (dựng lại từ ảnh theo công thức của lửa), "Đòn bắn nước" (ghép hai phần) và "Loạt đạn nước" (ví dụ dùng lại: bốn viên nhỏ bay vòng cung). Bản cơ bản, mục 2.10 và `element-vfx-lab-water-shot-rebuild.md`. Thẻ "Nước" cũ giữ nguyên.

Vòng 8 (2026-12-18): bản 2 của đòn bắn nước theo góp ý: đạn thành "Quả cầu nước" (khối chất lỏng bằng metaball, phần nước bị quán tính kéo lại phía sau thành chuỗi khối tròn uốn theo đường bay, rớt giọt), "Nước té 2" (viền và dải sáng cho từng mảng, chơi chậm hơn, giọt hạt lệ), "Đòn bắn nước 2" và "Loạt cầu nước". Sau đó quả cầu tô mềm và trong suốt, thêm "Cầu nước lớn" và "Đòn cầu nước lớn" (to hơn 50 %, luồng khí trắng nhạt ôm phía trước như thiên thạch; cầu lớn té nhiều nước hơn chứ không té to hơn, nước té tô mềm trong suốt). Mục 2.10 và §4 của `element-vfx-lab-water-shot-rebuild.md`. Bốn thẻ bản 1 giữ để so.

Vòng 9 (2026-12-18): hai hiệu ứng mới. "Mưa nước xối", "Mưa nước nhẹ" và "Mưa nước theo dải": chiêu dồn nhiều hạt nước rơi nhanh xuống một vùng tròn hoặc một dải, hạt chạm đất vỡ thành vương miện nước nhỏ tô mềm như nước té của cầu lớn, cường độ là số hạt mỗi giây (§5 của `element-vfx-lab-water-shot-rebuild.md`). "Đất 2": chín tảng đá bốn dáng (nhọn, vát, khối, tảng tròn) xếp thành ngọn núi nhỏ, mỗi tảng giữ nguyên hình và trồi đều lên, tô bằng chuyển màu cứng có bậc (mục 2.11). Thẻ "Đất" cũ giữ để so.

Vòng 10 (2026-12-18): thẻ "Đất" cũ bị xoá, chỉ còn "Đất 2". Đất 2 bỏ năm lớp (khe sáng vàng, bóng đè, chớp đục, ánh khoáng, bụi lắng); các khối đá vẽ lại theo một bộ đá vector mẫu (không viền đen, ba mặt tô cứng, góc bo, vân sáng); vết nứt vẽ lại thành rãnh hình nêm có thành sáng, thành tối và ánh cam ở tâm (mục 2.11).

Vòng 11 (2026-12-18): Đất 2 được duyệt, giữ nguyên. Hai ảnh tham khảo của nó lưu ở `ref/vfx/earth-rocks/` (`rock-sheet.png` bộ đá vector, `glowing-crack.png` vết nứt phát sáng). Thêm "Đất 3": đường dư chấn, đá trồi lần lượt từ chỗ đập xuống, nhỏ ở đầu và to dần về cuối (mục 2.12).

Vòng 12 (2026-12-18): Đất 2 và Đất 3 được duyệt; công thức của cả hai ghi ở `element-vfx-lab-earth-recipe.md`. Thêm "Sét 2": tia sét từ trời xuống, vẽ như sét của lửa ("Sét tái tạo") nhưng màu trắng xanh, không làm tối nền, vết nứt đất như Đất 2 và 3 đổi sang màu sét (mục 2.13). Thẻ "Sét" cũ giữ để so.

Vòng 13 (2026-12-18): "Sét tái tạo" và "Sét 2" được duyệt, giữ nguyên. Sửa "Độc" cũ (bỏ vệt tím, chỉ một họ xanh độc, không viền tối) và thêm hiệu ứng "Đầu lâu độc" theo một tờ phác thảo (`ref/vfx/poison/poison-sketches.png`) (mục 2.14). "Độc" sau khi sửa được duyệt.

Vòng 14 (2026-12-18): "Độc" và "Đầu lâu độc" được duyệt; công thức ở `element-vfx-lab-poison-recipe.md`. Thêm bốn thẻ băng (mục 2.15): "Băng 2" và "Băng 3" giống hệt Đất 2 và Đất 3, chỉ đổi đá sang băng trong suốt; "Băng 4 (nhọn)" và "Băng 5 (nhọn)" là hai thẻ đó với khối băng nhọn chọn từ cùng bộ đá mẫu. Thẻ "Băng" cũ giữ để so.

Vòng 15 (2026-12-18): bốn thẻ băng được duyệt, công thức ở `element-vfx-lab-ice-recipe.md`; thẻ "Băng" cũ (gai băng trồi) bị xoá. Thêm "Dải độc" (mục 2.16): một dải độc phun dọc mặt đất theo ảnh concept `ref/vfx/poison/poison-stream-concept.png` (dải dài nhất), vẽ lại cho góc nhìn ngang, không đầu lâu.

Vòng 16 (2026-12-18): "Dải độc" làm lại thành vũng dài nằm sát đất và được duyệt. Thêm "Bóng tối 2" (mục 2.17): y hệt "Lửa tái tạo 2", chỉ đổi màu tối. Thẻ "Bóng tối" cũ giữ để so.

Vòng 17 (2026-12-18): "Bóng tối 2" được duyệt. Xoá bốn thẻ cũ bị chê: "Lửa" (cột lửa bùng), "Nước" (cột nước phun), "Gió" (lốc xoáy), "Bóng tối" (hố bóng tối); các mục nghiên cứu cũ về chúng ở mục 2 giữ làm lịch sử. Các thẻ còn lại là bộ hiệu ứng cơ sở để làm skill: danh sách, công thức và ảnh tham khảo ở `element-vfx-lab-base-effects.md`; công thức sét ở `element-vfx-lab-lightning-recipe.md`. Hai ảnh gốc của lửa và đòn bắn nước giờ lưu trong git ở `ref/vfx/fire-smoke-burst/` và `ref/vfx/water-shot/`.

Vòng 26 (2026-12-19): thêm nhóm hiệu ứng trạng thái bám trên thân, lặp liền: cháy, đóng băng, nhiễm độc, tê điện, ướt, trói gió (mục 2.19), và nút "Nhiều quân" để xem một hiệu ứng trên bảy quân nhỏ lệch nhịp như trên bản đồ thủ thành.

## 1. Chạy

- Mở thẳng `tools/element_vfx_lab/index.html` trong trình duyệt, hoặc `python -m http.server` trong thư mục đó rồi mở `http://127.0.0.1:8000/`.
- Trang có: thẻ chọn nguyên tố, khung xem 480 x 480 (đơn vị logic), nút Phát / Dừng, Phát lại, Lặp, tốc độ 1x / 0,5x / 0,25x, thanh kéo thời gian, thanh ba nhịp (báo trước, va chạm, tan biến), nền tối / sáng / cỏ, mục tiêu (hình nhân xám), rung màn hình, cỡ game (mục tiêu cao khoảng 60 px, đúng cỡ nhân vật trong game).
- Nút "Nhiều quân": cùng hiệu ứng trên bảy mục tiêu nhỏ (cao khoảng 55 px), mỗi quân ở một điểm khác nhau của vòng lặp, không rung màn hình: xem hiệu ứng trạng thái đọc được thế nào khi nhiều quân cùng mang. Thẻ có `loop: true` (nhóm trạng thái) lặp liền không nghỉ và thanh nhịp chỉ có một khúc "Lặp liền".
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
| Lửa | trường nhiễu bốc lên, lưỡi lửa tách mẩu | nổi lên theo lực nổi, chập chờn khoảng 3 lần mỗi giây, bọng lửa chạy dọc thân |
| Nước | metaball: khối tròn dính nhau, kéo thành dây, thắt thành giọt | lên rồi rơi theo parabol, đáp thì bẹt, vương miện thắt giọt muộn |
| Băng | lăng trụ không đều, mặt có gân, mép mẻ | mọc dây chuyền từ tâm, vượt quá, đứng im, rạn lan rồi vỡ, mảnh nảy |
| Sét | gấp khúc, chẻ nhánh | tức thì, nháy, đổi hình, đánh lại |
| Đất | khối to mép mẻ, vân lớp, vết nứt có nhánh | tích lực chậm, trồi nhanh, đá nảy, bụi lan sát đất rồi lắng |
| Gió | dải thon cong (viền xanh ngọc, lõi trắng), móc xoáy cuộn ở đầu, lưỡi trăng khuyết; không dùng phễu nhiễu | quay hoặc lướt liên tục, nét mọc dài rồi rút đuôi, cuốn theo lá và bụi, mỗi vật một quỹ đạo riêng |
| Độc | metaball đặc dính, khí là trường nhiễu | chậm, phình, cục bùn kéo sợi, khí bốc theo dòng xoáy, ở lại lâu |
| Ánh sáng | hình học sạch, thẳng đứng, đối xứng | đập xuống, thu hẹp, bay lên chậm |
| Bóng tối | mực đặc, xúc tu mọc từ vũng, hướng vào tâm | hút vào, tăng tốc, sụp, xúc tu quằn quại (độ cong chạy dọc thân) |

### 2.5 Quy luật VFX tự nhiên (vòng 2)

Nguồn vòng 2 (tóm tắt bằng lời của mình): [vfxdoc: alpha erosion](https://vfxdoc.readthedocs.io/en/latest/shaders/alpha-erosion/); realtimevfx.com: [lửa của Infernal Vel'Koz](https://realtimevfx.com/t/about-fire-from-infernal-velkoz/13491) và [lửa, khói của Battlerite](https://realtimevfx.com/t/how-are-these-fire-smoke-effects-made/11922); Unity: [mô phỏng chất lỏng cho lửa Ignitement](https://unity.com/blog/real-time-fluid-simulation-fire-vfx-ignitement-breakdown); JangaFX: [curl noise](https://jangafx.com/insights/curl-noise); Inigo Quilez: [domain warping](https://iquilezles.org/articles/warp); 80.lv: [lửa trại trong UE4](https://80.lv/articles/creating-a-campfire-vfx-in-ue4) và [gai băng](https://80.lv/articles/ice-spikes-vfx-production-tips-and-tricks); bài vật lý [vương miện nước và bất ổn Rayleigh–Plateau](https://arxiv.org/pdf/0806.3050); PolyU: [vì sao ngọn lửa nhấp nháy](https://polyu.edu.hk/me/news-and-events/news/2018/me-researchers-unveiled-the-secret-of-the-flicking-of-diffusion-flames); [metaball 2D](https://salvatorespoto.github.io/post/meta-balls).

Vì sao bản đầu trông "fake": hình vẽ tay bằng đường cong đều (lưỡi lửa chữ S, vòng elip, xúc tu lắc theo sin), hạt cùng cỡ cùng tốc độ, mọi thứ chạy theo cùng một nhịp. Mắt người nhận ra ngay sự đều đặn đó là máy móc. Các quy luật rút ra:

1. **Hình từ nhiễu, không từ nét vẽ tay.** Trò chơi lấy hình hữu cơ bằng một mặt nạ mềm bị ăn mòn bởi nhiễu fBm cuộn theo hướng chuyển động (lửa cuộn lên, khói cuộn lên, sương bò ngang). Ở đây mỗi lớp như vậy là một "trường" giá trị tính trên lưới thưa (2 đến 3 px logic) rồi phóng lên có làm mịn.
2. **Ăn mòn (alpha erosion) thay cho mờ dần.** Ngưỡng tăng theo tuổi: chỗ mỏng biến mất trước, chỗ dày sau, nên hình tan ra thành mẩu thay vì nhạt đều. Mép cứng cho lửa, mép mềm cho khói (bề rộng dải chuyển của ngưỡng).
3. **Màu theo mật độ (gradient map).** Một trường mật độ đi qua bảng màu: mép đỏ thẫm, giữa cam, lõi vàng; khí độc loãng tím, đặc xanh chanh. Dải màu có mép gọn (toon) nhưng hình vẫn mềm vì đến từ nhiễu.
4. **Méo miền (domain warping).** Lấy nhiễu để lệch toạ độ trước khi lấy nhiễu lần nữa: nét cuộn xoáy, không có vệt thẳng lặp lại.
5. **Chuyển động theo dòng xoáy (curl noise).** Hạt đi theo trường vận tốc không có điểm hút, điểm toả, nên bay thành dòng cuộn như khói thật. Vị trí hạt được tích phân từ lúc sinh ra (bước 1/60 s) nên kéo thanh thời gian vẫn đúng y hệt.
6. **Không có hai thứ giống nhau.** Cỡ hạt theo phân bố lệch (nhiều nhỏ, ít to), mỗi hạt có tuổi thọ, tốc độ, quỹ đạo, thời điểm văng riêng; các lớp và các mảnh bắt đầu, kết thúc lệch nhau.
7. **Chất lỏng là metaball.** Nhiều khối tròn cộng mật độ, bề mặt là đường đồng mức: khối gần nhau thì dính, xa nhau thì thắt rồi tách. Khối kéo giãn theo vận tốc, bẹt khi chạm đất. Ánh sáng giả: so mật độ hai phía của một điểm để biết mặt đó hướng về nguồn sáng hay không.
8. **Vật lý đúng cỡ.** Lửa nổi lên và nhấp nháy khoảng 3 lần mỗi giây với ngọn cỡ này (tần số giảm khi ngọn to lên), bọng lửa chạy dọc thân; nước theo parabol, vương miện là tấm nước dày mép rồi gợn sóng, ngón nước thắt thành giọt muộn và lệch nhau; khí lạnh nặng nên bò sát đất; bụi phanh nhanh vì lực cản; đá rơi nặng và nảy một lần.
9. **Không có vòng tròn hoàn hảo.** Vòng xung kích, gợn nước, mép vũng đều có bán kính thay đổi theo nhiễu và đứt quãng.
10. **Bề mặt có chi tiết.** Đá có vân lớp, đốm sần, mép mẻ; băng có mặt lệch, sống lệch tâm, vết rạn; nhưng chi tiết nằm dưới ba mặt sáng tối chính, không phá khối lớn.

### 2.6 Phong cách vector nhiều lớp màu (vòng 3)

Hình vẫn sinh từ nhiễu và vật lý như mục 2.5, nhưng cách tô đổi: không còn dải màu mềm chuyển dần, mỗi tông là một mảng phẳng mép sắc và mượt.

1. **Mảng phẳng từ đường đồng mức.** Lấy đường đồng mức của trường mật độ (marching squares), cắt góc hai lần (Chaikin) rồi nối bằng đường cong bậc hai: mép mượt như vẽ bằng bút Bezier, không răng cưa, không mờ.
2. **Ba đến năm tông, chồng từ tối ra sáng.** Tông ngoài cùng là hình bóng và cũng là viền; các tông trong nằm gọn trong nó (cắt theo hình bóng) nên không bao giờ tràn ra ngoài.
3. **Các lớp phải bổ sung nhau, không là vòng đồng tâm.** Chỉ cắt một trường ở nhiều mức cho ra các vòng giống bản đồ địa hình. Lửa dùng hai trường: ngọn ngoài (đỏ thẫm, đỏ cam) và ngọn trong nhỏ hơn có lưỡi riêng, cuộn nhanh hơn (cam, vàng, kem). Hai ngọn lệch nhịp nên hình các lớp đổi chỗ liên tục.
4. **Lệch tông trong về một phía.** Tông trong của lửa đặt thấp xuống vài px, nên đỉnh mỗi lưỡi có viền tối dày và chân lửa sáng nhất.
5. **Đổ bóng kiểu cel bằng cách dịch chính hình bóng.** Nước có nguồn sáng ở trên trái: một dải viền trắng ở mép sáng, một dải xanh đậm ở mép tối, một dải xanh trời ngay trong viền sáng, phần giữa là xanh thân. Các dải này có được bằng cách dịch hình bóng theo hướng sáng rồi chồng lên chính nó, nên luôn ôm sát hình dù nước đổi hình mỗi khung.
6. **Mềm chỉ ở một lớp.** Quầng sáng (lửa) và ánh nước vẫn là vùng mờ cộng màu phía sau, làm nền cho các mảng sắc nét; mọi lớp khác là mảng phẳng.
7. **Hạt cũng là hình phẳng hai tông.** Tàn lửa là hình thoi cam có tâm vàng, dài ra theo vận tốc; giọt nước là hạt lệ xanh có chấm trắng; bọt là cụm mây trắng lổn nhổn có bóng xanh lệch xuống.

### 2.7 Học lớp từ một ảnh tham khảo (vòng 4)

Ảnh gif tham khảo (91 khung, 40 ms mỗi khung) tách ra được các lớp sau; lửa vòng 4 làm đúng các lớp đó, đổi màu lam sang đỏ cam:

1. Chớp hình chữ V có quầng, kèm vài tia nhỏ: lớp Chớp bùng.
2. Cụm khói gồm các thùy tròn, hai ba tông phẳng: lớp Khói. Thùy là hình tròn thật (không phải metaball), nên viền là các bướu cung tròn như mây.
3. Lõi sáng nhạt bên trong, mép đậm hơn, có mảng màu đậm cắt vào: lớp Thân lửa và Giọt lửa trong. Lõi nhọn đầu.
4. Quầng mềm ôm sát lõi, đè lên khói: lớp Quầng sáng (chính hình lõi, làm nhòe bằng bóng mờ).
5. Tia cong từ chân lên hai bên và vòng bắn mỏng sát đất: lớp Roi lửa (đường cong chữ J mượt, một chỗ gấp nhẹ) và Vòng bắn (vài cung elip thon hai đầu).
6. Khói tan từ trong ra thành các mảnh trăng khuyết nhọn đầu, cong quanh lõi: mỗi thùy có một hình tròn "tẩy" đặt lệch về phía lõi, mở ra và lớn dần. Thùy trừ đi hình tròn cho ra mảnh trăng khuyết có hai đầu nhọn thật; mỗi thùy được tô và cắt riêng rồi mới chồng lên nhau, nên các mảnh tách rời nhau.
7. Lõi thắt thành dải chữ S, cuối cùng là khói mềm và tàn.

Quy tắc rút ra cho mép mềm:

- Hình tròn và đường cong tường minh cho mép đẹp hơn đường đồng mức của trường nhiễu: dùng trường chỉ cho hình mềm như lõi lửa, và làm mượt thêm (`relax` của `vshape`).
- Mảnh đứt ra phải là phép trừ hai hình mượt (tròn trừ tròn), không phải lỗ do nhiễu ăn vào: như thế đầu mảnh nhọn và gọn.
- Lớp méo (hơi nóng) không được cắt qua mép vector: dịch từng hàng làm mép phẳng thành răng cưa, nên chỉ làm méo phần không khí phía trên đỉnh lửa.
- Cặp màu bổ túc: khói tím xám đi với lõi cam, như khói lam tím đi với lõi lam nhạt trong ảnh tham khảo.

### 2.8 Dựng lại ảnh tham khảo bằng bộ tái tạo vector (vòng 5)

Thay vì vẽ tay theo các lớp của ảnh gif, vòng 5 cho bộ tái tạo của repo đọc thẳng ảnh gif (cách làm và lệnh trong `lib-fx/_core/formulas/vector/README.md`):

1. Ảnh gif đặt ở `lib-fx/_study/smoke-burst/reference.gif` (thư mục học, không vào git), profile `lib-fx/_core/formulas/vector/profiles/smoke-burst.json`: cắt khung `[166, 72, 643, 547]`, phóng x2, khung 0 đến 77, `fit.mode = trace` (lấy viền thẳng từ mặt nạ, không khớp nét), quầng `blur`.
2. Năm lớp màu, từ dưới lên: `smoke_dark` (khói tối), `smoke_light` (khói sáng), `blue` (dải lõi), `pale` (lõi), `white` (phần nóng nhất). Mỗi lớp là danh sách màu đo từ ảnh với dung sai 16 đến 20; còn 5 % điểm ảnh không thuộc lớp nào.
3. Ảnh gif bị chấm nhiễu (dithering) nên mặt nạ lởm chởm: `fit.mask_blur = 2.5` làm nhòe mặt nạ rồi cắt ở 0,5 trước khi lấy viền, và `smooth` mạnh hơn mặc định (`sigma` 6, `corner_deg` 125, `merge_tol` 1,2, `close_px` 3, `min_area` 30). Độ khớp với bản gốc (IoU trung vị): khói tối 0,83, khói sáng 0,90, dải lõi 0,80, lõi 0,80, phần trắng 0,85; không làm nhòe thì khớp cao hơn khoảng 0,05 nhưng mép răng cưa.
4. `python lib-fx/_tools/vectorfx.py rebuild smoke-burst` (khoảng 7 phút) ghi mỗi khung một file SVG; `python tools/element_vfx_lab/export_burst.py` đổi chúng sang toạ độ của phòng thử (tâm lõi về chân mục tiêu, tỉ lệ 0,36), bỏ mẩu dưới vài px, và ghi `vfx_burst_data.js` (một chuỗi path mỗi lớp mỗi khung, 25 khung mỗi giây).
5. Phòng thử chỉ tô lại: mỗi lớp một màu lửa giữ đúng thứ bậc sáng tối của bản gốc (khói tím lam sang nâu tím, dải lõi lam sang đỏ cam, lõi lam nhạt sang cam, trắng xanh sang kem vàng), thêm quầng sáng là ba vòng nét dày trong suốt bám theo hình lõi, và khói mềm lúc cuối (bộ tái tạo chỉ dựng mảng phẳng).

Muốn dựng hiệu ứng khác cùng cách: lập profile mới (`vectorfx.py init`), `check` cho tới khi phần không thuộc lớp nào dưới khoảng 5 %, `measure`, `rebuild`, rồi chép `export_burst.py` đổi tên lớp, ngưỡng mẩu và điểm neo.

### 2.9 Bản 2: tách sét, lớp lồng nhau, viền nhạt dần (vòng 6)

`tools/element_vfx_lab/rebuild_burst2.py` dùng cùng profile `smoke-burst` và cùng các hàm của bộ vector (`measure.layer_masks`, `full_targets`, `smooth_simplify`), nhưng tự chuẩn bị mặt nạ trước khi lấy viền:

1. Tách sét: trong ba màu lõi, hình 0 đến 23 là sét hết (tia báo trước, chớp chữ V, tia bay); hình 24 đến 32 lửa là khối lớn nhất còn lại sau khi mở hình bằng đĩa bán kính 16 px (của mặt nạ), phần mảnh còn lại (tia cong hai bên, vòng sát đất, tia bay) là sét; từ hình 33 là lửa hết. Khói tối chạy tiếp ra sau chỗ sét bị cắt và được lấp lỗ.
2. Lớp lồng nhau: dải đỏ cam = cả khối lửa, lõi cam = cam và kem, kem = kem; nên giữa hai tông chỉ có một đường mép.
3. Làm mượt: lửa và khói lấy trung bình với hình trước và sau (khói từ hình 24, lửa từ hình 25), nhòe (lõi 3,5 đến 4 px, khói 5 px), cắt ở 0,5, mở hình 2 px, bỏ mẩu và lỗ nhỏ, rồi `smooth_simplify` (`sigma` 6, `corner_deg` 125). Sét chỉ nhòe nhẹ và làm mượt nhẹ hơn để giữ mũi nhọn.
4. Ghi `vfx_burst2_data.js` (`window.VFX_BURST2`: `frames` cho 5 lớp lửa và khói, `lframes` cho 2 lớp sét: viền và lõi).

Trong phòng thử, viền ngoài của lửa đỏ và quầng sét vẽ bằng bóng mờ của canvas: hình được vẽ xa ngoài khung, chỉ bóng nhòe rơi vào khung, nên ra một dải chuyển màu liền bám theo hình (độ nhòe tính theo cỡ đang xem).

### 2.10 Đòn bắn nước: nước té dựng lại, đạn vẽ bằng code (vòng 7)

Ảnh tham khảo là một đòn bắn trên nền cỏ: vòng nước ở chỗ bắn, đạn bay tới mục tiêu, nước té khi trúng. Hai phần làm theo hai cách:

1. Nước té: `tools/element_vfx_lab/rebuild_water_shot.py` dựng lại theo công thức của lửa (lồng lớp, nhòe, cắt ở 0,5, bỏ mẩu nhỏ, `smooth_simplify`), nhưng nền có vân nên không đọc lớp theo bảng màu của profile: lấy nền là trung vị các hình trống, cộng trung bình ba lần lặp của đòn bắn (bớt nhiễu chấm của gif), phóng to 4 lần rồi chia bốn tông theo độ khác nền và độ xanh (trắng, xanh nhạt, xanh dương, hơi nước tối). Đuôi đạn còn lại trong 4 hình đầu được cắt đi. Ghi `vfx_water_shot_data.js` (`window.VFX_WATERSHOT`), toạ độ tính từ tâm mục tiêu nên đặt nước té ở đâu, cỡ nào cũng được.
2. Đạn và vòng bắn: vẽ bằng code (đầu hình liềm, thân, các dải đuôi đan chéo, quầng), vì ở ảnh gốc đạn chỉ cao khoảng 25 px và cần dùng lại. Một đòn là `shot(A, B, t0, fl, s, h, seed)`: điểm bắn, điểm trúng, lúc bắn, thời gian bay, cỡ, độ cao vòng cung, hạt giống; nước té lấy `hit` của đòn.
3. Bản 2 (vòng 8): dải thẳng nhọn không giống nước. Một khối nước bị ném đi thì phần nước phía sau bị quán tính kéo lại: vẽ đạn là một trường metaball, đầu tròn hơi dẹt, đuôi là chuỗi khối tròn đặt ở đúng chỗ đầu đã đi qua cách đây vài phần trăm giây (nên tự uốn theo đường bay), lắc qua lại và một nhánh nhỏ tách ra, cuối đuôi rớt giọt rơi theo trọng lực. Khối nước tô bằng dải chuyển màu liền và lõi sáng nhòe, không chia tông cứng (tông cứng làm nước trông nặng). Nước té 2 vẫn dùng hình dựng lại nhưng mỗi mảng có viền đậm, dải sáng ở mép trên trái và chơi chậm hơn, để từng mảnh đọc được riêng.

### 2.11 Đất 2: khối đá giữ dáng, tô cứng, không viền (vòng 9 và 10)

Góp ý: đất phải trồi lên thành từng khối, mỗi khối là một hình duy nhất từ đầu tới cuối, chỉ đi lên chứ không đổi dáng; màu dùng chuyển màu nhưng cứng và chắc hơn nước và lửa; các khối khác dáng nhau để cả cụm như một ngọn núi. Vòng 10: vẽ đá theo một bộ đá vector mẫu, không có nét đen đậm ở viền (xấu); vết nứt theo một ảnh rãnh nứt phát sáng.

1. Mỗi khối là một hình cố định (`rockShape`), một trong bốn dáng lấy từ bộ đá mẫu: `column` (trụ cao, đỉnh bằng), `spire` (đá nhọn), `block` (khối dẹt rộng có bậc), `boulder` (đá tròn); có thể lật. Mỗi dáng có ba mặt: mặt đỉnh, mặt trước và mặt bên (bóng, ở bên phải vì sáng từ trên trái). Góc bo tròn (đường cong qua từng góc).
2. Trồi lên: cả hình tịnh tiến lên khỏi mặt đất (cắt ở mặt đất), chậm dần (`ease.outC`) trong 0,4 đến 0,6 s, không vượt rồi bật lại; cuối hiệu ứng lún xuống, cũng giữ nguyên hình. Khối giữa trồi trước, khối ngoài trễ dần.
3. Không viền: hình đọc ra nhờ ba mặt khác độ sáng. Mỗi mặt là một dải chuyển màu dọc có một bậc gắt (mặt đỉnh sáng nhất, mặt trước nâu, mặt bên tối). Chi tiết theo bộ đá mẫu: vân sáng mảnh chạy từ mép đỉnh xuống, mẻ sáng ở mép đỉnh, rãnh tối trên mặt bên, chân tối dần vào đất. Đá văng và sỏi vẽ cùng kiểu: nền, một mặt sáng, một mặt tối, không viền.
4. Núi: trụ cao nhất ở giữa và ở sau, đá nhọn hai bên, khối dẹt và đá tròn thấp ở trước, đá tròn nhỏ ở hai đầu; vẽ từ sau ra trước.
5. Vết nứt: mỗi rãnh là một hình nêm gãy góc thẳng, to ở tâm, nhọn ở đầu, có nhánh. Lòng rãnh tối, thành xa (quay về phía người xem) sáng nâu, môi sáng mảnh ở mép gần; gần tâm lòng rãnh phát sáng vàng cam rồi nhạt ra ngoài (dải chuyển màu tròn cắt trong rãnh), tắt sau khi đá trồi.

### 2.12 Đất 3: đường dư chấn (vòng 11)

Góp ý: như một nhân vật đập xuống đất, các viên đá lần lượt trồi lên và to dần ở cuối; lấy chuyển động từ một ảnh tham khảo (một hàng mảnh đá trồi lên nghiêng về phía trước), nhìn theo góc của phòng thử.

1. Đường đi: từ chỗ đập (bên trái, x 36) chéo nhẹ về phía người xem tới sau mục tiêu (x 360). Mười một cụm; cỡ tăng theo lũy thừa 1,5 (cao 20 đến 175 px) và khoảng cách giữa các cụm cũng dãn theo cỡ, để các viên to không dính thành một khối.
2. Dáng: dùng lại các viên của Đất 2 (không viền, ba mặt tô cứng); đầu đường là đá tròn nhỏ, sau đó xen kẽ đá nhọn và đá mảnh dài (`shard`), hợp với chuyển động lao tới; khoảng một nửa số cụm có thêm một viên nhỏ cạnh bên, nghiêng hơn.
3. Chuyển động: mỗi viên nghiêng về phía trước 18 đến 29 độ và trượt ra khỏi đất theo trục của nó (không phải thẳng đứng), chậm dần, không vượt, giữ nguyên hình; cụm sau trồi trễ hơn cụm trước 0,055 s; viên to trồi lâu hơn (0,12 đến 0,24 s). Rung màn hình mạnh dần theo cỡ viên. Lún xuống theo cùng thứ tự.
4. Mỗi chân: chùm rãnh nứt hình nêm như Đất 2 (lòng sáng cam lúc trồi rồi tắt), quầng cam nhỏ, cụm bụi thấp và vài viên đá nhỏ văng; một rãnh nứt chính chạy dọc đường, đi trước các viên đá.

### 2.13 Sét 2: tia từ trời xuống, vẽ như sét của lửa (vòng 12)

Góp ý lần 1: không làm tối nền; làm lại sét theo kiểu vector, theo một bộ tia sét tham khảo (`ref/vfx/lightning/bolt-sheet.png`); vết nứt đất như Đất 2 và 3, đổi màu cho hợp. Bản đầu vẽ tia thành dải ba tông góc vát sắc (viền xanh, thân xanh nhạt, lõi trắng), chớp sao và vòng elip tím: user thấy chưa đẹp.

Góp ý lần 2: sét trong lửa ("Sét tái tạo") khá ổn, chỉ có hình chưa hợp; giữ cách vẽ đó, đổi hình thành tia từ trời xuống, màu trắng xanh. Bản hiện tại:

1. Cách vẽ lấy từ sét của lửa: mỗi hình là một khối phẳng, phần lớn là lõi trắng xanh `#f2fcff`, viền xanh `#5fc4ff` mảnh; mép rách mềm (mỗi bên của hình bị đẩy ra vào theo nhiễu, lõi có nhiễu riêng); quầng là chính hình làm nhòe hai tầng (`#7fd8ff` gần 9 px, `#2a6cff` xa 26 px), cộng sáng. Cam của sét lửa đổi sang xanh theo đúng thứ bậc sáng tối.
2. Hình mới: tia gấp khúc từ trời xuống chân mục tiêu (6 đến 7 khúc, lắc to ở trên, nhỏ dần gần đất, thỉnh thoảng lùi ngược một đoạn), to nhất ở trên trời rồi nhỏ dần xuống thành mũi nhọn ở chân (góp ý lần 3), hơi dày mỏng xen kẽ.
3. Chỗ chạm đất không có chớp toé (góp ý lần 3: đã có mảnh sét văng ra và đất nứt là đủ). Bản trước có chớp chữ V, khối chớp ở chân, hai móc cong và vòng sét quanh chân; nay bỏ hết. Còn lại: mảnh sét nhỏ nháy báo trước, mảnh sét nhỏ văng ra từ chân, điện dư dọc rãnh nứt.
4. Nhịp: tia hiện từ trên xuống trong 0,03 s, sáng 0,1 s (nháy theo 25 hình mỗi giây), rồi tắt liền một mạch trong 0,2 s: phần dưới rút trước, phần trên mất sau (chậm, nhanh, chậm), đầu cụt luôn nhọn và tia thon lại khi rút (góp ý lần 3: bản trước vỡ thành mảnh trôi ra, nhìn rời rạc). Đánh lại một lần, hình mới, yếu hơn, sau khi tia đầu đã tắt hẳn.
6. Hình tia (góp ý lần 4: tia đơn điệu; màu và ánh sáng giữ nguyên), theo ba ảnh hình dáng trong `ref/vfx/lightning/shape-ref-*.png`: đường chính đi qua 7 đến 9 nút, mỗi khúc giữa hai nút hoặc cong lượn (bezier bậc hai) hoặc thẳng có một chỗ gãy nhỏ, thỉnh thoảng lùi ngược một đoạn; độ dày theo nhiễu chậm (đoạn dày dẹt xen đoạn mảnh) nhân với độ thon trên to dưới nhỏ, có 2 đến 3 chỗ thắt như dải bị xoắn; mép có 6 đến 10 khía hoặc gai nhọn, mỗi cái một bên. Phần kèm: 3 đến 5 nhánh rẽ thõng xuống (không bao giờ chĩa ngược lên trời), gần nửa số nhánh chẻ đôi; 2 đến 3 móc cong nhỏ; 6 phần 10 lần có một sợi mảnh tách ra rồi nhập lại; 2 đến 3 nhánh con vẩy ngang gần đất; 2 đến 4 mảnh sét rời cạnh tia. Mỗi phần nhớ điểm nó mọc trên tia: hiện khi tia đi qua điểm đó, rút từ ngọn khi tia rút qua, nên cả cây sét vẫn tắt từ dưới lên liền mạch.
7. Thẳng hơn một chút (góp ý lần 5): độ lắc ngang của nút tối đa 30 px (trước 46), khúc lắc to chỉ 1,3 lần, độ cong mỗi khúc còn khoảng hai phần ba, lùi ngược ngắn hơn, đỉnh tia lệch khỏi mục tiêu tối đa 35 px (trước 60).
5. Vết nứt dùng chung hàm `crackPoly` với Đất 2 và 3 (đặt ở đầu file), đổi màu: lòng `#0d1530`, thành xa `#264a80`, môi `#93ccff`, lòng sáng `#f2fdff` rồi `#5cc6ff` rồi `#2650d8`; sáng lại khi đánh lại; điện dư (mảnh sét nhỏ cùng kiểu) nháy dọc rãnh.

Quy tắc rút ra: khi user khen cách vẽ của một hiệu ứng, giữ nguyên cách vẽ (khối, viền, mép, quầng, cách vỡ) và chỉ thay hình và màu; đừng nghĩ ra cách vẽ mới.

Duyệt (vòng 13): user chốt cả "Sét tái tạo" và "Sét 2" như hiện tại.

### 2.14 Độc: sửa màu và ba hiệu ứng theo phác thảo (vòng 13)

Góp ý lần 1: "Độc" cũ vẫn có lỗi vẽ (viền tối, gradient đục) như các hiệu ứng trước, và vệt tím không đẹp. Làm thêm vài hiệu ứng độc theo hình trong tờ phác thảo (`ref/vfx/poison/poison-sketches.png`: nổ gai từ vũng, vũng sủi bọt có đầu lâu, đầu lâu bay kéo lửa và khói, mũi tên độc).

1. "Độc" cũ: bỏ bảng màu tím; bùn, vũng và khí đều là một họ xanh (thân `#45a83e` lên `#8fdf58`, `#c4f57a`, `#efffd0`; vũng `#4aa83f` đến `#276f30`; khí `#3d8a44` đến `#98d85e`), các dải màu mềm hơn; bọt bỏ nét viền tím, chỉ còn khối trong mờ và một chấm sáng.
2. Cách vẽ của hiệu ứng mới (bảng `PZ`: `#0f3d24` sâu, `#1f7034` đậm, `#3aae46` giữa, `#76da4e` thân, `#b8f46a` sáng, `#eeffc8` nhạt, quầng `#7dff52`, khói `#173f2a`): mỗi hình là đường cong khép kín (bezier qua các điểm, chỉ đầu gai là góc nhọn), hai tông chồng nhau với gradient tuyến tính mượt, không có nét viền; quầng là chính hình đó làm nhòe (vẽ hình ra ngoài canvas, chỉ để bóng nhòe rơi vào), cộng sáng. Đầu lâu dùng chung một hình đơn vị (sọ tròn, hàm bo góc, hốc mắt, hốc mũi tam giác, ba răng), trắng xanh ở đỉnh xuống xanh lá, hốc xanh rêu.
3. Hai thẻ "Độc nổ gai" (vương miện gai bật lên từ vũng) và "Vũng độc sủi" (vũng sủi bọt có đầu lâu trồi lên) làm cùng vòng này đã bị user bỏ; "Độc" sau khi sửa được chốt.
4. "Đầu lâu độc" (`poison_skull`): đầu lâu bay 0,6 s theo vòng cung nhẹ, năm lưỡi lửa sau đầu (mỗi khúc đi sau khúc trước 0,016 s trên đường bay nên lưỡi uốn theo vòng cung; lưỡi sau sẫm, lưỡi trước sáng, trong suốt ở ngọn) và dải khói xanh đen mềm. Trúng: sao gai độc 8 cánh bung 0,08 s rồi thu và tan, khói vỡ tỏa ra, giọt rơi xuống. Vũng độc dưới chân to bằng vũng của "Độc" (góp ý: vũng nhỏ quá): cùng trường nhiễu bán kính 110 px và cùng dải màu, loang ra có vượt quá trong 0,4 s khi trúng, co lại một phần tư rồi tan ở cuối. Phần toé văng giữ nguyên (user thấy ổn). Thêm cục độc văng như "Độc" (góp ý tiếp): 11 cục bùn to nhỏ và 12 giọt nhỏ bay ra từ chỗ trúng theo parabol (trọng lực 900), cục to kéo đuôi dính; chạm đất thì bẹt chậm, nằm lại trên vũng và teo dần; cùng hàm metaball, dải màu và ánh sáng giả của "Độc" (chép nguyên). Thẻ dài thành 2,4 s để cục độc kịp nằm trên đất.

Quy tắc rút ra: một lớp dùng hình của lớp khác (quầng từ hình gai, hình lưỡi lửa) phải đứng sau lớp đó trong danh sách, nếu không nó vẽ theo hình của khung trước.

Duyệt (vòng 14): user chốt "Độc" và "Đầu lâu độc"; công thức ở `element-vfx-lab-poison-recipe.md`.

### 2.15 Băng 2 đến 5: đá của Đất đổi thành băng (vòng 14)

Yêu cầu: dùng lại ảnh đá mẫu của Đất (`ref/vfx/earth-rocks/rock-sheet.png`); hai hiệu ứng băng giống hệt Đất 2 và Đất 3, chỉ đổi khối đá sang màu băng và trong suốt; thêm hai hiệu ứng cùng kiểu với khối nhọn (đá của Đất 2 và 3 là đá tù).

1. Cùng thẻ, cùng code: "Băng 2" và "Băng 3" dùng chính `build` và các lớp của Đất 2 và Đất 3 (bố cục, chuyển động, nứt, nhịp y hệt). Lúc vẽ, mỗi lớp tạm đổi ba bảng màu (`RC` đá, `CR` vết nứt, `LDUST` bụi) sang bảng băng rồi trả lại.
2. Màu băng, ánh sáng vẫn từ trên trái, ba mặt tô cứng có bậc như đá: đỉnh `#f6fdff` xuống `#d8f3ff`; trước `#aee4fb`, `#82caf1`, `#56a3db`; bên `#4a8fcb`, `#3570ae`, `#27548f`; vân và mẻ trắng, rãnh `#1f4c84`, chân `#163f70`.
3. Trong suốt: thân khối vẽ ở 80 % (thấy mờ nền và mục tiêu phía sau); quầng xanh nhạt `#9fe6ff` nhòe 10 px quanh hình; hai dải sáng chéo trắng (28 % và 16 %) trong thân như ánh khúc xạ. Không viền.
4. Vết nứt: lòng `#10243a`, thành xa `#3d709a`, môi `#e2f7ff`, lòng rãnh sáng trắng rồi `#7fdcff` rồi `#2f86e0` thay cho cam. Đất đội ở chân thành tuyết sương hai tông (`#bfe0f0`, `#e6f6fd`); bụi thành sương băng trắng xanh.
5. Khối nhọn chọn từ cùng bộ đá mẫu, ba dáng mới: `fang` (đá tam giác, hàng trên), `horn` (đá nhọn lệch một bên, hàng hai bên phải) và `crystal` (lăng trụ cao như viên trụ bên phải nhưng đỉnh nhọn). Mặt sáng là mặt vát bên trái đỉnh, mặt tối là phần bên phải. Góc gần như không bo (0,12 thay cho 0,5) để đỉnh sắc.
6. "Băng 4 (nhọn)": bố cục Đất 2, đổi dáng: trụ và khối dẹt thành lăng trụ (hẹp hơn 18 %, cao hơn 8 %), đá nhọn tù thành tam giác, đá tròn thành sừng. "Băng 5 (nhọn)": đường dư chấn Đất 3, đá tròn thành sừng, đá mảnh dài thành lăng trụ, đá nhọn tù thành tam giác.

Duyệt (vòng 15): user chốt cả bốn thẻ băng, không sửa gì; công thức ở `element-vfx-lab-ice-recipe.md`. Thẻ "Băng" cũ bị xoá.

### 2.16 Dải độc: dải độc chảy loang sát mặt đất (vòng 15)

Yêu cầu: một hiệu ứng là một dải độc bị phun ra như dải dài nhất trong ảnh concept (`ref/vfx/poison/poison-stream-concept.png`), vẽ lại theo góc nhìn của mình, không vẽ đầu lâu; chỉ dải độc và hiệu ứng quanh nó.

Góp ý lần 1: bản đầu là một dải mũi nhọn bay trên không, sai. Dải độc phải luôn nằm dưới đất như một vũng nước, không nhọn. Bản hiện tại:

1. Cùng bảng màu và cách vẽ của "Đầu lâu độc" (bảng `PZ`, hình bezier khép kín, hai tông chồng nhau, quầng là chính hình làm nhòe, không viền). Code ở cuối khối `POISON 2`.
2. Vũng dài (`poison_stream`) nằm sát đất, vẽ sau lưng mục tiêu như vũng của "Độc" (mục tiêu đứng trên nó). Đường tâm trên mặt đất từ mép trái qua chân mục tiêu tới 170 px sau nó, lượn nhẹ theo chiều sâu. Bề ngang tính trên mặt đất (tối đa 140 px), trên màn hình nhân với độ dẹt K (0,36). Đuôi hẹp bằng một nửa, đầu dải là một thùy tròn (nửa hình elip trên mặt đất) lắc nhẹ như chất lỏng đang chảy. Mép xa gợn nhiễu mạnh hơn mép gần.
3. Ba lớp màu: mép ngoài xanh chanh, lớp trong xanh lá 72 % bề ngang, dải sáng trắng xanh 36 % dọc giữa rõ dần về phía đầu dải, cộng một vệt sáng mảnh dọc mép xa; đuôi nhạt dần ra nền.
4. Mảng loang xanh sẫm hình hữu cơ, dẹt theo mặt đất, trôi chậm về phía đầu dải trong lòng vũng (cắt theo lớp trong), như các mảng trong concept.
5. Quanh vũng: lưỡi lửa độc nhỏ bốc lên từ mặt vũng ở chỗ đầu dải đã chảy qua, nghiêng về sau và mọc rút theo nhịp riêng; thỉnh thoảng một lưỡi tách ra bay lên rồi tan; bọt bầu dục có chấm sáng nổi lên rồi tan; giọt toé lên từ đầu dải khi nó chảy tới rồi rơi lại. Quanh vũng có vết đất thấm (dải màu vũng của "Độc") rộng hơn vũng một chút.
6. Nhịp: chảy từ 0,08 s, đầu dải lan tới trong 0,6 s và chậm dần, qua chân mục tiêu ở khoảng 0,25 s; mỗi đoạn nở rộng ra trong 0,5 s sau khi đầu dải đi qua. Nằm yên tới 1,55 s rồi co lại và tan tới 2,4 s; vết đất tan trong 0,4 s cuối.

Quy tắc rút ra: "dải" của chất lỏng trong concept góc nhìn chéo có thể là vũng nằm trên đất; hỏi lại hoặc nghĩ theo vật lý (chất lỏng rơi xuống đất và chảy) trước khi vẽ thành vật bay.
Duyệt (vòng 16): user chốt "Dải độc" bản nằm sát đất.

### 2.17 Bóng tối 2: lửa tái tạo 2 đổi màu tối (vòng 16)

Yêu cầu: bóng tối làm y hệt lửa, chỉ đổi sang màu tối.

1. Cùng dữ liệu và cùng lớp của "Lửa tái tạo 2" (`vfx_burst2_data.js`, khối `BURST 2`): cùng hình, cùng làm mượt, cùng lõi lồng nhau, cùng nhịp. Hai hàm `smokeLayers` và `fireLayers` nhận bảng màu, nên thẻ mới chỉ truyền bảng khác.
2. Màu: khói đen tím `#1c1128` dưới, `#3a2650` trên; lõi tím sẫm `#4b1a8a` chứa tím `#8f4ae8` chứa tím nhạt gần trắng `#ecdcff`. Viền ngoài nhòe liền ra nền: tím `#7a2cff` sát mép, tím than `#3a0c78` xa hơn; lõi nhạt phát sáng `#c08cff`. Khói mềm lúc cuối đen tím.
3. Khói lấy tông sáng hơn đen một chút (`#1c1128` thay cho gần đen) để vẫn đọc được trên nền tối.

Duyệt (vòng 17): user chốt "Bóng tối 2"; thẻ "Bóng tối" cũ bị xoá.

### 2.18 Bốn kiểu gió thử ghép từ các nét đã duyệt (vòng 18)

Yêu cầu: gom mọi cách vẽ nét đã duyệt rồi làm bốn kiểu gió thử để chọn. Bảng các nét và cách mỗi kiểu gió mượn chúng: `element-vfx-lab-stroke-techniques.md`. Thẻ "Gió" cũ (phễu sợi khí là nhiễu trên mặt trụ quay) đã bị bỏ vì xấu và không dùng lại.

1. Gió A dựng lại hình xoáy chém từ `ref/vfx/swirl-slash` (bản băng, khung 02 đến 13) bằng `rebuild_wind_swirl.py`: phân tông theo màu gần nhất, lồng nhau, làm mượt theo hình kề, mở hình để bỏ nét băng nứt mảnh, `smooth_simplify` sigma 5, góc 130 độ. Dữ liệu `vfx_wind_swirl_data.js` (đường dẫn tính từ tâm xoáy, đơn vị px ảnh gốc, vẽ ở 0,42 lần).
2. Gió B, C, D vẽ bằng code trong khối `WIND` của `vfx_elements.js`, dùng chung `streak` (dải thon viền xanh ngọc lõi trắng, đầu đậm đuôi nhạt), `hook` (móc xoáy), `leaf`, `dust`.
3. Màu chung: xanh ngọc bạc hà, tông giữa `#4fc0a8` luôn bọc ngoài tông trắng để đọc được trên nền sáng; không viền tối; quầng chỉ dùng cho A và B (lốc và gió quét để không quầng cho ra chất khí).

Duyệt (vòng 19): user khen Gió C nhất, A tạm được; B và D cần nhiều tầng gió cuốn hơn, cộng hai hiệu ứng sáng tạo và một dư chấn gió từ trên xuống thổi ra hai bên. Bản làm bằng dải gió của C (lò xo gió, cầu gió, rồng gió) bị chê ở vòng 20.

Vòng 20: user gửi ba ảnh tham khảo (`ref/vfx/wind-refs/`: tấm năng lượng có khói bản lam và bản lục, tấm luồng bụi gió bốn hình) và dặn làm nhiều lớp như các hiệu ứng tái tạo. Gió B, D, E, F, G làm lại, A và C giữ nguyên:

1. `rebuild_wind_refs.py` dựng lại sáu mảnh của tấm bản lam (hai vòng, luồng có khói, bùng ngang, lửa dưới đất, bùng dưới đất) đúng cách của lửa: bốn tông năng lượng lồng nhau, khói xám hai tông (khói được lấp kín dưới phần năng lượng nằm trong nó), nhòe, cắt 0,5, `smooth_simplify` sigma 5, góc 135 độ, làm ở 3 lần cỡ ảnh vì ảnh nhỏ. Dữ liệu `vfx_wind_refs_data.js`, đường dẫn tính từ điểm neo của từng mảnh.
2. Trong lab mỗi mảnh đổi màu theo thứ tự sáng tối (năng lượng xanh ngọc, khói xám xanh), đặt bằng dịch, xoay, co giãn, lật; các điểm của hình bị đẩy nhẹ theo trường nhiễu trôi theo thời gian (`piecePath`) nên mép luôn uốn động mà vẫn mượt; quầng là lớp năng lượng ngoài cùng làm nhòe. Khói, quầng và năng lượng là ba lớp riêng.
3. Tấm luồng bụi gió là hình mờ chuyển động nên không dựng lại: Gió D vẽ bằng code theo cùng dáng (vệt bụi nhọn mũi, gai chĩa về sau, hai tông bụi lồng nhau, vệt bạc hà, móc trắng, tia lục).

Vòng 21: user khen Gió E rất đẹp (hai vòng dựng lại ép dẹt ôm quanh người, nửa sau vẽ sau người, siết rồi bung); B thiếu sống động và mềm, D (bụi vẽ bằng code) rất tệ, F và G chỉ như một hình chạy ngang, cần sinh động và tương tác hơn. Bài học: mảnh dựng lại đứng một mình trông như ảnh dán; nó sống khi (1) có bóng mờ theo sau, (2) các tông trượt lệch nhau và gợn chạy dọc thân, (3) có vật ôm quanh người như vòng của E, (4) khói phản ứng theo lực (bong ra, bị đẩy vòng qua người, cuộn ra hai bên). Bản 4:

1. `drawPiece` nhận thêm `flow` (gợn của trường nhiễu chạy dọc mảnh) và `lead` (mỗi tông sáng hơn lệch lên trước tông dưới và có hạt nhiễu riêng); `ringHalf` vẽ một mảnh vòng ép dẹt thành hai nửa (nửa xa ở lớp sau người, nửa gần ở lớp trước).
2. Gió B: ba bóng mờ, luồng dài ra giữa đường, vòng khí đứng lúc bắn, khói bong ra theo quán tính, hai vòng khí đứng ôm thân lúc trúng, khói bị đẩy vòng qua người.
3. Gió D: bỏ bụi vẽ bằng code; ba mảnh luồng dẹt sát đất có bóng mờ, hai luồng trên bị người làm lệch lên và loe ra, mỗi luồng chạm người thì có vòng dẹt ôm thân và bùng nhỏ phía sau.
4. Gió F: vòng siết dưới chân lúc báo trước, gió bốc phía sau người, năm vòng leo dọc thân, khói xoắn ốc chia trước sau.
5. Gió G: mỗi nhịp có vòng ôm ngực bị ép xuống chân, chạm đất thành sóng vòng dẹt lan rộng, hai bùng ngang trượt ra rồi phanh, khói cuộn ra hai bên.

Vòng 22: user thấy gần như ổn hết, chỉ Gió B chưa linh hoạt: khi trúng phải té gió ra phía sau mục tiêu. Bản 5 của B: luồng xuyên qua người, dẹt lại, rồi bảy luồng nhỏ (cùng mảnh dựng lại, có bóng mờ) té tung ra sau theo hình rẻ quạt, mỗi luồng vọt nhanh rồi chậm, dài ra, mỏng đi, hơi cong, như nước té khi gặp vật cản; mảnh bùng ngang mờ đi để không che luồng té. User cũng xin thêm Gió H "vạn khí quy tông": bảy nhóm gió nhỏ (mảnh luồng thu nhỏ) lần lượt xoáy vào bảy điểm xếp rẻ quạt quanh người ra chiêu, kết thành cụm khí (vòng nhỏ quay quanh lõi sáng), rồi phóng nối nhau theo đường cong bậc hai cắm vào người, mỗi lần trúng có vòng khí đứng và ba luồng té ra sau, cụm cuối bùng dưới chân và nở vòng dẹt quanh người như Gió E.

Vòng 23: user thấy bản 5 của B và bản đầu của H rối quá, xin đơn giản và mềm mại hơn. Bài học: nhiều lớp phải là lớp của cùng một vật (tông, bóng mờ, khói của nó), không phải nhiều vật khác nhau cùng lúc. Gió B bản 6 chỉ còn luồng bay với hai bóng mờ, xuyên qua người rồi tách thành ba dòng mềm xòe ra sau, vài cụm khói nhạt; bỏ vòng khí lúc bắn và lúc trúng, bùng ngang, khói vòng qua người. Gió H còn năm cụm, mỗi cụm ba sợi gió, mỗi lần trúng một dòng nhỏ xuyên ra sau, bỏ vòng khí từng lần trúng và bùng cuối, giữ vòng dẹt quanh người ở cụm cuối.

Vòng 24: user hỏi sao B và H không học D, F để tương tác với mục tiêu. Bài học: mỗi lần trúng người nên có một vật ôm lấy thân (vòng dẹt cắt nửa trước, nửa sau), không chỉ có gió đi xuyên qua. Gió B bản 7 thêm hai vòng dẹt nối nhau ôm thân lúc trúng, nở ra rồi tan trong khoảng 0,6 s, trước khi ba dòng té ra sau. Gió H thêm vòng dẹt nhỏ ôm thân ở chỗ trúng của mỗi cụm (sống 0,36 s, nhạt), vòng lớn ở cụm cuối giữ nguyên.

Vòng 25: user xin bỏ ba tia té ra sau của Gió B. Gió B bản 8 chỉ còn luồng bay có bóng mờ, hai vòng dẹt ôm thân lúc trúng, luồng xuyên qua rồi tan, vài cụm khói; dài 1,35 s.

### 2.19 Hiệu ứng trạng thái bám trên thân (vòng 26)

Hiệu ứng ở lại trên mục tiêu sau khi trúng (debuff theo nguyên tố). Công thức đã duyệt và bài học: `element-vfx-lab-status-recipe.md`. Trong game thủ thành nó hiện trên nhiều quân cùng lúc, nên ba yêu cầu riêng: lặp liền không giật, đọc được ở cỡ 55 đến 60 px, nhẹ (không dùng trường nhiễu `field` / `paint`). Code ở khối `STATUS` cuối `vfx_elements.js`; mỗi thẻ có `loop: true` và `hit: 0`.

1. **Lặp liền.** Mọi phần chuyển động là một trong hai thứ: (a) "khe" lặp một lần mỗi vòng (`slots(n, T, life, seed)`: n sự kiện mỗi vòng, tuổi tính theo `t` chia lấy dư cho `T`, sống quá một vòng thì vẽ thêm bản của vòng trước), hoặc (b) nhiễu đi vòng tròn (`pn(t, T, seed, f)`: `n2` lấy trên một đường tròn, `f` vòng mỗi chu kỳ). Mảnh gió dựng lại dùng `per` của `drawPiece` / `piecePath` cho cùng việc. Khung cuối và khung đầu trùng nhau (đã đo bằng hiệu điểm ảnh).
2. **Phần trước và sau thân.** Như Gió E: thứ ở sau người (lưỡi lửa sau lưng, mảnh băng sau, nửa xa của vòng, tia điện sau lưng) vẽ ở lớp `back`, thứ trước người nhỏ và thấp để không che mặt.
3. **Tô trong hình mục tiêu.** Ánh lửa hắt, sương giá, màu nhiễm độc, thân loé điện, thân ướt được cắt theo đúng hình nhân thử (`bodyPath`); trong game dùng mặt nạ alpha của sprite.
Vòng 27: user chê bản đầu của Cháy và Đóng băng, dặn băng làm đơn giản. Cháy bản 2 bỏ các lưỡi lửa rời (trông như hình dán) và vẽ một khối lửa liền: cụm lửa bốc lên từ viền thân là một trường metaball, cắt ở ba mức thành ba tông lồng nhau như "Lửa tái tạo 2" (`vstack`), nên các ngọn hoà vào nhau và mép giữa các tông là một đường liền. Đóng băng bản 2 bỏ các mảnh băng nhọn, chỉ còn một khối băng hộp vát góc trong suốt bọc trọn người (mặt trước, mặt bên, mặt trên tô cứng, mép trên viền sáng), chỉ ánh sáng chuyển động.

Vòng 28: user muốn lửa ít lại, bỏ tàn lửa; băng đổi hình, nhạt hơn, dùng một viên trong bộ đá mẫu thay khối hộp. Cháy bản 3 còn 26 cụm sau lưng và 8 cụm trước, cụm nhỏ và bốc thấp hơn, không tàn lửa. Đóng băng bản 3 là viên lăng trụ đỉnh nhọn của `ref/vfx/earth-rocks/rock-sheet.png` (kiểu `crystal` mà Băng 4, Băng 5 dùng), vẽ bằng chính bộ đá của khối EARTH (đưa ra `VFX_KIT.rock`: `KIND`, `rockShape`, `round`, `ICE_RC`), đủ to chứa người, nhạt khoảng 40 %.

Vòng 29: user muốn lửa trước và sau ít hơn nữa, băng đổi viên đá khác. Cháy bản 4 còn 16 cụm sau lưng và 4 cụm trước, gốc lửa nằm sát trong viền thân. Đóng băng bản 4 dùng viên đá cao đỉnh bằng, góc bo (kiểu `column` của Băng 2) thay viên lăng trụ nhọn.

Vòng 30: user xin thêm cho mỗi trạng thái một dạng vòng quay quanh thân, đơn giản. Sáu thẻ "(vòng quay)" dùng chung một hàm `orbitCard` (khối STATUS, mục 7): vòng dẹt ngang eo, ba vật của nguyên tố (ngọn lửa ba tông, mảnh băng hai mặt, bọt độc, sao điện, giọt nước, lá) bay vòng một lần mỗi 1,6 s, mỗi vật kéo đuôi thon hai tông dọc vòng; nửa gần vẽ trước người, nửa xa vẽ sau người, nhỏ và nhạt hơn. Thêm nguyên tố mới chỉ cần màu đuôi và hàm vẽ vật.

4. **Mượn công thức đã duyệt, không vẽ mới:** lưỡi lửa ba tông lồng nhau và quầng nhòe của "Lửa tái tạo 2"; mặt băng tô cứng, trong suốt 80 % của "Băng 2"; bọt ba tông và vũng của "Độc"; tia lõi trắng viền xanh, quầng hai tầng của "Sét 2"; giọt hạt lệ, mặt sáng và chấm trắng của quả cầu nước; hai vòng dựng lại của "Gió E" cộng dải quay của "Gió C".

| Thẻ | Vòng | Thứ đọc được ở cỡ game |
|---|---|---|
| Cháy (trạng thái) | 1,6 s | Lửa mỏng liền ôm viền thân, nhô lên khỏi đầu một chút |
| Đóng băng (trạng thái) | 2,4 s | Một viên băng cao đỉnh bằng, nhạt, bọc trọn người |
| Nhiễm độc (trạng thái) | 2 s | Thân xanh, vũng độc dưới chân, bọt nổi |
| Tê điện (trạng thái) | 1,2 s | Tia điện liên tục, quầng xanh, sao quay trên đầu |
| Ướt (trạng thái) | 2 s | Thân sẫm bóng, giọt trượt, vũng nước |
| Trói gió (trạng thái) | 2 s | Hai vòng gió ôm gối và ngực |

## 3. Cấu hình lớp của từng nguyên tố

Bảng dưới lấy từ `vfx_elements.js` (lớp sau mục tiêu đứng đầu, rồi các lớp trước mục tiêu theo thứ tự vẽ). "Sống" là khoảng thời gian lớp được vẽ, tính từ đầu hiệu ứng.

### Lửa tái tạo: Khói lửa bùng (dựng lại từ ảnh tham khảo)

Dài 3,12 s, va chạm lúc 0,88 s. Dải màu (tối đến sáng): `#4a0c06` `#9a1d0c` `#e2461c` `#ff9a2e` `#ffc46a` `#ffe9ad` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Dựng lại bằng bộ tái tạo vector của repo (`vectorfx.py`, profile `smoke-burst`, chế độ trace): mỗi khung của ảnh gif được tách thành 5 lớp màu, mỗi lớp lấy viền rồi làm mượt kiểu Illustrator (Smooth & Simplify, không điểm gãy), nên hình và nhịp đúng như bản vẽ tay gốc: chớp chữ V, cụm khói thùy tròn, lõi sáng có lưỡi đậm, tia cong, rồi khói tan thành mảnh trăng khuyết nhọn đầu và lõi thắt thành dải chữ S. Mẩu nhỏ hơn vài px (hạt nhiễu của ảnh gif) bị bỏ khi xuất.
- **Màu:** Giữ đúng thứ bậc sáng tối của bản gốc, chỉ đổi màu: khói tối và khói sáng tím lam sang nâu tím (bổ túc với cam), dải lõi lam sang đỏ cam, lõi lam nhạt sang cam, phần trắng xanh nóng nhất sang kem vàng. Quầng sáng là ba vòng nét dày trong suốt bám theo hình lõi (đỏ rộng, cam vừa, vàng hẹp) cộng sáng lên khói.
- **Nhịp:** Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, 78 hình (3,12 s). Tia nhỏ báo trước, chớp chữ V ở hình 22 (khung va chạm), khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60; khói mềm thêm ở cuối.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau mục tiêu) | Thân | thường | 0,00 đến 3,12 | Hai lớp khói dựng lại (tối dưới, sáng trên), tô phẳng; mép là đường cong Bezier đã làm mượt từ viền của bản gốc. |
| Khói mềm (sau mục tiêu) | Tan biến | thường | 2,08 đến 3,12 | Khói mềm mép nhòe bốc lên lúc cuối, như phần khói mờ cuối ảnh gốc (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm). |
| Quầng sáng | Quầng sáng | cộng màu | 0,00 đến 3,12 | Quầng sáng theo đúng hình lõi: ba lớp lõi tô thêm ba vòng nét dày trong suốt (rộng đỏ, vừa cam, hẹp vàng), cộng sáng lên khói và nền như vùng nhòe quanh lõi của bản gốc, tắt dần theo lõi. |
| Lõi lửa | Lõi | thường | 0,00 đến 3,12 | Ba lớp lõi dựng lại: dải đỏ cam, lõi cam, phần kem vàng nóng nhất; gồm cả tia nhỏ báo trước, chớp chữ V, tia cong và vòng bắn của bản gốc. |

### Lửa tái tạo 2: Lửa và khói (dựng lại, đã tách sét)

Dài 3,12 s, va chạm lúc 0,88 s. Dải màu (tối đến sáng): `#4a0c06` `#9a1d0c` `#f0561c` `#ffad3a` `#ffc46a` `#fff1c6` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Dựng lại từ ảnh tham khảo bằng bộ tái tạo vector của repo, bỏ phần sét ra hiệu ứng riêng. Ba lớp lõi lồng nhau (lớp dưới chứa lớp trên) và mỗi lớp được làm mượt cùng hai hình kề trước sau, rồi nhòe và lấy viền Bezier: mép giữa các tông là một đường cong liền, không đứt gãy hay gấp khúc.
- **Màu:** Khói nâu tím, lõi đỏ cam, cam, kem vàng như bản 1. Viền ngoài của lửa đỏ nhạt dần ra nền bằng một dải nhòe liền (đỏ cam gần mép, đỏ sẫm xa hơn) thay cho ba vòng nét phân tầng.
- **Nhịp:** Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, 78 hình (3,12 s). Lửa bắt đầu từ hình 24 (ngay sau chớp sét), khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau mục tiêu) | Thân | thường | 0,00 đến 3,12 | Hai lớp khói (tối dưới, sáng trên) dựng lại từ ảnh gốc; mỗi lớp được làm mượt cùng hai hình kề trước sau nên mép không giật. |
| Khói mềm (sau mục tiêu) | Tan biến | thường | 2,08 đến 3,12 | Khói mềm mép nhòe bốc lên lúc cuối (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm). |
| Viền nhạt dần | Quầng sáng | cộng màu | 0,00 đến 3,12 | Viền ngoài của lửa đỏ nhạt dần ra nền: chính hình lửa làm nhòe thật (một dải chuyển màu liền, không chia vòng), đỏ cam sát mép, đỏ sẫm loang xa hơn. |
| Lõi lửa | Lõi | thường | 0,00 đến 3,12 | Ba lớp lõi lồng nhau (dải đỏ cam chứa lõi cam chứa phần kem vàng), nên giữa hai tông chỉ có một đường mép mượt, không còn vụn răng cưa. |
| Lõi sáng | Quầng sáng | cộng màu | 0,00 đến 3,12 | Phần kem vàng phát sáng nhẹ vào lớp cam quanh nó, cũng là nhòe liền một dải. |

### Sét tái tạo: Sét đi kèm lửa (tách từ ảnh tham khảo)

Dài 3,12 s, va chạm lúc 0,88 s. Dải màu (tối đến sáng): `#7a1e08` `#c2360e` `#ff4a12` `#ff8a2a` `#ff9a3c` `#ffe2b0` `#fff6dc`, màu nhấn `#ff8a2a`.

- **Hình:** Phần sét tách ra từ cùng ảnh tham khảo: tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên và vòng sét sát đất. Sét giữ mũi nhọn (làm mượt nhẹ hơn lửa) và không làm mượt theo thời gian vì sét chỉ sống một hai hình.
- **Màu:** Lõi trắng kem, viền cam, quầng cam và đỏ cam nhòe liền; sáng hơn lửa để làm điểm nhấn.
- **Nhịp:** Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, 78 hình (3,12 s). Tia nhỏ báo trước, chớp chữ V ở hình 22 (khung va chạm), tia cong hai bên ở hình 25 đến 29.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Quầng sét | Quầng sáng | cộng màu | 0,00 đến 3,12 | Quầng của sét: hình sét làm nhòe hai tầng (cam gần, đỏ cam xa), sáng mạnh như ảnh gốc. |
| Sét | Chớp | thường | 0,00 đến 3,12 | Tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên chân lửa và vòng sét sát đất, dựng lại từ ảnh gốc: viền cam, lõi trắng kem. |

### Lửa 2 + sét: Lửa tái tạo 2 chơi cùng sét tái tạo

Dài 3,12 s, va chạm lúc 0,88 s. Dải màu (tối đến sáng): `#4a0c06` `#9a1d0c` `#f0561c` `#ffad3a` `#ffc46a` `#fff1c6` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Hai hiệu ứng tách rời chơi cùng lúc: sét mở màn và quất quanh chân, lửa và khói bùng sau đó. Tắt lớp "Sét" và "Quầng sét" thì còn lửa riêng.
- **Màu:** Như hai thẻ riêng: sét trắng cam sáng hơn lửa đỏ cam.
- **Nhịp:** Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, 78 hình (3,12 s). Sét chớp ở hình 22, lửa bùng ngay sau.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau mục tiêu) | Thân | thường | 0,00 đến 3,12 | Hai lớp khói (tối dưới, sáng trên) dựng lại từ ảnh gốc; mỗi lớp được làm mượt cùng hai hình kề trước sau nên mép không giật. |
| Khói mềm (sau mục tiêu) | Tan biến | thường | 2,08 đến 3,12 | Khói mềm mép nhòe bốc lên lúc cuối (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm). |
| Viền nhạt dần | Quầng sáng | cộng màu | 0,00 đến 3,12 | Viền ngoài của lửa đỏ nhạt dần ra nền: chính hình lửa làm nhòe thật (một dải chuyển màu liền, không chia vòng), đỏ cam sát mép, đỏ sẫm loang xa hơn. |
| Lõi lửa | Lõi | thường | 0,00 đến 3,12 | Ba lớp lõi lồng nhau (dải đỏ cam chứa lõi cam chứa phần kem vàng), nên giữa hai tông chỉ có một đường mép mượt, không còn vụn răng cưa. |
| Lõi sáng | Quầng sáng | cộng màu | 0,00 đến 3,12 | Phần kem vàng phát sáng nhẹ vào lớp cam quanh nó, cũng là nhòe liền một dải. |
| Quầng sét | Quầng sáng | cộng màu | 0,00 đến 3,12 | Quầng của sét: hình sét làm nhòe hai tầng (cam gần, đỏ cam xa), sáng mạnh như ảnh gốc. |
| Sét | Chớp | thường | 0,00 đến 3,12 | Tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên chân lửa và vòng sét sát đất, dựng lại từ ảnh gốc: viền cam, lõi trắng kem. |

### Bóng tối 2: Lửa bóng tối (y hệt Lửa tái tạo 2, đổi màu tối)

Dài 3,12 s, va chạm lúc 0,88 s. Dải màu (tối đến sáng): `#1c1128` `#3a2650` `#4b1a8a` `#6a2cc0` `#8f4ae8` `#c79cff` `#ecdcff`, màu nhấn `#8f4ae8`.

- **Hình:** Y hệt "Lửa tái tạo 2": cùng hình dựng lại từ ảnh tham khảo, ba lớp lõi lồng nhau làm mượt theo hình kề, khói hai lớp và khói mềm lúc cuối. Chỉ đổi màu.
- **Màu:** Khói đen tím (#1c1128 dưới, #3a2650 trên), lõi tím sẫm #4b1a8a chứa tím #8f4ae8 chứa phần tím nhạt gần trắng #ecdcff. Viền ngoài tím nhòe liền ra nền (tím #7a2cff sát mép, tím than #3a0c78 xa hơn), lõi nhạt phát sáng tím hồng nhẹ; khói mềm lúc cuối đen tím.
- **Nhịp:** Đúng nhịp ảnh gốc: 25 hình vẽ mỗi giây, 78 hình (3,12 s). Như "Lửa tái tạo 2": bùng từ hình 24, khói bung trong 2 hình, tan từ khoảng hình 30, lõi tắt gần hình 60.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau mục tiêu) | Thân | thường | 0,00 đến 3,12 | Hai lớp khói (tối dưới, sáng trên) dựng lại từ ảnh gốc; mỗi lớp được làm mượt cùng hai hình kề trước sau nên mép không giật. |
| Khói mềm (sau mục tiêu) | Tan biến | thường | 2,08 đến 3,12 | Khói mềm mép nhòe bốc lên lúc cuối (bộ tái tạo chỉ dựng mảng phẳng nên phần này vẽ thêm). |
| Viền nhạt dần | Quầng sáng | cộng màu | 0,00 đến 3,12 | Viền ngoài của lửa đỏ nhạt dần ra nền: chính hình lửa làm nhòe thật (một dải chuyển màu liền, không chia vòng), đỏ cam sát mép, đỏ sẫm loang xa hơn. |
| Lõi lửa | Lõi | thường | 0,00 đến 3,12 | Ba lớp lõi lồng nhau (dải đỏ cam chứa lõi cam chứa phần kem vàng), nên giữa hai tông chỉ có một đường mép mượt, không còn vụn răng cưa. |
| Lõi sáng | Quầng sáng | cộng màu | 0,00 đến 3,12 | Phần kem vàng phát sáng nhẹ vào lớp cam quanh nó, cũng là nhòe liền một dải. |

### Đạn nước: Đạn nước bay (vẽ bằng code, dùng lại được)

Dài 1,10 s, va chạm lúc 0,95 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#45c4f6`.

- **Hình:** Phần đạn của đòn bắn nước: đầu hình liềm xanh ngọc viền trắng, thân xanh thon về sau, đuôi gồm các dải xanh đậm thon dần đan chéo thành hình chữ X như ảnh gốc. Mọi nét là đường cong khép kín đã làm tròn, không có góc gãy.
- **Màu:** Năm tông xanh từ đậm ở đuôi tới xanh ngọc ở đầu, viền trắng ở mũi, quầng xanh mềm quanh đầu.
- **Nhịp:** Đuôi dài ra trong khoảng 0,5 s đầu (30 lên 140 đơn vị ảnh gốc), các dải đuôi lượn liên tục. Cỡ, đường bay (thẳng hoặc vòng cung) và số viên là tham số nên dùng lại cho loạt đạn nhỏ.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Quầng đạn | Quầng sáng | cộng màu | 0,00 đến 1,10 | Quầng xanh mềm quanh đầu đạn. |
| Đạn nước | Lõi | thường | 0,00 đến 1,10 | Đầu đạn hình liềm xanh ngọc có viền trắng, thân xanh, đuôi là các dải xanh đậm thon dần đan chéo nhau như ảnh gốc; đuôi dài ra khi bay và co lại vào chỗ trúng. Vẽ bằng code nên đổi cỡ, đổi đường bay được. |
| Giọt rơi sau đạn | Hạt | thường | 0,00 đến 1,10 | Vài giọt nhỏ rơi lại phía sau đạn, chìm xuống một chút rồi tắt. |

### Nước té: Nước té khi trúng (dựng lại từ ảnh tham khảo)

Dài 1,00 s, va chạm lúc 0,10 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#86d4f4`.

- **Hình:** Dựng lại từ ảnh tham khảo bằng bộ tái tạo vector theo đúng công thức của lửa: tách khỏi nền cỏ, lấy trung bình ba lần lặp của ảnh, chia bốn tông, lồng lớp, làm nhòe rồi lấy viền Bezier. Chớp hình sao trắng, sau đó các mảng nước hình liềm, răng cưa bắn ra phía trước và một vệt nước sát đất.
- **Màu:** Trắng, xanh nhạt, xanh dương lồng nhau; quầng xanh nhòe liền quanh phần sáng; hơi nước xanh đậm trong mờ phía sau.
- **Nhịp:** Đạn bay khoảng 0,6 s ở ảnh gốc, nước té 12 hình cách nhau 30 ms (0,36 s), giọt bắn còn thêm khoảng 0,3 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,00 | Mảng xanh đậm trong mờ quanh chỗ trúng (lớp "deep" của ảnh gốc), làm nhòe mép thật nên không có viền cứng; tan dần. |
| Nước té | Va chạm | thường | 0,00 đến 1,00 | Ba lớp lồng nhau dựng lại từ ảnh gốc (xanh chứa xanh nhạt chứa trắng): chớp sao trắng, rồi các mảng nước hình liềm và răng cưa bắn ra phía trước, mép là đường cong mịn; nhạt dần như ảnh gốc. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,00 | Các mảng sáng của nước té làm nhòe thật thành quầng xanh liền một dải trong 6 hình đầu. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,00 | Giọt nước tròn có chấm sáng và vài bọt vòng bay ra theo đường cong rơi, phần lớn hướng về phía trước. |

### Đòn bắn nước: Bắn, bay, trúng và té nước

Dài 1,40 s, va chạm lúc 0,50 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#45c4f6`.

- **Hình:** Ghép hai phần: vòng nước mỏng ở chỗ bắn, đạn nước bay thẳng tới mục tiêu (đuôi co lại vào chỗ trúng), rồi nước té dựng lại từ ảnh gốc kèm giọt bắn.
- **Màu:** Như hai thẻ "Đạn nước" và "Nước té".
- **Nhịp:** Vòng bắn 0,3 s, đạn bay 0,42 s (quãng ngắn hơn ảnh gốc), trúng ở 0,50 s. Đạn bay khoảng 0,6 s ở ảnh gốc, nước té 12 hình cách nhau 30 ms (0,36 s), giọt bắn còn thêm khoảng 0,3 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,40 | Mảng xanh đậm trong mờ quanh chỗ trúng (lớp "deep" của ảnh gốc), làm nhòe mép thật nên không có viền cứng; tan dần. |
| Vòng bắn | Báo trước | cộng màu | 0,00 đến 1,40 | Vòng nước mỏng dựng ngang đường đạn ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh. |
| Quầng đạn | Quầng sáng | cộng màu | 0,00 đến 1,40 | Quầng xanh mềm quanh đầu đạn. |
| Đạn nước | Lõi | thường | 0,00 đến 1,40 | Đầu đạn hình liềm xanh ngọc có viền trắng, thân xanh, đuôi là các dải xanh đậm thon dần đan chéo nhau như ảnh gốc; đuôi dài ra khi bay và co lại vào chỗ trúng. Vẽ bằng code nên đổi cỡ, đổi đường bay được. |
| Giọt rơi sau đạn | Hạt | thường | 0,00 đến 1,40 | Vài giọt nhỏ rơi lại phía sau đạn, chìm xuống một chút rồi tắt. |
| Nước té | Va chạm | thường | 0,00 đến 1,40 | Ba lớp lồng nhau dựng lại từ ảnh gốc (xanh chứa xanh nhạt chứa trắng): chớp sao trắng, rồi các mảng nước hình liềm và răng cưa bắn ra phía trước, mép là đường cong mịn; nhạt dần như ảnh gốc. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,40 | Các mảng sáng của nước té làm nhòe thật thành quầng xanh liền một dải trong 6 hình đầu. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,40 | Giọt nước tròn có chấm sáng và vài bọt vòng bay ra theo đường cong rơi, phần lớn hướng về phía trước. |

### Loạt đạn nước: Loạt đạn nước nhỏ (cùng đạn và nước té, thu nhỏ)

Dài 1,70 s, va chạm lúc 0,43 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#45c4f6`.

- **Hình:** Ví dụ dùng lại: bốn viên đạn nước cỡ một nửa, bay theo vòng cung khác nhau, cách nhau 0,12 s, mỗi viên té nước thu nhỏ ở chỗ trúng. Không vẽ thêm gì mới.
- **Màu:** Như "Đòn bắn nước".
- **Nhịp:** Bốn viên bắn cách nhau 0,12 s, mỗi viên bay 0,38 s; nước té mỗi viên dài như ảnh gốc.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,70 | Mảng xanh đậm trong mờ quanh chỗ trúng (lớp "deep" của ảnh gốc), làm nhòe mép thật nên không có viền cứng; tan dần. |
| Vòng bắn | Báo trước | cộng màu | 0,00 đến 1,70 | Vòng nước mỏng dựng ngang đường đạn ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh. |
| Quầng đạn | Quầng sáng | cộng màu | 0,00 đến 1,70 | Quầng xanh mềm quanh đầu đạn. |
| Đạn nước | Lõi | thường | 0,00 đến 1,70 | Đầu đạn hình liềm xanh ngọc có viền trắng, thân xanh, đuôi là các dải xanh đậm thon dần đan chéo nhau như ảnh gốc; đuôi dài ra khi bay và co lại vào chỗ trúng. Vẽ bằng code nên đổi cỡ, đổi đường bay được. |
| Giọt rơi sau đạn | Hạt | thường | 0,00 đến 1,70 | Vài giọt nhỏ rơi lại phía sau đạn, chìm xuống một chút rồi tắt. |
| Nước té | Va chạm | thường | 0,00 đến 1,70 | Ba lớp lồng nhau dựng lại từ ảnh gốc (xanh chứa xanh nhạt chứa trắng): chớp sao trắng, rồi các mảng nước hình liềm và răng cưa bắn ra phía trước, mép là đường cong mịn; nhạt dần như ảnh gốc. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,70 | Các mảng sáng của nước té làm nhòe thật thành quầng xanh liền một dải trong 6 hình đầu. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,70 | Giọt nước tròn có chấm sáng và vài bọt vòng bay ra theo đường cong rơi, phần lớn hướng về phía trước. |

### Quả cầu nước: Quả cầu nước bay (bản 2)

Dài 1,10 s, va chạm lúc 0,95 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#5cc0f6`.

- **Hình:** Đạn nước làm lại thành một khối chất lỏng: quả cầu ở đầu, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền nhau (không còn dải thẳng nhọn), nhỏ dần về sau, lắc qua lại và uốn theo đường bay vòng cung; cuối đuôi thắt lại và rớt ra từng giọt.
- **Màu:** Không chia tông cứng: dải chuyển màu ngang hướng bay từ xanh sáng #a8ecff (trên) qua #43aef2 tới #2672d4 (dưới), dải thứ hai làm đuôi sẫm dần về cuối, lõi sáng #d8f8ff nhòe bên trong (cách làm quầng của lửa, cắt trong khối nước), vệt bóng trắng mép mờ; quầng ngoài là chính khối nước làm nhòe.
- **Nhịp:** Mỗi khối đuôi đi sau khối trước 0,022 s trên cùng đường bay; giọt rớt ra mỗi 0,045 s, sống 0,2 đến 0,32 s. Cỡ, đường bay và số quả là tham số như bản 1.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Quầng cầu nước | Quầng sáng | cộng màu | 0,00 đến 1,10 | Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi. |
| Quả cầu nước | Lõi | thường | 0,00 đến 1,10 | Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu. |

### Nước té 2: Nước té khi trúng, rõ chi tiết hơn (bản 2)

Dài 1,20 s, va chạm lúc 0,10 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#86d4f4`.

- **Hình:** Cùng các hình dựng lại của "Nước té" nhưng từng mảng nước được tách rõ: viền xanh đậm quanh mỗi mảng, dải sáng ở mép trên trái của mỗi tông, chơi chậm hơn; giọt bắn thành hạt lệ có viền.
- **Màu:** Viền xanh đậm, xanh dương, xanh nhạt, trắng; dải sáng xanh nhạt trên mảng xanh và trắng xanh trên mảng nhạt; quầng nhẹ hơn bản 1.
- **Nhịp:** Nước té 12 hình dựng lại, chơi 22 hình mỗi giây (0,55 s, chậm hơn ảnh gốc 30 ms một hình để đọc rõ chi tiết), giọt bắn còn thêm khoảng 0,4 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,20 | Mảng xanh đậm trong mờ quanh chỗ trúng, mép nhòe thật, tan dần. |
| Nước té | Va chạm | thường | 0,00 đến 1,20 | Các mảng nước dựng lại từ ảnh gốc, chơi chậm hơn (22 hình mỗi giây) cho dễ đọc; mỗi mảng có viền xanh đậm, dải sáng ở mép trên trái của từng tông, nên từng tia, từng mảnh hình liềm tách rõ trên mọi nền. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,20 | Quầng xanh nhòe liền quanh phần sáng trong 5 hình đầu, nhẹ hơn bản 1 để không che hình nước. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,20 | Giọt nước hình hạt lệ (đầu tròn, đuôi kéo ngược hướng bay, dài hơn khi bay nhanh), viền xanh đậm và chấm sáng, cùng vài bọt vòng. |

### Đòn bắn nước 2: Quả cầu nước bắn tới và té nước (bản 2)

Dài 1,50 s, va chạm lúc 0,50 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#5cc0f6`.

- **Hình:** Vòng bắn, quả cầu nước bay tới (đuôi chất lỏng dồn vào chỗ trúng), rồi nước té bản 2 kèm giọt hạt lệ.
- **Màu:** Như hai thẻ "Quả cầu nước" và "Nước té 2".
- **Nhịp:** Vòng bắn 0,3 s, cầu bay 0,42 s, trúng ở 0,50 s. Nước té 12 hình dựng lại, chơi 22 hình mỗi giây (0,55 s, chậm hơn ảnh gốc 30 ms một hình để đọc rõ chi tiết), giọt bắn còn thêm khoảng 0,4 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,50 | Mảng xanh đậm trong mờ quanh chỗ trúng, mép nhòe thật, tan dần. |
| Vòng bắn | Báo trước | cộng màu | 0,00 đến 1,50 | Vòng nước mỏng dựng ngang đường bay ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh. |
| Quầng cầu nước | Quầng sáng | cộng màu | 0,00 đến 1,50 | Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi. |
| Quả cầu nước | Lõi | thường | 0,00 đến 1,50 | Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu. |
| Nước té | Va chạm | thường | 0,00 đến 1,50 | Các mảng nước dựng lại từ ảnh gốc, chơi chậm hơn (22 hình mỗi giây) cho dễ đọc; mỗi mảng có viền xanh đậm, dải sáng ở mép trên trái của từng tông, nên từng tia, từng mảnh hình liềm tách rõ trên mọi nền. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,50 | Quầng xanh nhòe liền quanh phần sáng trong 5 hình đầu, nhẹ hơn bản 1 để không che hình nước. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,50 | Giọt nước hình hạt lệ (đầu tròn, đuôi kéo ngược hướng bay, dài hơn khi bay nhanh), viền xanh đậm và chấm sáng, cùng vài bọt vòng. |

### Loạt cầu nước: Loạt cầu nước nhỏ (bản 2)

Dài 1,80 s, va chạm lúc 0,43 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#5cc0f6`.

- **Hình:** Bốn quả cầu nước cỡ một nửa bay theo vòng cung khác nhau, đuôi chất lỏng uốn theo từng đường bay; mỗi quả té nước bản 2 thu nhỏ.
- **Màu:** Như "Đòn bắn nước 2".
- **Nhịp:** Bốn quả bắn cách nhau 0,12 s, mỗi quả bay 0,38 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,80 | Mảng xanh đậm trong mờ quanh chỗ trúng, mép nhòe thật, tan dần. |
| Vòng bắn | Báo trước | cộng màu | 0,00 đến 1,80 | Vòng nước mỏng dựng ngang đường bay ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh. |
| Quầng cầu nước | Quầng sáng | cộng màu | 0,00 đến 1,80 | Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi. |
| Quả cầu nước | Lõi | thường | 0,00 đến 1,80 | Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu. |
| Nước té | Va chạm | thường | 0,00 đến 1,80 | Các mảng nước dựng lại từ ảnh gốc, chơi chậm hơn (22 hình mỗi giây) cho dễ đọc; mỗi mảng có viền xanh đậm, dải sáng ở mép trên trái của từng tông, nên từng tia, từng mảnh hình liềm tách rõ trên mọi nền. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,80 | Quầng xanh nhòe liền quanh phần sáng trong 5 hình đầu, nhẹ hơn bản 1 để không che hình nước. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,80 | Giọt nước hình hạt lệ (đầu tròn, đuôi kéo ngược hướng bay, dài hơn khi bay nhanh), viền xanh đậm và chấm sáng, cùng vài bọt vòng. |

### Cầu nước lớn: Quả cầu nước lớn bay nhanh, khí bao quanh

Dài 0,85 s, va chạm lúc 0,67 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#a8ecff`.

- **Hình:** Quả cầu nước to hơn khoảng 50 % (cỡ 1,85 so với 1,25) bay nhanh hơn (0,62 s qua màn), cùng dáng chất lỏng và đuôi nước. Phía trước là các tấm khí trắng mờ hình vòng cung ôm lấy quả cầu rồi trượt về sau dọc hai bên, như khí bị đẩy ra trước một viên thiên thạch.
- **Màu:** Nước như "Quả cầu nước"; khí chỉ một màu trắng, độ mờ thấp (làn khí 0,4, đốm khí nén 0,22), nên không lấn màu nước.
- **Nhịp:** Mỗi làn khí đi từ trước ra sau trong 0,38 s, năm làn lệch pha nhau.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Quầng cầu nước | Quầng sáng | cộng màu | 0,00 đến 0,85 | Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi. |
| Quả cầu nước | Lõi | thường | 0,00 đến 0,85 | Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu. |
| Luồng khí | Chuyển động | thường | 0,00 đến 0,85 | Năm làn khí trắng mờ, mỗi làn là một đoạn vòng cung (parabol) ôm từ mặt trước vòng qua một bên, xen kẽ trên và dưới: sinh ra sát mặt trước, trượt dần về sau và mở rộng, dày ở giữa, nhọn hai đầu, nhạt dần về phía sau (độ mờ tối đa 0,4); thêm một đốm khí nén trắng rất nhạt ngay trước đầu cầu. Tắt khi trúng. |

### Đòn cầu nước lớn: Quả cầu nước lớn bắn tới và té nước

Dài 1,50 s, va chạm lúc 0,42 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#a8ecff`.

- **Hình:** Vòng bắn, quả cầu nước lớn có khí trắng ôm phía trước lao tới, rồi nước té bung ra nhiều hơn: ba lớp mảng nước xoay khác nhau và 52 giọt, tô mềm trong suốt như quả cầu.
- **Màu:** Như "Cầu nước lớn"; nước té cùng dải màu trong suốt của quả cầu (#b4efff, #4ab2f2, #2470d2), lõi sáng #c4f2ff nhòe, vệt trắng nhòe.
- **Nhịp:** Cầu bay 0,34 s, trúng ở 0,42 s. Nước té 12 hình dựng lại, chơi 22 hình mỗi giây (0,55 s, chậm hơn ảnh gốc 30 ms một hình để đọc rõ chi tiết), giọt bắn còn thêm khoảng 0,4 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi nước tối (sau mục tiêu) | Thân | thường | 0,00 đến 1,50 | Mảng xanh đậm trong mờ quanh chỗ trúng, mép nhòe thật, tan dần. |
| Vòng bắn | Báo trước | cộng màu | 0,00 đến 1,50 | Vòng nước mỏng dựng ngang đường bay ở chỗ bắn, mở ra và tắt trong 0,3 s, kèm chớp sáng xanh. |
| Quầng cầu nước | Quầng sáng | cộng màu | 0,00 đến 1,50 | Chính dáng khối nước làm nhòe hai lớp (xanh sáng gần, xanh dương xa), nên quầng ôm theo cả đuôi. |
| Quả cầu nước | Lõi | thường | 0,00 đến 1,50 | Một khối chất lỏng: quả cầu ở đầu hơi dẹt theo hướng bay và rung nhẹ, phần nước phía sau bị quán tính kéo lại thành chuỗi khối tròn nối liền, nhỏ dần và lắc qua lại, uốn theo đường bay; cuối đuôi thắt lại rồi rớt ra giọt rơi xuống. Tô mềm như lửa: một dải chuyển màu ngang hướng bay (trên xanh sáng, dưới xanh dương), đuôi sẫm dần về cuối, lõi sáng nhòe bên trong theo dáng nước, vệt bóng trắng mờ mép trên đầu cầu. |
| Luồng khí | Chuyển động | thường | 0,00 đến 1,50 | Năm làn khí trắng mờ, mỗi làn là một đoạn vòng cung (parabol) ôm từ mặt trước vòng qua một bên, xen kẽ trên và dưới: sinh ra sát mặt trước, trượt dần về sau và mở rộng, dày ở giữa, nhọn hai đầu, nhạt dần về phía sau (độ mờ tối đa 0,4); thêm một đốm khí nén trắng rất nhạt ngay trước đầu cầu. Tắt khi trúng. |
| Nước té | Va chạm | thường | 0,00 đến 1,50 | Nước té nhiều hơn chứ không to hơn: mảng nước dựng lại ở cỡ thường (1,45) cộng hai bản nhỏ hơn (72 % và 66 %) xoay lên 31 độ và xuống 17 độ, trễ 0,035 và 0,06 s, nên có nhiều tia, nhiều mảnh bung ra. Tô mềm như quả cầu: dải chuyển màu dọc trong suốt (trên xanh sáng, dưới xanh dương), mép đậm hơn giữa, phần sáng là lõi nhòe, phần trắng là vệt sáng nhòe; không có viền cứng. |
| Quầng té | Quầng sáng | cộng màu | 0,00 đến 1,50 | Quầng xanh nhòe liền quanh phần sáng trong 5 hình đầu, nhẹ hơn bản 1 để không che hình nước. |
| Giọt bắn | Hạt | thường | 0,00 đến 1,50 | Cả bốn bộ giọt (52 giọt hạt lệ, một nửa số bọt vòng), mỗi bộ cỡ lớn hơn một chút và bung trễ hơn 0,015 s; giọt tô mềm trong suốt: thân xanh dương, phần trong xanh sáng lệch lên, chấm trắng, không viền đậm. |

### Mưa nước xối: Mưa nước xối xuống vùng tròn

Dài 2,60 s, va chạm lúc 0,65 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#7fd8ff`.

- **Hình:** Chiêu xối nước: nhiều hạt nước dồn dập rơi thẳng xuống một vùng tròn quanh mục tiêu (bầu dục 240 x 68 px trên mặt đất). Mỗi hạt là một vệt nước dài mảnh; chạm đất thì vỡ thành vương miện nước nhỏ với vài giọt văng ra.
- **Màu:** Cùng dải màu trong suốt của quả cầu lớn: vệt mưa từ trong suốt ở đuôi sang xanh #4ab2f2 và đầu xanh sáng #c4f2ff, lõi trắng; té nước #b4efff, #4ab2f2, #2470d2; đất ướt là vệt xanh đậm trong suốt.
- **Nhịp:** Vòng báo 0,3 s, mưa 1,5 s, cường độ 140 hạt/s ở đỉnh (dâng 0,25 s, thưa 0,3 s cuối), mỗi hạt rơi khoảng 0,25 s, té nước 0,34 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vùng mưa (sau mục tiêu) | Báo trước | thường | 0,10 đến 2,60 | Trước khi mưa: một vòng (hoặc dải) xanh nhạt hiện trên mặt đất đánh dấu vùng sẽ bị xối, rồi mờ đi khi mưa đến. Trong lúc mưa, mặt đất trong vùng ướt dần: một vệt xanh đậm trong suốt (dải chuyển màu tròn, tối ở giữa), rút đi sau khi mưa tạnh. |
| Té nước (sau) (sau mục tiêu) | Va chạm | thường | 0,40 đến 2,40 | Nửa sau của mỗi vương miện nước và vòng gợn trên mặt đất (vẽ sau hình nhân để có chiều sâu). |
| Hơi nước | Quầng sáng | thường | 0,40 đến 2,60 | Một lớp hơi nước trắng xanh rất mờ sát mặt đất, dày theo lượng hạt đang chạm đất (mưa càng nặng càng mù), tan sau khi tạnh. |
| Hạt mưa | Thân | thường | 0,40 đến 1,90 | Thân chính: mỗi hạt là một vệt nước dài mảnh rơi rất nhanh (khoảng 1700 px/s, nghiêng nhẹ), đuôi trong suốt ở trên, đầu xanh sáng tròn ở dưới, lõi trắng mảnh gần đầu. Số hạt mỗi giây là cường độ (140 hạt/s ở đỉnh), dâng lên trong 0,25 s đầu và thưa dần 0,3 s cuối. |
| Té nước | Va chạm | thường | 0,40 đến 2,40 | Mỗi hạt chạm đất vỡ thành một vương miện nước nhỏ: 4 đến 6 lưỡi nước mọc lên quanh một vòng đang nở, ngả ra ngoài, đỉnh có hạt trắng, rồi lún xuống (0,34 s); tô mềm như té nước của quả cầu lớn (dải chuyển màu dọc trong suốt, mép đậm nhẹ). Thêm 2 đến 3 giọt văng lên rồi rơi lại theo trọng lực, và một chớp trắng nhỏ lúc chạm. |

### Mưa nước nhẹ: Mưa nước nhẹ (cường độ thấp)

Dài 2,60 s, va chạm lúc 0,65 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#7fd8ff`.

- **Hình:** Cùng chiêu nhưng cường độ thấp (40 hạt/s thay vì 140), hạt nhỏ hơn một chút: để so cách chỉnh cường độ. Mỗi hạt là một vệt nước dài mảnh; chạm đất thì vỡ thành vương miện nước nhỏ với vài giọt văng ra.
- **Màu:** Cùng dải màu trong suốt của quả cầu lớn: vệt mưa từ trong suốt ở đuôi sang xanh #4ab2f2 và đầu xanh sáng #c4f2ff, lõi trắng; té nước #b4efff, #4ab2f2, #2470d2; đất ướt là vệt xanh đậm trong suốt.
- **Nhịp:** Vòng báo 0,3 s, mưa 1,5 s, cường độ 40 hạt/s ở đỉnh (dâng 0,25 s, thưa 0,3 s cuối), mỗi hạt rơi khoảng 0,25 s, té nước 0,34 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vùng mưa (sau mục tiêu) | Báo trước | thường | 0,10 đến 2,60 | Trước khi mưa: một vòng (hoặc dải) xanh nhạt hiện trên mặt đất đánh dấu vùng sẽ bị xối, rồi mờ đi khi mưa đến. Trong lúc mưa, mặt đất trong vùng ướt dần: một vệt xanh đậm trong suốt (dải chuyển màu tròn, tối ở giữa), rút đi sau khi mưa tạnh. |
| Té nước (sau) (sau mục tiêu) | Va chạm | thường | 0,40 đến 2,40 | Nửa sau của mỗi vương miện nước và vòng gợn trên mặt đất (vẽ sau hình nhân để có chiều sâu). |
| Hơi nước | Quầng sáng | thường | 0,40 đến 2,60 | Một lớp hơi nước trắng xanh rất mờ sát mặt đất, dày theo lượng hạt đang chạm đất (mưa càng nặng càng mù), tan sau khi tạnh. |
| Hạt mưa | Thân | thường | 0,40 đến 1,90 | Thân chính: mỗi hạt là một vệt nước dài mảnh rơi rất nhanh (khoảng 1700 px/s, nghiêng nhẹ), đuôi trong suốt ở trên, đầu xanh sáng tròn ở dưới, lõi trắng mảnh gần đầu. Số hạt mỗi giây là cường độ (40 hạt/s ở đỉnh), dâng lên trong 0,25 s đầu và thưa dần 0,3 s cuối. |
| Té nước | Va chạm | thường | 0,40 đến 2,40 | Mỗi hạt chạm đất vỡ thành một vương miện nước nhỏ: 4 đến 6 lưỡi nước mọc lên quanh một vòng đang nở, ngả ra ngoài, đỉnh có hạt trắng, rồi lún xuống (0,34 s); tô mềm như té nước của quả cầu lớn (dải chuyển màu dọc trong suốt, mép đậm nhẹ). Thêm 2 đến 3 giọt văng lên rồi rơi lại theo trọng lực, và một chớp trắng nhỏ lúc chạm. |

### Mưa nước theo dải: Mưa nước xối theo dải

Dài 2,60 s, va chạm lúc 0,65 s. Dải màu (tối đến sáng): `#0e2456` `#1c3d8a` `#2448a0` `#2f78dc` `#45c4f6` `#86d4f4` `#effcff`, màu nhấn `#7fd8ff`.

- **Hình:** Một dải mưa xối chạy từ phía người tung chiêu (trái) sang phải qua mục tiêu: hạt rơi trong một dải rộng 110 px, dải trượt dần theo thời gian, đất ướt kéo dài theo vết dải. Mỗi hạt là một vệt nước dài mảnh; chạm đất thì vỡ thành vương miện nước nhỏ với vài giọt văng ra.
- **Màu:** Cùng dải màu trong suốt của quả cầu lớn: vệt mưa từ trong suốt ở đuôi sang xanh #4ab2f2 và đầu xanh sáng #c4f2ff, lõi trắng; té nước #b4efff, #4ab2f2, #2470d2; đất ướt là vệt xanh đậm trong suốt.
- **Nhịp:** Vòng báo 0,3 s, mưa 1,5 s, cường độ 120 hạt/s ở đỉnh (dâng 0,25 s, thưa 0,3 s cuối), mỗi hạt rơi khoảng 0,25 s, té nước 0,34 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vùng mưa (sau mục tiêu) | Báo trước | thường | 0,10 đến 2,60 | Trước khi mưa: một vòng (hoặc dải) xanh nhạt hiện trên mặt đất đánh dấu vùng sẽ bị xối, rồi mờ đi khi mưa đến. Trong lúc mưa, mặt đất trong vùng ướt dần: một vệt xanh đậm trong suốt (dải chuyển màu tròn, tối ở giữa), rút đi sau khi mưa tạnh. |
| Té nước (sau) (sau mục tiêu) | Va chạm | thường | 0,40 đến 2,40 | Nửa sau của mỗi vương miện nước và vòng gợn trên mặt đất (vẽ sau hình nhân để có chiều sâu). |
| Hơi nước | Quầng sáng | thường | 0,40 đến 2,60 | Một lớp hơi nước trắng xanh rất mờ sát mặt đất, dày theo lượng hạt đang chạm đất (mưa càng nặng càng mù), tan sau khi tạnh. |
| Hạt mưa | Thân | thường | 0,40 đến 1,90 | Thân chính: mỗi hạt là một vệt nước dài mảnh rơi rất nhanh (khoảng 1700 px/s, nghiêng nhẹ), đuôi trong suốt ở trên, đầu xanh sáng tròn ở dưới, lõi trắng mảnh gần đầu. Số hạt mỗi giây là cường độ (120 hạt/s ở đỉnh), dâng lên trong 0,25 s đầu và thưa dần 0,3 s cuối. |
| Té nước | Va chạm | thường | 0,40 đến 2,40 | Mỗi hạt chạm đất vỡ thành một vương miện nước nhỏ: 4 đến 6 lưỡi nước mọc lên quanh một vòng đang nở, ngả ra ngoài, đỉnh có hạt trắng, rồi lún xuống (0,34 s); tô mềm như té nước của quả cầu lớn (dải chuyển màu dọc trong suốt, mép đậm nhẹ). Thêm 2 đến 3 giọt văng lên rồi rơi lại theo trọng lực, và một chớp trắng nhỏ lúc chạm. |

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

### Sét 2: Sét đánh xuống (vẽ như sét của lửa)

Dài 1,50 s, va chạm lúc 0,40 s. Dải màu (tối đến sáng): `#0b1640` `#1d47d6` `#2f7dff` `#5fc4ff` `#a8e6ff` `#e4f8ff` `#ffffff`, màu nhấn `#7fd8ff`.

- **Hình:** Vẽ như "Sét tái tạo" (sét tách từ ảnh lửa) nhưng đổi hình: tia từ trời xuống chân mục tiêu, khúc cong lượn xen khúc gãy nhọn, to nhất ở trên trời rồi nhỏ dần xuống thành mũi nhọn ở chân; có đoạn dày dẹt, chỗ xoắn thì thắt lại; mép rách mềm có khía và gai. Nhánh rẽ (có nhánh chẻ đôi), móc cong nhỏ, một sợi mảnh tách ra rồi nhập lại, nhánh con gần đất và vài mảnh sét rời bên cạnh tia. Chỗ chạm đất không có chớp toé, chỉ có mảnh sét nhỏ văng ra và đất nứt. Lúc tắt, tia rút liền một mạch: phần dưới mất trước rồi đến phần trên, đầu cụt luôn nhọn. Đất nứt thành rãnh hình nêm như Đất 2 và Đất 3.
- **Màu:** Như sét của lửa, đổi cam thành xanh: phần lớn là lõi trắng xanh #f2fcff, viền mảnh xanh #5fc4ff, quầng là chính hình làm nhòe hai tầng (xanh nhạt #7fd8ff gần, xanh dương #2a6cff xa), cộng sáng. Rãnh nứt màu sét: lòng xanh đen, thành xanh thép, lòng sáng trắng xanh lúc đánh. Không làm tối nền.
- **Nhịp:** Báo trước 0,4 s: mảnh sét nhỏ nháy quanh chân, dày dần, tia dẫn đường mảnh trong 0,08 s cuối. Đánh: tia hiện từ trên xuống trong 0,03 s, sáng 0,1 s (nháy theo 25 hình mỗi giây), rồi rút từ dưới lên trong 0,2 s (chậm, nhanh, chậm), vừa rút vừa thon lại. Đánh lại một lần yếu hơn ở 0,74 s, sau khi tia đầu đã tắt. Mảnh sét văng ra từ chân; điện dư nháy dọc rãnh nứt rồi tắt.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Nứt đất (sau mục tiêu) | Vết đất | thường | 0,40 đến 1,50 | Rãnh nứt hình nêm như Đất 2 và Đất 3 (gãy góc thẳng, to ở tâm, nhọn ở đầu, có nhánh), mở trong 0,07 s lúc sét đánh. Màu sét: lòng xanh đen, thành xa xanh thép, môi sáng xanh nhạt; gần tâm lòng rãnh sáng trắng xanh, sáng lại khi đánh lại rồi tắt; rãnh mờ dần ở cuối. |
| Quầng sét | Quầng sáng | cộng màu | 0,00 đến 1,30 | Như quầng của sét lửa: mọi hình sét (tia, mảnh báo trước, điện dư) làm nhòe hai tầng, xanh nhạt gần, xanh dương xa, sáng mạnh; viền nhạt dần liền, không có vòng nét. |
| Tia sét | Lõi | thường | 0,40 đến 1,00 | Tia từ trời xuống chân mục tiêu: khúc cong lượn xen khúc gãy nhọn, to nhất ở trên trời rồi nhỏ dần thành mũi nhọn ở chân, đoạn dày dẹt xen đoạn mảnh, chỗ xoắn thắt lại, mép rách mềm có khía và gai; 3 đến 5 nhánh rẽ thõng xuống (có nhánh chẻ đôi), 2 đến 3 móc cong nhỏ, đôi khi một sợi mảnh tách ra rồi nhập lại, nhánh con gần đất và vài mảnh sét rời; viền xanh mảnh, lõi trắng xanh chiếm gần hết. Hiện từ trên xuống trong 0,03 s, sáng 0,1 s, rồi rút liền một mạch từ dưới lên trong 0,2 s: phần dưới mất trước, đầu cụt luôn nhọn; mỗi nhánh hiện khi tia đi qua chỗ nó mọc và rút từ ngọn khi tia rút qua. Đánh lại một lần, hình mới, yếu hơn. |
| Mảnh sét nhỏ | Báo trước | thường | 0,00 đến 1,30 | Trước khi đánh: mảnh sét nhỏ nháy quanh chân, dày dần, và tia dẫn đường mảnh trong 0,08 s cuối. Sau khi đánh: điện dư nháy dọc các rãnh nứt, thưa dần. |
| Mảnh văng | Tia lửa | thường | 0,40 đến 1,10 | Mảnh sét nhỏ văng ra từ chân, phanh gấp, nhỏ dần rồi tắt; cùng kiểu viền xanh lõi trắng. |

### Đất 2: Núi đá trồi (bản 2)

Dài 2,40 s, va chạm lúc 0,60 s. Dải màu (tối đến sáng): `#1a120b` `#3b2a1b` `#5e4430` `#86643f` `#b18c5c` `#dcc191` `#f4e6c2`, màu nhấn `#c9a066`.

- **Hình:** Chín khối đá theo bộ đá vector mẫu, bốn dáng: trụ (cao, đỉnh bằng), đá nhọn, khối dẹt rộng có bậc và đá tròn, góc bo tròn, xếp thành một cụm như ngọn núi nhỏ: trụ cao nhất ở giữa và ở sau, đá nhọn hai bên, khối và đá tròn thấp ở trước. Mỗi khối là một hình cố định từ đầu tới cuối, chỉ trồi thẳng lên, chậm dần, không vượt, không đổi dáng; cuối cùng lún xuống, cũng giữ nguyên hình. Đất nứt thành các rãnh hình nêm gãy góc, to ở giữa và nhọn ở đầu, có nhánh.
- **Màu:** Không có viền đen. Mỗi khối ba mặt, mỗi mặt một dải chuyển màu cứng có một bậc gắt: mặt đỉnh sáng nhất (#f1d3a0 xuống #e2b984), mặt trước nâu vàng (#d29e66, #bd8752, #a06d42), mặt bên tối (#8a5a37 xuống #55331d). Vân sáng mảnh và mẻ sáng ở mép mặt đỉnh, rãnh tối trên mặt bên; chân khối tối dần vào đất. Vết nứt: thành xa sáng nâu, thành gần tối, môi sáng mảnh ở mép gần, trong lòng rãnh gần tâm phát sáng cam (#ffe08a, #ff9a2e).
- **Nhịp:** Báo trước 0,6 s: đất rung, sỏi nảy, vết nứt lan ra từ tâm, lòng rãnh sáng cam dần. Khối giữa trồi trước, các khối ngoài trễ dần, mỗi khối trồi trong 0,4 đến 0,6 s, chậm dần đều; ánh cam tắt trong 0,6 s sau khi trồi; giữ, rồi lún xuống.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Nứt đất (sau mục tiêu) | Báo trước | thường | 0,05 đến 2,40 | Rãnh nứt hình nêm: to ở tâm, nhọn ở đầu, gãy góc thẳng, có nhánh; lan ra từ tâm nhanh dần. Lòng rãnh tối, thành xa sáng nâu (như mặt hắt sáng), môi sáng mảnh ở mép gần; gần tâm lòng rãnh phát sáng cam vàng rồi nhạt dần ra ngoài, tắt trong 0,6 s sau khi đá trồi. |
| Bụi tung (sau mục tiêu) | Phụ | thường | 0,60 đến 2,00 | Bụi là trường mật độ: các cụm bụi lan ngang sát đất, phanh nhanh (lực cản), dẹt theo chiều ngang, bị nhiễu ăn mòn mép; chỗ đặc sáng hơn. |
| Sỏi nảy | Báo trước | thường | 0,10 đến 0,60 | Sỏi cỡ lệch nảy lên xuống, mỗi viên một nhịp theo nhiễu, mạnh dần: rung lắc hiện ra bằng vật thể. |
| Khối đá | Thân | thường | 0,60 đến 2,20 | Thân chính: chín khối đá hình cố định, bốn dáng (trụ, nhọn, khối dẹt, tròn), góc bo tròn, không viền đen; trồi thẳng lên khỏi mặt đất (cắt ở mặt đất), chậm dần trong 0,4 đến 0,6 s, không vượt, không đổi dáng; rung nhẹ lúc mới trồi. Mỗi khối: mặt đỉnh sáng, mặt trước nâu vàng, mặt bên tối, mỗi mặt chuyển màu cứng có một bậc; vân sáng và mẻ sáng ở mép đỉnh, rãnh tối trên mặt bên, chân tối dần; chân khối đội đất lên thành gò hai tông. |
| Sóng đất | Méo | méo | 0,60 đến 1,15 | Mặt đất gợn lên theo vòng lan ra, độ cao sóng thay đổi theo nhiễu dọc mặt đất. |
| Đá văng | Hạt | thường | 0,60 đến 2,40 | Đá văng cỡ lệch (nhiều mảnh nhỏ, ít mảnh to), cùng kiểu với khối đá: góc bo, ba tông (nền nâu, mặt sáng, mặt tối), không viền đen; xoay, rơi nặng, nảy một lần rồi nằm lại; thêm sạn nhỏ. |

### Đất 3: Dư chấn đá trồi theo đường

Dài 2,30 s, va chạm lúc 0,32 s. Dải màu (tối đến sáng): `#1a120b` `#3b2a1b` `#5e4430` `#86643f` `#b18c5c` `#dcc191` `#f4e6c2`, màu nhấn `#c9a066`.

- **Hình:** Nhân vật đập xuống đất ở bên trái; một đường nứt chạy sang phải và mười một cụm đá lần lượt trồi lên dọc đường, nhỏ ở đầu và to dần về cuối (cụm cuối cao khoảng 175 px, ngay sau mục tiêu; khoảng cách giữa các cụm cũng dãn dần theo cỡ). Đá nghiêng về phía trước theo hướng dư chấn đi, chọn dáng hợp với chuyển động: đá tròn nhỏ ở đầu, rồi đá nhọn và đá mảnh dài; vài cụm có thêm một viên nhỏ cạnh bên. Mỗi viên giữ nguyên hình, trượt ra khỏi đất theo trục của nó.
- **Màu:** Như Đất 2: không viền đen, ba mặt tô chuyển màu cứng có bậc (đỉnh #eec894, trước #c58a52 đến #8f5a33, bên #74472a đến #452814), vân sáng, rãnh tối. Vết nứt dưới chân mỗi viên: rãnh hình nêm tối, thành xa nâu, lòng rãnh sáng cam vàng lúc trồi rồi tắt. Bụi màu cát.
- **Nhịp:** Đập xuống ở 0,32 s; viên đầu trồi ngay sau, các viên sau cách nhau 0,055 s (đường dư chấn đi hết trong khoảng 0,6 s); viên nhỏ trồi trong 0,12 s, viên to trong 0,24 s, chậm dần, không vượt. Ánh cam ở chân tắt trong 0,5 s. Giữ, rồi lún xuống theo cùng thứ tự từ 1,55 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Cú đập (sau mục tiêu) | Chớp | thường | 0,30 đến 0,77 | Chỗ nhân vật đập xuống (bên trái): một vòng sóng đất nâu nở ra sát mặt đất và một vòng bụi thấp, mở màn cho đường dư chấn. |
| Nứt đất (sau mục tiêu) | Vết đất | thường | 0,32 đến 2,30 | Một rãnh nứt chính chạy theo đường dư chấn (đi trước các viên đá một chút), cộng một chùm rãnh nứt nhỏ hình nêm dưới chân mỗi viên, to dần về cuối; lòng rãnh sáng cam vàng lúc đá trồi rồi tắt còn rãnh tối có thành nâu, như vết nứt của Đất 2. |
| Ánh nứt (sau mục tiêu) | Quầng sáng | cộng màu | 0,32 đến 1,72 | Một quầng cam nhỏ trên đất ở chân mỗi viên lúc nó trồi (0,4 s), to dần về cuối. |
| Khối đá | Thân | thường | 0,32 đến 2,30 | Thân chính: các viên đá của Đất 2 (tròn, nhọn, mảnh dài; không viền đen, ba mặt tô cứng) nghiêng 18 đến 29 độ về phía trước, lần lượt trượt ra khỏi đất theo trục của chúng (cắt ở mặt đất), nhỏ ở đầu, to dần về cuối, giữ nguyên hình; chân đội đất nhẹ. Lún xuống theo cùng thứ tự. |
| Bụi tung | Phụ | thường | 0,32 đến 2,30 | Mỗi viên trồi tung một cụm bụi cát thấp, dẹt, lan ngang và tan trong 0,8 đến 1,3 s; cụm sau to hơn cụm trước. |
| Đá văng | Hạt | thường | 0,32 đến 2,30 | Vài viên đá nhỏ cùng kiểu (không viền) văng lên từ chân mỗi viên, nhiều và to hơn về cuối, rơi nặng, nảy một lần rồi nằm lại. |

### Băng 2: Núi băng trồi (như Đất 2)

Dài 2,40 s, va chạm lúc 0,60 s. Dải màu (tối đến sáng): `#0f2238` `#24508f` `#3d86c8` `#7cc8f0` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Giống hệt Đất 2: chín khối, bốn dáng đá tù chọn từ bộ đá mẫu (trụ đỉnh bằng, đá nhọn tù, khối dẹt có bậc, đá tròn), góc bo, xếp thành ngọn núi nhỏ; mỗi khối giữ nguyên hình, trồi thẳng lên chậm dần, cuối cùng lún xuống. Đất nứt thành rãnh hình nêm có nhánh.
- **Màu:** Không có viền đen. Khối băng dùng đúng ba mặt tô cứng có bậc của đá Đất, đổi sang màu băng và vẽ trong suốt 80 % (thấy mờ nền và mục tiêu phía sau): mặt đỉnh trắng xanh (#f6fdff xuống #d8f3ff), mặt trước xanh băng (#aee4fb, #82caf1, #56a3db), mặt bên xanh đậm (#4a8fcb xuống #27548f); quầng xanh nhạt quanh khối, một dải sáng chéo trong thân như ánh khúc xạ, vân và mẻ sáng trắng, rãnh xanh đậm; chân khối xanh đậm dần vào đất. Vết nứt: lòng xanh đen, thành xa xanh xám, môi trắng xanh, lòng rãnh sáng trắng rồi xanh lơ thay cho cam. Đất đội ở chân là tuyết sương hai tông, bụi thành sương băng.
- **Nhịp:** Báo trước 0,6 s: đất rung, sỏi nảy, vết nứt lan ra từ tâm, lòng rãnh sáng cam dần. Khối giữa trồi trước, các khối ngoài trễ dần, mỗi khối trồi trong 0,4 đến 0,6 s, chậm dần đều; ánh cam tắt trong 0,6 s sau khi trồi; giữ, rồi lún xuống.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Nứt đất (sau mục tiêu) | Báo trước | thường | 0,05 đến 2,40 | Rãnh nứt hình nêm như Đất 2 (to ở tâm, nhọn ở đầu, gãy góc, có nhánh); lòng rãnh xanh đen, thành xa xanh xám, môi trắng xanh; gần tâm lòng rãnh sáng trắng rồi xanh lơ, tắt trong 0,6 s sau khi băng trồi. |
| Bụi tung (sau mục tiêu) | Phụ | thường | 0,60 đến 2,00 | Sương băng: trường nhiễu xanh trắng lan sát đất rồi tan. |
| Sỏi nảy | Báo trước | thường | 0,10 đến 0,60 | Mảnh băng nhỏ nảy lệch nhịp trước cú đập, cùng kiểu khối băng (ba tông, không viền). |
| Khối đá | Thân | thường | 0,60 đến 2,20 | Thân chính: chín khối băng của Đất 2 (trụ, nhọn tù, khối dẹt, tròn; góc bo), trong suốt 80 %, ba mặt tô cứng màu băng, quầng xanh nhạt, dải sáng chéo trong thân; trồi thẳng lên khỏi đất, chậm dần, không đổi dáng; chân đội tuyết sương lên. |
| Sóng đất | Méo | méo | 0,60 đến 1,15 | Mặt đất gợn lên theo vòng lan ra, độ cao sóng thay đổi theo nhiễu dọc mặt đất. |
| Đá văng | Hạt | thường | 0,60 đến 2,40 | Mảnh băng văng cỡ lệch, ba tông băng (nền xanh băng, mặt sáng trắng, mặt tối xanh đậm), không viền; xoay, rơi nặng, nảy một lần rồi nằm lại; thêm hạt băng nhỏ. |

### Băng 3: Dư chấn băng trồi theo đường (như Đất 3)

Dài 2,30 s, va chạm lúc 0,32 s. Dải màu (tối đến sáng): `#0f2238` `#24508f` `#3d86c8` `#7cc8f0` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Giống hệt Đất 3: nhân vật đập xuống bên trái, đường nứt chạy sang phải, mười một cụm băng trồi lần lượt dọc đường, nhỏ ở đầu và to dần, khoảng cách dãn theo cỡ, nghiêng về phía trước và trượt ra theo trục của chúng; dáng đá tù như Đất 3 (tròn, nhọn tù, mảnh dài).
- **Màu:** Không có viền đen. Khối băng dùng đúng ba mặt tô cứng có bậc của đá Đất, đổi sang màu băng và vẽ trong suốt 80 % (thấy mờ nền và mục tiêu phía sau): mặt đỉnh trắng xanh (#f6fdff xuống #d8f3ff), mặt trước xanh băng (#aee4fb, #82caf1, #56a3db), mặt bên xanh đậm (#4a8fcb xuống #27548f); quầng xanh nhạt quanh khối, một dải sáng chéo trong thân như ánh khúc xạ, vân và mẻ sáng trắng, rãnh xanh đậm; chân khối xanh đậm dần vào đất. Vết nứt: lòng xanh đen, thành xa xanh xám, môi trắng xanh, lòng rãnh sáng trắng rồi xanh lơ thay cho cam. Đất đội ở chân là tuyết sương hai tông, bụi thành sương băng.
- **Nhịp:** Đập xuống ở 0,32 s; viên đầu trồi ngay sau, các viên sau cách nhau 0,055 s (đường dư chấn đi hết trong khoảng 0,6 s); viên nhỏ trồi trong 0,12 s, viên to trong 0,24 s, chậm dần, không vượt. Ánh cam ở chân tắt trong 0,5 s. Giữ, rồi lún xuống theo cùng thứ tự từ 1,55 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Cú đập (sau mục tiêu) | Chớp | thường | 0,30 đến 0,77 | Chỗ nhân vật đập xuống (bên trái): một vòng sóng xanh băng nở ra sát mặt đất và một vòng sương thấp. |
| Nứt đất (sau mục tiêu) | Vết đất | thường | 0,32 đến 2,30 | Như Đất 3: rãnh nứt chính chạy theo đường dư chấn và chùm rãnh hình nêm dưới chân mỗi khối, to dần về cuối; lòng rãnh sáng trắng rồi xanh lơ lúc băng trồi rồi tắt còn rãnh xanh đen có thành xanh xám. |
| Ánh nứt (sau mục tiêu) | Quầng sáng | cộng màu | 0,32 đến 1,72 | Một quầng xanh lơ nhỏ trên đất ở chân mỗi khối lúc nó trồi (0,4 s), to dần về cuối. |
| Khối đá | Thân | thường | 0,32 đến 2,30 | Thân chính: các khối băng dáng Đất 3 (tròn, nhọn tù, mảnh dài; góc bo), trong suốt 80 %, ba mặt tô cứng màu băng, nghiêng 18 đến 29 độ về phía trước, lần lượt trượt ra khỏi đất, nhỏ ở đầu, to dần, giữ nguyên hình; lún xuống theo cùng thứ tự. |
| Bụi tung | Phụ | thường | 0,32 đến 2,30 | Mỗi khối trồi tung một cụm sương băng thấp, dẹt, lan ngang và tan trong 0,8 đến 1,3 s. |
| Đá văng | Hạt | thường | 0,32 đến 2,30 | Vài mảnh băng nhỏ cùng kiểu (không viền) văng lên từ chân mỗi khối, nhiều và to hơn về cuối, rơi nặng, nảy một lần rồi nằm lại. |

### Băng 4 (nhọn): Núi băng nhọn trồi

Dài 2,40 s, va chạm lúc 0,60 s. Dải màu (tối đến sáng): `#0f2238` `#24508f` `#3d86c8` `#7cc8f0` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Bố cục và chuyển động như Băng 2 (Đất 2) nhưng mọi khối là băng nhọn, ba dáng chọn từ bộ đá mẫu: lăng trụ cao đỉnh nhọn (thay trụ và khối dẹt, hẹp hơn và cao hơn một chút), đá tam giác (thay đá nhọn tù) và đá sừng nhọn lệch một bên (thay đá tròn); góc ở đỉnh nhọn sắc, không bo.
- **Màu:** Không có viền đen. Khối băng dùng đúng ba mặt tô cứng có bậc của đá Đất, đổi sang màu băng và vẽ trong suốt 80 % (thấy mờ nền và mục tiêu phía sau): mặt đỉnh trắng xanh (#f6fdff xuống #d8f3ff), mặt trước xanh băng (#aee4fb, #82caf1, #56a3db), mặt bên xanh đậm (#4a8fcb xuống #27548f); quầng xanh nhạt quanh khối, một dải sáng chéo trong thân như ánh khúc xạ, vân và mẻ sáng trắng, rãnh xanh đậm; chân khối xanh đậm dần vào đất. Vết nứt: lòng xanh đen, thành xa xanh xám, môi trắng xanh, lòng rãnh sáng trắng rồi xanh lơ thay cho cam. Đất đội ở chân là tuyết sương hai tông, bụi thành sương băng.
- **Nhịp:** Báo trước 0,6 s: đất rung, sỏi nảy, vết nứt lan ra từ tâm, lòng rãnh sáng cam dần. Khối giữa trồi trước, các khối ngoài trễ dần, mỗi khối trồi trong 0,4 đến 0,6 s, chậm dần đều; ánh cam tắt trong 0,6 s sau khi trồi; giữ, rồi lún xuống.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Nứt đất (sau mục tiêu) | Báo trước | thường | 0,05 đến 2,40 | Rãnh nứt hình nêm như Đất 2 (to ở tâm, nhọn ở đầu, gãy góc, có nhánh); lòng rãnh xanh đen, thành xa xanh xám, môi trắng xanh; gần tâm lòng rãnh sáng trắng rồi xanh lơ, tắt trong 0,6 s sau khi băng trồi. |
| Bụi tung (sau mục tiêu) | Phụ | thường | 0,60 đến 2,00 | Sương băng: trường nhiễu xanh trắng lan sát đất rồi tan. |
| Sỏi nảy | Báo trước | thường | 0,10 đến 0,60 | Mảnh băng nhỏ nảy lệch nhịp trước cú đập, cùng kiểu khối băng (ba tông, không viền). |
| Khối đá | Thân | thường | 0,60 đến 2,20 | Thân chính: chín khối băng nhọn (lăng trụ đỉnh nhọn, tam giác, sừng lệch), đỉnh sắc, trong suốt 80 %, ba mặt tô cứng màu băng (mặt sáng là mặt vát bên trái đỉnh), quầng xanh nhạt, dải sáng chéo; trồi thẳng lên chậm dần, không đổi dáng; chân đội tuyết sương. |
| Sóng đất | Méo | méo | 0,60 đến 1,15 | Mặt đất gợn lên theo vòng lan ra, độ cao sóng thay đổi theo nhiễu dọc mặt đất. |
| Đá văng | Hạt | thường | 0,60 đến 2,40 | Mảnh băng văng cỡ lệch, ba tông băng (nền xanh băng, mặt sáng trắng, mặt tối xanh đậm), không viền; xoay, rơi nặng, nảy một lần rồi nằm lại; thêm hạt băng nhỏ. |

### Băng 5 (nhọn): Dư chấn băng nhọn theo đường

Dài 2,30 s, va chạm lúc 0,32 s. Dải màu (tối đến sáng): `#0f2238` `#24508f` `#3d86c8` `#7cc8f0` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Đường dư chấn như Băng 3 (Đất 3) nhưng mọi khối là băng nhọn: hai cụm đầu là sừng nhọn nhỏ, sau đó xen kẽ lăng trụ đỉnh nhọn và đá tam giác; viên phụ bên cạnh là sừng nhọn. Nghiêng về phía trước và trượt ra theo trục, đỉnh sắc như mũi giáo băng.
- **Màu:** Không có viền đen. Khối băng dùng đúng ba mặt tô cứng có bậc của đá Đất, đổi sang màu băng và vẽ trong suốt 80 % (thấy mờ nền và mục tiêu phía sau): mặt đỉnh trắng xanh (#f6fdff xuống #d8f3ff), mặt trước xanh băng (#aee4fb, #82caf1, #56a3db), mặt bên xanh đậm (#4a8fcb xuống #27548f); quầng xanh nhạt quanh khối, một dải sáng chéo trong thân như ánh khúc xạ, vân và mẻ sáng trắng, rãnh xanh đậm; chân khối xanh đậm dần vào đất. Vết nứt: lòng xanh đen, thành xa xanh xám, môi trắng xanh, lòng rãnh sáng trắng rồi xanh lơ thay cho cam. Đất đội ở chân là tuyết sương hai tông, bụi thành sương băng.
- **Nhịp:** Đập xuống ở 0,32 s; viên đầu trồi ngay sau, các viên sau cách nhau 0,055 s (đường dư chấn đi hết trong khoảng 0,6 s); viên nhỏ trồi trong 0,12 s, viên to trong 0,24 s, chậm dần, không vượt. Ánh cam ở chân tắt trong 0,5 s. Giữ, rồi lún xuống theo cùng thứ tự từ 1,55 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Cú đập (sau mục tiêu) | Chớp | thường | 0,30 đến 0,77 | Chỗ nhân vật đập xuống (bên trái): một vòng sóng xanh băng nở ra sát mặt đất và một vòng sương thấp. |
| Nứt đất (sau mục tiêu) | Vết đất | thường | 0,32 đến 2,30 | Như Đất 3: rãnh nứt chính chạy theo đường dư chấn và chùm rãnh hình nêm dưới chân mỗi khối, to dần về cuối; lòng rãnh sáng trắng rồi xanh lơ lúc băng trồi rồi tắt còn rãnh xanh đen có thành xanh xám. |
| Ánh nứt (sau mục tiêu) | Quầng sáng | cộng màu | 0,32 đến 1,72 | Một quầng xanh lơ nhỏ trên đất ở chân mỗi khối lúc nó trồi (0,4 s), to dần về cuối. |
| Khối đá | Thân | thường | 0,32 đến 2,30 | Thân chính: khối băng nhọn (sừng, lăng trụ đỉnh nhọn, tam giác), đỉnh sắc, trong suốt 80 %, ba mặt tô cứng màu băng, nghiêng về phía trước, lần lượt trượt ra khỏi đất, nhỏ ở đầu, to dần; lún xuống theo cùng thứ tự. |
| Bụi tung | Phụ | thường | 0,32 đến 2,30 | Mỗi khối trồi tung một cụm sương băng thấp, dẹt, lan ngang và tan trong 0,8 đến 1,3 s. |
| Đá văng | Hạt | thường | 0,32 đến 2,30 | Vài mảnh băng nhỏ cùng kiểu (không viền) văng lên từ chân mỗi khối, nhiều và to hơn về cuối, rơi nặng, nảy một lần rồi nằm lại. |

### Độc: Bùn độc nổ bọt

Dài 2,40 s, va chạm lúc 0,55 s. Dải màu (tối đến sáng): `#1d3a10` `#2f6a18` `#4fa82a` `#7fd43a` `#b6f25a` `#e6ff9e` `#fbffe6`, màu nhấn `#9be24a`.

- **Hình:** Bùn độc là chất lỏng đặc và dính: vẽ bằng metaball như nước nhưng nặng hơn. Mỗi cục bùn kéo theo một đuôi khối nhỏ hơn bay trễ một chút, nên nó giãn thành sợi dính; chạm đất thì bẹt chậm và ở lại. Vũng và khí độc là trường nhiễu, mép méo tự nhiên, không còn chồng các hình tròn.
- **Màu:** Một họ xanh độc, không còn tím (sửa 18/12): mép bùn là chính màu thân nhạt dần ra nền, không viền tối; thân chuyển mượt từ xanh lá #45a83e qua #8fdf58 tới xanh chanh #c4f57a, chỗ sáng nhất trắng xanh #efffd0, ánh sáng giả từ trên trái. Vũng xanh rêu trong mờ, khí độc từ xanh rêu mờ tới xanh chanh ở chỗ đặc; bọt không viền, có chấm sáng.
- **Nhịp:** Nhịp chậm, đáng ngại: báo trước 0,55 s (gò bùn phồng và rung theo nhiễu, bọt sủi), vỡ không chớp mạnh; cục bùn bay chậm hơn nước, đáp xuống thì loang trong 0,35 s; khí độc bốc lên theo dòng xoáy, ở lại lâu nhất bộ, bọt cứ sủi rồi vỡ lệch nhịp.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng độc (sau mục tiêu) | Vết đất | thường | 0,55 đến 2,40 | Vũng độc là trường nhiễu quanh tâm: mép loang theo nhiễu và trôi chậm (đang lan), lòng xanh rêu trong mờ, mép sáng hơn nhạt dần. Đọc rõ là vùng nguy hiểm trên đất. |
| Bọt sủi | Báo trước | thường | 0,00 đến 0,57 | Bọt nhỏ cỡ khác nhau sủi lên lệch nhịp quanh gò bùn (gò bùn là một phần của lớp Thân): tích áp lực trước khi vỡ. |
| Khối bùn nổ | Thân | thường | 0,00 đến 2,40 | Thân chính (metaball): gò bùn phồng và rung theo nhiễu, vỡ ra thành cục bùn to nhỏ khác nhau, mỗi cục kéo đuôi dính rồi đứt; chạm đất thì bẹt chậm, nằm lại và teo dần. Màu theo mật độ và ánh sáng giả. |
| Khí độc | Khói | thường | 0,58 đến 2,40 | Khí độc là trường mật độ: các cụm khí bốc lên theo dòng nhiễu xoáy, cộng lại rồi bị nhiễu fBm cuộn lên ăn mòn mép, mép tan dần theo tuổi. Màu theo độ đặc: xanh rêu mờ, xanh lá, xanh chanh. |
| Lân quang | Quầng sáng | cộng màu | 0,45 đến 2,40 | Ánh xanh yếu, nhịp đập theo nhiễu (không đều như sin): độc không chói, nó âm ỉ. |
| Chớp vỡ | Chớp | cộng màu | 0,55 đến 0,65 | Chớp xanh nhỏ và ngắn khi gò bùn vỡ. |
| Bọt vỡ | Tan biến | thường | 0,80 đến 2,40 | Bọt méo phình trên vũng (cỡ và tốc độ phình khác nhau), vỡ thành vài giọt nhỏ bắn lên rồi rơi: vũng còn "sống". |
| Bào tử | Tia lửa | cộng màu | 0,55 đến 2,40 | Bào tử cỡ lệch trôi lên theo dòng nhiễu xoáy, nhấp nháy theo nhiễu riêng. |

### Đầu lâu độc: Đầu lâu độc bay tới, kéo lưỡi lửa và khói (theo phác thảo)

Dài 2,40 s, va chạm lúc 0,65 s. Dải màu (tối đến sáng): `#0f3d24` `#1f7034` `#3aae46` `#76da4e` `#b8f46a` `#eeffc8` `#ffffff`, màu nhấn `#b8f46a`.

- **Hình:** Theo phác thảo đầu lâu bay: đầu lâu sáng ở đầu, phía sau là các lưỡi lửa độc dài nhọn uốn lượn theo đường bay (lưỡi sau sẫm, lưỡi trước sáng) và một dải khói xanh đen mềm kéo dài phía sau. Trúng mục tiêu thì vỡ thành hình sao gai độc, giọt độc rơi xuống thành vũng nhỏ, khói độc tỏa.
- **Màu:** Một họ xanh độc, không tím, không viền tối: đầu lâu trắng xanh chuyển xuống xanh lá, hốc mắt xanh rêu; lưỡi lửa chuyển mượt dọc chiều dài từ xanh chanh ở gốc sang xanh lá rồi trong suốt ở ngọn; khói xanh đen #173f2a mềm; quầng xanh chanh là chính hình làm nhòe.
- **Nhịp:** Bay 0,6 s theo vòng cung nhẹ, đầu lâu lắc nhẹ, lưỡi lửa đi sau đầu mỗi khúc 0,016 s nên uốn theo đường bay. Trúng ở 0,65 s: sao gai bung 0,08 s rồi thu và tan 0,3 s, giọt rơi, vũng nhỏ tan dần; khói còn trôi và tan trong 0,6 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng độc (sau mục tiêu) | Vết đất | thường | 0,65 đến 2,40 | Vũng độc to như vũng của thẻ "Độc": trường nhiễu quanh chân mục tiêu, mép loang theo nhiễu và trôi chậm, lòng xanh rêu trong mờ, mép sáng hơn nhạt dần. Loang ra có vượt quá ngay khi trúng, co lại một phần tư rồi tan ở cuối. |
| Khói đuôi (sau mục tiêu) | Khói | thường | 0,05 đến 2,40 | Dải khói xanh đen mềm kéo dài sau đầu lâu: chính đường bay làm nhòe, nở to và trôi lên chậm rồi tan. |
| Lưỡi lửa độc | Thân | thường | 0,05 đến 0,65 | Năm lưỡi lửa dài nhọn mọc từ sau đầu lâu: mỗi khúc đi sau khúc trước 0,016 s trên đường bay và lắc ngang theo sóng, nên lưỡi uốn lượn theo vòng cung. Lưỡi sau sẫm hơn, lưỡi trước sáng; mỗi lưỡi chuyển màu từ gốc ra ngọn và trong suốt ở ngọn. |
| Đầu lâu | Lõi | thường | 0,05 đến 0,65 | Đầu lâu sáng ở đầu, nghiêng theo hướng bay và lắc nhẹ; cỡ nở ra trong 0,08 s đầu. |
| Sao gai độc | Va chạm | thường | 0,65 đến 1,05 | Lúc trúng: hình sao gai độc bung quanh chỗ trúng (9 gai dài ngắn khác nhau, chân cong mềm, đầu nhọn), hai tông chồng nhau, rồi thu và tan; một đầu lâu nhỏ mờ hiện trong lòng sao. |
| Quầng | Quầng sáng | cộng màu | 0,05 đến 1,00 | Đầu lâu và lưỡi lửa làm nhòe thành quầng xanh chanh. |
| Khói vỡ | Tan biến | thường | 0,65 đến 2,40 | Cụm khói độc xanh mềm tỏa ra quanh chỗ trúng, nở to, trôi lên và tan. |
| Cục độc văng | Hạt | thường | 0,65 đến 2,40 | Như thẻ "Độc": cục bùn độc to nhỏ văng ra từ chỗ trúng theo đường parabol, mỗi cục kéo đuôi dính rồi đứt; chạm đất thì bẹt chậm, nằm lại trên vũng và teo dần, tan ở cuối. Cùng dải màu và ánh sáng giả từ trên trái. |
| Giọt độc | Hạt | thường | 0,65 đến 2,40 | Giọt hình giọt lệ văng ra từ chỗ trúng, rơi xuống đất thành vệt nhỏ. |

### Dải độc: Dải độc chảy loang sát mặt đất như vũng nước (theo concept, không đầu lâu)

Dài 2,40 s, va chạm lúc 0,23 s. Dải màu (tối đến sáng): `#0f3d24` `#1f7034` `#3aae46` `#76da4e` `#b8f46a` `#eeffc8` `#ffffff`, màu nhấn `#b8f46a`.

- **Hình:** Một dải độc dài nằm sát mặt đất như vũng nước: chảy từ bên trái qua chân mục tiêu, đầu dải là một thùy tròn của chất lỏng (không nhọn, không bay lên), mép hai bên gợn và trôi. Mép ngoài xanh chanh, lòng xanh lá có mảng xanh sẫm loang trôi về phía trước, lõi sáng dọc giữa. Trên mặt vũng bốc lên lưỡi lửa độc nhỏ và bọt, giọt độc toé lên ở đầu dải khi nó chảy tới. Dải nằm lại rồi khô dần và tan.
- **Màu:** Cùng họ xanh của "Độc" và "Đầu lâu độc", không tím, không viền tối: mép xanh chanh #b8f46a, lòng #3aae46, mảng loang #1f7034, lõi #eeffc8; quầng là chính dải làm nhòe #7dff52; vết đất thấm quanh vũng cùng dải màu vũng của "Độc".
- **Nhịp:** Chảy từ 0,08 s, đầu dải lan tới trong 0,6 s và chậm dần, qua chân mục tiêu ở 0,23 s; mỗi đoạn nở rộng ra trong 0,5 s sau khi đầu dải đi qua. Nằm yên tới 1,55 s rồi co lại và tan tới 2,4 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Đất thấm độc (sau mục tiêu) | Vết đất | thường | 0,13 đến 2,40 | Vết đất thấm quanh vũng, rộng hơn vũng một chút: hiện ngay sau khi đầu dải chảy qua từng đoạn, mép loang theo nhiễu, cùng dải màu vũng của "Độc"; còn lại sau khi vũng khô rồi tan ở 0,4 s cuối. |
| Quầng độc (sau mục tiêu) | Phát sáng | thường | 0,08 đến 2,40 | Quầng xanh chanh mềm quanh vũng: chính hình vũng làm nhòe. |
| Vũng dải độc (sau mục tiêu) | Thân | thường | 0,08 đến 2,40 | Thân vũng nằm sát đất: mép ngoài xanh chanh, lớp trong xanh lá 72 % bề ngang; đuôi bên trái nhạt dần, sáng dần về đầu dải. Mép xa gợn mạnh hơn mép gần, đầu dải là thùy tròn lắc nhẹ như chất lỏng đang chảy. |
| Mảng loang (sau mục tiêu) | Chi tiết | thường | 0,08 đến 2,40 | Mảng xanh sẫm hình hữu cơ trong lòng vũng (cắt theo lớp trong), dẹt theo mặt đất, trôi chậm về phía đầu dải và biến dạng; nhạt dần ở đuôi và ở đầu. |
| Lõi sáng (sau mục tiêu) | Lõi | thường | 0,08 đến 2,40 | Dải sáng trắng xanh hẹp dọc giữa vũng, rõ nhất gần đầu dải như mặt chất lỏng phản sáng, cộng một vệt sáng mảnh dọc mép xa. |
| Lưỡi lửa độc | Viền | thường | 0,08 đến 2,10 | Lưỡi lửa độc nhỏ bốc lên từ mặt vũng ở chỗ đầu dải đã chảy qua, nghiêng về sau (ngược chiều chảy), mọc rồi rút theo nhịp riêng, nhỏ dần khi vũng khô. Màu xanh lá ở gốc ra trong suốt ở ngọn. |
| Lưỡi bay tàn | Hạt | thường | 0,50 đến 2,40 | Thỉnh thoảng một lưỡi lửa tách khỏi mặt vũng, bay lên và về sau, cong, thu nhỏ và tan trong 0,6 s. |
| Bọt độc | Hạt | thường | 0,30 đến 2,40 | Giọt bầu dục có chấm sáng nổi lên từ mặt vũng, trôi chậm lên và về sau, nhỏ dần rồi tan. |
| Giọt toé | Hạt | thường | 0,08 đến 2,40 | Giọt độc hình giọt lệ toé lên từ đầu dải khi nó chảy tới, bay về phía trước theo parabol rồi rơi lại xuống thành vệt nhỏ. |

### Gió A: xoáy chém: Lưỡi gió xoáy quanh mục tiêu (dựng lại từ ảnh)

Dài 1,50 s, va chạm lúc 0,30 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Hình xoáy chém dựng lại từ ảnh tham khảo bằng đúng cách đã duyệt của "Lửa tái tạo 2": bốn tông lồng nhau, làm mượt theo hình kề trước sau, nhòe rồi lấy viền Bezier, bỏ các nét băng nứt mảnh. Một vòng xoáy lớn ôm quanh người, rồi một vòng nhỏ quay ngược bay sau ("nhiều mảnh hơn, không to hơn" như nước). Trước đó có vài sợi gió cuộn vào, sau đó còn mấy móc xoáy nhỏ trôi ra.
- **Màu:** Một họ xanh ngọc bạc hà: lớp ngoài #2a8a7a, giữa #4fc0a8, trong #9ee8d2, lõi gần trắng #effff9; không viền tối. Quầng sáng là chính hình xoáy làm nhòe (xanh ngọc sáng sát mép, xanh ngọc đậm loang xa). Bụi đất xám xanh nhạt.
- **Nhịp:** Báo trước 0,3 s (sợi gió cuộn vào tâm), xoáy lớn chạy đúng nhịp ảnh gốc, 12 hình ở 20 hình mỗi giây (0,6 s), xoáy nhỏ chậm 0,12 s, móc xoáy trôi ra và tan trong 0,6 s cuối.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Bụi chân (sau mục tiêu) | Hạt | thường | 0,30 đến 1,50 | Năm đám bụi mềm xám xanh nhạt bị gió hất ra hai bên sát đất, phanh dần, phình to và nhạt đi. |
| Sợi gió cuộn vào | Báo trước | thường | 0,00 đến 0,40 | Sáu sợi gió cong (dải thon hai đầu nhọn, viền xanh ngọc, lõi trắng) xoáy vào tâm người, bán kính co dần và đậm dần tới lúc xoáy bung. |
| Quầng xoáy | Quầng sáng | cộng sáng | 0,30 đến 1,02 | Chính hình xoáy làm nhòe thật hai tầng (xanh ngọc sáng 10 px, xanh ngọc đậm 30 px), nhạt dần ở nửa sau. |
| Xoáy chém | Thân | thường | 0,30 đến 0,90 | Hình dựng lại: bốn tông lồng nhau (ngoài chứa giữa chứa trong chứa lõi), nên giữa hai tông chỉ có một đường mép mượt. Thu nhỏ 0,42 lần, tâm ở ngực mục tiêu. |
| Xoáy nhỏ ngược | Thân | thường | 0,42 đến 1,02 | Cùng hình xoáy, lật ngang, nhỏ 0,3 lần, chậm 0,12 s và hơi lệch lên: thêm một mảnh cắt chiều ngược. |
| Móc xoáy tan | Tan biến | thường | 0,70 đến 1,50 | Năm móc xoáy (đường thẳng cuộn tròn ở đầu) sinh trên vòng xoáy, trôi ra ngoài và lên, mọc dài rồi rút đuôi lại và tan. |

### Gió B: lưỡi gió bay: Luồng gió bay tới, vòng gió ôm thân rồi tan (bản 8)

Dài 1,35 s, va chạm lúc 0,50 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Gọn và mềm: mảnh "luồng có khói" dựng lại từ ảnh tham khảo bay tới với hai bóng mờ nhạt theo sau, tông trượt lệch nhẹ và gợn chạy chậm dọc thân. Trúng thì một vòng gió dẹt ôm quanh ngực người (nửa sau vẽ sau lưng, như Gió D và F), rồi một vòng nhỏ hơn ôm cao hơn, cả hai nở ra và nhạt; luồng đi xuyên qua người, dẹt lại rồi tan, không té tia nào ra sau. Vài cụm khói nhẹ rơi lại dọc đường và sau người.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a nhạt; quầng là chính hình làm nhòe. Không viền tối.
- **Nhịp:** Bay 0,42 s; trúng ở 0,5 s: vòng ôm nở trong 0,6 s (vòng thứ hai chậm 0,09 s), luồng xuyên qua, dẹt lại và tan trong khoảng 0,15 s; khói tan sau cùng.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng ôm (sau) (sau mục tiêu) | Va chạm | thường | 0,45 đến 1,30 | Nửa sau của hai vòng gió dẹt ôm quanh thân lúc trúng (cách của Gió D và F). |
| Khói nhẹ (sau mục tiêu) | Tan biến | thường | 0,00 đến 1,35 | Năm cụm khói nhạt rơi lại dọc đường bay và ba cụm trôi ra sau người lúc trúng, nở chậm rồi tan. |
| Khói luồng | Thân | thường | 0,00 đến 1,35 | Khói hai tông của luồng và nửa trước vòng ôm, vẽ dưới năng lượng. |
| Quầng | Quầng sáng | cộng sáng | 0,00 đến 1,35 | Lớp năng lượng ngoài cùng làm nhòe hai tầng. |
| Năng lượng gió | Lõi | thường | 0,00 đến 1,35 | Luồng bay với hai bóng mờ; lúc trúng nửa trước hai vòng gió dẹt ôm thân, rồi luồng xuyên qua, dẹt lại và tan. |

### Gió C: lốc xoáy 2: Lốc xoáy bằng các dải gió quấn vòng

Dài 2,40 s, va chạm lúc 0,45 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Không còn là ống nhiễu: phễu được dựng bằng khoảng 16 dải gió thon (dày giữa, nhọn hai đầu như làn khí quanh quả cầu nước) chạy trên các vòng elip quanh một trục lắc nhẹ, vòng càng cao càng rộng. Mỗi dải tách làm hai phần: nửa gần vẽ trước người (sáng, có lõi trắng), nửa xa vẽ sau người (tối, mờ), đúng cách quấn quanh hình trụ của sét. Lá và bụi bị cuốn quanh chân.
- **Màu:** Nửa gần #4fc0a8 lõi #effff9, nửa xa #2a8a7a lõi #4fc0a8 mờ, lá xanh lá hai tông, bụi xám xanh nhạt. Không viền tối, không quầng chói để lốc trông như khí chứ không như lửa.
- **Nhịp:** Lốc mọc từ đất lên trong 0,45 s, giữ và quay tới 1,75 s (vòng dưới quay nhanh hơn vòng trên), rồi nhấc khỏi mặt đất, dải thưa và nhạt dần từ dưới lên trong 0,5 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Bụi chân (sau) (sau mục tiêu) | Hạt | thường | 0,05 đến 2,40 | Vòng bụi mềm quay quanh chân lốc, nửa phía sau. |
| Dải gió (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 2,40 | Nửa xa của mỗi dải gió, vẽ sau người: tông tối #2a8a7a có lõi xanh ngọc mờ. |
| Lá (sau) (sau mục tiêu) | Hạt | thường | 0,00 đến 2,40 | Lá bị cuốn lên theo vòng xoáy, lúc ở phía sau thì vẽ sau người. |
| Dải gió (trước) | Thân | thường | 0,00 đến 2,40 | Nửa gần của mỗi dải, vẽ trước người: xanh ngọc #4fc0a8 với lõi trắng, đầu dải đậm, đuôi nhạt. |
| Lá (trước) | Hạt | thường | 0,00 đến 2,40 | Lá lúc ở phía trước vòng xoáy, xoay lật theo góc quay. |
| Bụi chân (trước) | Hạt | thường | 0,05 đến 2,40 | Nửa trước của vòng bụi quanh chân. |

### Gió D: gió quét: Ba luồng gió quét sát đất, ôm vòng quanh mục tiêu rồi bùng ra phía sau (bản 4)

Dài 2,00 s, va chạm lúc 0,47 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Ba mảnh "luồng có khói" dựng lại từ ảnh tham khảo, ép dẹt, chạy sát mặt đất ở ba độ cao lệch nhịp, mỗi luồng có hai bóng mờ theo sau, tông trượt lệch nhau và gợn chạy dọc thân như dòng chảy. Hai luồng trên bị người làm lệch hướng, ngóc lên và loe rộng sau khi qua người. Khi một luồng chạm người, một vòng gió dẹt (mảnh vòng dựng lại, như Gió E) ôm quanh thân ở đúng độ cao đó và nở ra (nửa sau vẽ sau người), luồng xuyên qua và một mảnh "bùng ngang" nhỏ bung ra phía sau người; bụi khói tròn bị hất lên dọc mặt đất theo luồng dưới cùng, lá bay.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a; lá xanh lá hai tông. Không viền tối.
- **Nhịp:** Mỗi luồng chạy khoảng 640 px mỗi giây, ba luồng cách nhau 0,11 s, luồng dưới chạm người ở khoảng 0,23 s; vòng ôm nở trong 0,55 s, bùng phía sau trong 0,16 s rồi tắt sau 0,45 s; bụi tan sau khoảng 1 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Bụi hất lên (sau mục tiêu) | Hạt | thường | 0,00 đến 2,00 | Mười hai cụm khói bụi tròn hai tông bị luồng dưới cùng hất lên dọc mặt đất, trôi theo gió, nở rồi tan. |
| Vòng ôm (sau) (sau mục tiêu) | Va chạm | thường | 0,00 đến 2,00 | Nửa sau của vòng gió dẹt ôm quanh thân mỗi khi một luồng chạm người. |
| Khói luồng | Thân | thường | 0,00 đến 2,00 | Khói hai tông của các luồng, bóng mờ, bùng phía sau và nửa trước vòng ôm. |
| Quầng | Quầng sáng | cộng sáng | 0,00 đến 2,00 | Lớp năng lượng ngoài cùng làm nhòe hai tầng. |
| Luồng gió | Lõi | thường | 0,00 đến 2,00 | Ba luồng gió dẹt sát đất với bóng mờ, tông trượt lệch và gợn chạy dọc thân; vòng ôm quanh người (nửa trước) và bùng phía sau người. |
| Lá bay | Hạt | thường | 0,00 đến 2,00 | Tám chiếc lá bị luồng dưới hất lên khi nó đi qua, bay theo parabol, xoay, rơi lại và nằm yên. |

### Gió E: vòng gió trói: Hai vòng gió siết quanh mục tiêu rồi bung ra, gió bùng dưới chân (theo ảnh tham khảo)

Dài 1,90 s, va chạm lúc 0,75 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Hai vòng năng lượng có khói dựng lại từ tấm ảnh tham khảo (bốn tông lồng nhau, khói hai tông) được ép dẹt thành vòng nằm quanh người ở ngang gối và ngang ngực: nửa sau của vòng vẽ sau người, nửa trước vẽ trước người, nên vòng ôm quanh thân. Hai vòng siết dần vào, lắc nhẹ, mép uốn động theo nhiễu; rồi bật bung ra và tan, cùng lúc mảnh "bùng dưới đất" dựng lại từ ảnh trồi lên dưới chân kèm khói.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a; quầng là chính vòng làm nhòe. Không viền tối.
- **Nhịp:** Vòng hiện và siết trong 0,75 s (chậm dần ở cuối), bật bung trong 0,35 s và tắt; bùng dưới đất trồi lên trong 0,18 s, năng lượng tắt sau 0,7 s, khói tan sau khoảng 1,1 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 1,90 | Khói của nửa sau hai vòng và khói của bùng dưới đất, vẽ sau người. |
| Quầng (sau) (sau mục tiêu) | Quầng sáng | cộng sáng | 0,00 đến 1,90 | Nửa sau của hai vòng làm nhòe hai tầng. |
| Vòng (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 1,90 | Nửa sau của hai vòng năng lượng, vẽ sau người. |
| Khói (trước) | Thân | thường | 0,00 đến 1,90 | Khói của nửa trước hai vòng. |
| Quầng (trước) | Quầng sáng | cộng sáng | 0,00 đến 1,90 | Nửa trước của hai vòng và bùng dưới đất làm nhòe hai tầng. |
| Bùng dưới đất | Va chạm | thường | 0,75 đến 1,90 | Mảnh "bùng dưới đất" dựng lại từ ảnh: các lưỡi năng lượng xòe lên từ chân người, trồi lên nhanh rồi tắt, mép uốn động. |
| Vòng (trước) | Thân | thường | 0,00 đến 1,90 | Nửa trước của hai vòng năng lượng (ngang gối và ngang ngực): siết dần vào, lắc nhẹ, rồi bật bung ra và tắt. |

### Gió F: gió bốc: Vòng gió siết dưới chân, gió bốc ngược, vòng gió leo quanh người (bản 4)

Dài 2,10 s, va chạm lúc 0,32 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Báo trước: một vòng gió dẹt (mảnh vòng dựng lại, như Gió E) siết quanh chân, khói bị hút vào. Rồi mảnh "lửa gió dưới đất" dựng lại bùng lên phía sau người (thêm một mảnh nhỏ lật ngược ở trước), gợn chạy ngược lên trên; năm vòng gió nối nhau sinh dưới chân, leo lên dọc thân, nở rộng dần và lắc nhẹ, nửa sau vẽ sau người nên vòng ôm quanh thân; khói tròn xoắn ốc bay lên quanh người, lúc ở sau lưng thì vẽ sau người.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a; quầng là chính hình làm nhòe. Không viền tối.
- **Nhịp:** Vòng dưới chân siết trong 0,32 s; bùng ở 0,32 s, lửa gió trồi lên trong 0,28 s, giữ và dập dềnh tới khoảng 1,35 s rồi kéo cao và tắt; năm vòng cách nhau 0,15 s, mỗi vòng leo 0,8 s; khói tan sau cùng ở khoảng 2 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói hút vào (sau mục tiêu) | Báo trước | thường | 0,00 đến 0,42 | Sáu cụm khói tròn bị hút xoáy vào chân người lúc vòng siết. |
| Khói xoắn (sau) (sau mục tiêu) | Tan biến | thường | 0,32 đến 2,10 | Phần khói xoắn ốc bay lên lúc đang ở sau lưng người. |
| Khói gió bốc (sau mục tiêu) | Thân | thường | 0,32 đến 2,10 | Khói hai tông của mảnh gió bốc lớn, sau người. |
| Quầng gió bốc (sau mục tiêu) | Quầng sáng | cộng sáng | 0,32 đến 2,10 | Mảnh gió bốc lớn làm nhòe hai tầng. |
| Gió bốc (sau) (sau mục tiêu) | Lõi | thường | 0,32 đến 2,10 | Mảnh "lửa gió dưới đất" lớn dựng lại, bùng lên sau người, gợn chạy ngược lên trên, dập dềnh. |
| Vòng leo (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 2,10 | Nửa sau của vòng siết dưới chân và năm vòng leo dọc thân. |
| Gió bốc (trước) | Lõi | thường | 0,32 đến 2,10 | Mảnh gió bốc nhỏ lật ngược trước chân người, mờ hơn để còn thấy người. |
| Quầng vòng | Quầng sáng | cộng sáng | 0,00 đến 2,10 | Nửa trước các vòng làm nhòe hai tầng. |
| Vòng leo (trước) | Chuyển động | thường | 0,00 đến 2,10 | Nửa trước của vòng siết dưới chân (siết dần lúc báo trước) và năm vòng gió nối nhau leo lên dọc thân, nở rộng dần, lắc nhẹ, tắt ở trên đầu. |
| Khói xoắn (trước) | Tan biến | thường | 0,32 đến 2,10 | Mười hai cụm khói tròn xoắn ốc bay lên quanh người theo vòng gió, phần đang ở phía trước. |

### Gió G: dư chấn gió: Vòng gió ép xuống, gió lao từ trời, sóng gió lan và bạt ra hai bên, ba nhịp (bản 4)

Dài 2,40 s, va chạm lúc 0,30 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Mỗi nhịp: một vòng gió dẹt (mảnh vòng dựng lại, như Gió E) ôm quanh ngực người, siết lại và bị ép dần xuống chân, trong lúc mảnh "luồng có khói" xoay dọc lao từ trời xuống kèm hai bóng mờ. Chạm đất thì vòng thành sóng gió dẹt lan rộng ra trên mặt đất (nửa sau vẽ sau người), mảnh "bùng dưới đất" xòe lên, hai mảnh "bùng ngang" trượt ra trái và phải rồi phanh lại, khói tròn cuộn ra hai bên. Lặp ba nhịp, mỗi nhịp nhỏ hơn (dư chấn). Tông trượt lệch và gợn chạy dọc thân các mảnh.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a; quầng là chính hình làm nhòe. Không viền tối.
- **Nhịp:** Ba nhịp ở 0, 0,72 và 1,24 s với cỡ 100 %, 72 % và 50 %: vòng ép xuống và luồng lao xuống 0,3 s (nhanh dần); sóng đất lan 0,6 s, bùng ngang trượt ra rồi phanh trong khoảng 0,5 s, năng lượng tắt sau 0,6 s, khói tan sau khoảng 1 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói cuộn ra (sau mục tiêu) | Hạt | thường | 0,30 đến 2,40 | Mười cụm khói tròn hai tông bị gió đẩy cuộn ra hai bên mỗi nhịp, nhanh rồi phanh, nở to rồi tan. |
| Vòng và sóng (sau) (sau mục tiêu) | Va chạm | thường | 0,00 đến 2,40 | Nửa sau của vòng ép quanh người và của sóng gió lan trên mặt đất. |
| Khói | Thân | thường | 0,00 đến 2,40 | Khói hai tông của luồng lao xuống, bùng dưới đất và hai bùng ngang. |
| Quầng | Quầng sáng | cộng sáng | 0,00 đến 2,40 | Lớp năng lượng ngoài cùng của các mảnh và nửa trước các vòng làm nhòe hai tầng. |
| Năng lượng gió | Lõi | thường | 0,00 đến 2,40 | Luồng lao xuống có bóng mờ, bùng dưới đất và hai bùng ngang trượt ra hai bên, tông trượt lệch, gợn chạy dọc thân. |
| Vòng và sóng (trước) | Va chạm | thường | 0,00 đến 2,40 | Nửa trước của vòng gió ôm ngực bị ép dần xuống chân, rồi của sóng gió dẹt lan rộng trên mặt đất. |

### Gió H: vạn khí quy tông: Gồng khí tụ nhiều cụm gió rồi phóng hàng loạt vào mục tiêu (hiệu ứng mới)

Dài 2,50 s, va chạm lúc 1,27 s. Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Người ra chiêu đứng bên trái (ngoài khung thẻ): một vòng gió dẹt sáng lên dưới chân lúc gồng khí. Năm nhóm gió nhỏ lần lượt bay xoáy vào năm điểm xếp thành hình rẻ quạt phía trên và trước người ra chiêu, mỗi nhóm ba sợi gió nhỏ (mảnh "luồng" dựng lại thu nhỏ) cuộn vào rồi kết thành một cụm khí: một vòng gió nhỏ quay tròn quanh lõi khí sáng, lơ lửng và dập dềnh. Đủ năm cụm thì lần lượt phóng đi theo đường cong mềm, mỗi cụm thành một luồng gió có bóng mờ, cắm vào người từ đầu xuống bụng; mỗi lần trúng có một vòng gió dẹt nhỏ ôm quanh thân ở đúng độ cao đó (nửa sau vẽ sau lưng, như Gió D và F) và một dòng gió nhỏ đi xuyên ra sau người rồi nhạt. Cụm cuối trúng thì một vòng gió dẹt nở quanh người như Gió E. Bản này đã làm gọn cho bớt rối.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; lõi cụm khí trắng xanh nhòe ra #9ee8d2; khói xám xanh #58646a, #85929a; quầng là chính hình làm nhòe. Không viền tối.
- **Nhịp:** Gồng khí từ 0 s; năm nhóm tụ lại cách nhau 0,12 s, mỗi nhóm cuộn vào trong 0,4 s; cụm đầu phóng ở 0,95 s, các cụm sau cách nhau 0,11 s, mỗi cụm bay 0,32 s nhanh dần; cụm đầu trúng ở 1,27 s, cụm cuối ở khoảng 1,71 s rồi vòng gió nở và tan tới 2,5 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng ôm (sau) (sau mục tiêu) | Va chạm | thường | 0,95 đến 2,50 | Nửa sau của vòng gió dẹt nhỏ ôm thân ở chỗ trúng của mỗi cụm, và của vòng lớn khi cụm cuối trúng. |
| Khói | Thân | thường | 0,00 đến 2,50 | Khói hai tông của vòng gồng khí, các cụm và các luồng phóng. |
| Quầng | Quầng sáng | cộng sáng | 0,00 đến 2,50 | Lớp năng lượng ngoài cùng của mọi mảnh làm nhòe hai tầng. |
| Gió tụ và phóng | Lõi | thường | 0,00 đến 2,50 | Vòng gồng khí dưới chân người ra chiêu; ba sợi gió nhỏ xoáy vào mỗi điểm tụ; vòng gió nhỏ quay quanh mỗi cụm; mỗi cụm phóng thành luồng có bóng mờ theo đường cong, nhanh dần, cắm vào người; mỗi lần trúng một vòng dẹt nhỏ ôm thân ở chỗ trúng và một dòng gió nhỏ xuyên ra sau người; cụm cuối nở vòng gió dẹt lớn quanh người. |
| Lõi cụm khí | Lõi | thường | 0,00 đến 2,50 | Lõi khí sáng trắng xanh ở giữa mỗi cụm, nở ra khi cụm kết lại, đập nhẹ khi chờ, đi theo cụm lúc phóng. |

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

### Cháy (trạng thái): Lửa liền khối bám quanh thân, lặp liền (bản 4, ít lửa)

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#4a0c06` `#b8300c` `#f0561c` `#ff8a2a` `#ffad3a` `#fff1c6` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Một khối lửa liền ôm quanh viền thân: các cụm lửa mọc từ vai, sườn, sau đầu, bốc lên, kéo dài theo hướng bay, nhỏ dần rồi tắt, và hoà vào nhau thành một khối (trường metaball). Khối lửa cắt ở ba mức thành ba tông lồng nhau như "Lửa tái tạo 2" (dải đỏ cam chứa cam chứa kem), mép giữa các tông là một đường cong liền; tông trong lệch xuống dưới nên lửa sáng ở chân ngọn. Bản 4 ít lửa hơn nữa: 16 cụm sau lưng và 4 cụm trước, cụm nhỏ, bốc thấp, không có tàn lửa. Lửa sau người chỉ nhô lên khỏi đầu một chút; phía trước chỉ có vài ngọn thấp ở chân. Khói mỏng trên ngọn.
- **Màu:** Đỏ cam #f0561c chứa cam #ffad3a chứa kem #fff1c6; quầng là chính khối lửa làm nhòe (đỏ cam gần, đỏ sẫm xa); ánh lửa cam hắt lên thân; khói nâu tím nhạt. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Mười sáu cụm lửa sau lưng và bốn cụm trước mỗi vòng, mỗi cụm sống 0,38 đến 0,66 s; gốc lửa phập phồng hai nhịp mỗi vòng; khói sống 1,5 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói mỏng (sau mục tiêu) | Khói | thường | 0,00 đến 1,60 | Bốn cụm khói nhỏ hai tông bốc lên trên ngọn lửa sau đầu, nở ra và nhạt dần, lệch nhịp nhau. |
| Lửa (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 1,60 | Khối lửa sau lưng: cụm lửa mọc từ viền thân, bốc lên, hoà thành một khối ba tông lồng nhau vượt lên khỏi đầu, quầng nhòe hai tầng. |
| Ánh lửa hắt | Quầng sáng | cộng màu | 0,00 đến 1,60 | Ánh cam hắt lên thân mục tiêu, mạnh ở viền và dưới chân, chập chờn theo lửa (chỉ trong hình mục tiêu). |
| Lửa (trước) | Thân | thường | 0,00 đến 1,60 | Lửa thấp trước người ở hai chân và giữa chân, cùng cách vẽ, để mặt và ngực vẫn rõ. |

### Đóng băng (trạng thái): Mục tiêu nằm trong một viên băng (viên đá cao đỉnh bằng của bộ đá mẫu), lặp liền (bản 4)

Dài 2,40 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0f2238` `#27548f` `#4a8fcb` `#82caf1` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Một viên băng duy nhất bọc mục tiêu, lấy từ bộ đá mẫu (ref/vfx/earth-rocks/rock-sheet.png): viên đá cao đỉnh bằng, góc bo (kiểu column mà "Băng 2" đã dùng), vẽ y như băng của "Băng 2" (mặt trước, mặt đỉnh sáng, mặt tối bên phải, tô cứng có bậc, dải sáng chéo, vân sáng, mẻ sáng ở mép, không viền tối), nhưng to đủ chứa người và nhạt hẳn (khoảng 40 %) để người bên trong vẫn rõ. Chỉ có ánh sáng chuyển động: dải sáng quét qua viên băng, sao lóe ở đỉnh, hơi lạnh nhạt bò ra ở chân.
- **Màu:** Màu băng của "Băng 2" đến "Băng 5": mặt trước #aee4fb xuống #56a3db, mặt đỉnh #f6fdff và #d8f3ff, mặt tối #4a8fcb xuống #27548f, vân và mẻ trắng; vẽ nhạt khoảng 40 %; quầng #9fe6ff là chính viên băng làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 2,4 s (khung cuối nối vào khung đầu, không giật). Dải sáng quét qua trong 0,9 s đầu vòng, sao lóe ở đỉnh trong 0,4 s giữa vòng; hơi lạnh sống 2,2 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Hơi lạnh (sau mục tiêu) | Khói | thường | 0,00 đến 2,40 | Bốn làn hơi lạnh rất nhạt bò ra từ chân viên băng sát đất. |
| Lòng viên băng (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 2,40 | Phần viên băng sau lưng mục tiêu: một lớp xanh băng rất nhạt, vẽ trước mục tiêu nên người đứng trong băng. |
| Sương trên thân | Phụ | thường | 0,00 đến 2,40 | Lớp sương xanh trắng nhạt trên thân (chỉ trong hình mục tiêu). |
| Quầng băng | Quầng sáng | cộng màu | 0,00 đến 2,40 | Viên băng làm nhòe thành quầng xanh nhạt quanh mép. |
| Viên băng | Thân | thường | 0,00 đến 2,40 | Viên băng cao đỉnh bằng của bộ đá mẫu vẽ như "Băng 2": mặt trước bậc, mặt đỉnh sáng, mặt tối bên phải, hai dải sáng chéo, vân và mẻ sáng; nhạt khoảng 40 %. |
| Dải sáng quét | Quầng sáng | cộng màu | 0,00 đến 2,40 | Một dải sáng trắng chéo quét qua viên băng một lần mỗi vòng. |
| Sao lóe | Tia lửa | cộng màu | 0,00 đến 2,40 | Một ngôi sao bốn cánh lóe ở đỉnh viên băng giữa vòng. |

### Nhiễm độc (trạng thái): Bọt độc sủi trên thân, giọt độc rơi thành vũng, lặp liền

Dài 2,00 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0f3d24` `#1f7034` `#3aae46` `#76da4e` `#b8f46a` `#eeffc8` `#ffffff`, màu nhấn `#9be24a`.

- **Hình:** Bọt độc tròn nhiều cỡ (ba tông như "Độc": xanh lá giữa, xanh tươi, xanh chanh, chấm sáng nhạt, không viền) mọc ra từ hai bên thân và trên thân, nổi lên, phồng to rồi vỡ thành vòng mảnh. Bốn giọt độc nhỏ từ tay và chân phồng ra, kéo dài rồi rơi xuống vũng độc nhỏ dưới chân (ba tông lồng nhau, mép uốn chậm, bọt vỡ trên mặt vũng). Làn khí độc mờ bốc lên quanh vai. Thân ngả màu xanh bệnh, đậm dần từ chân lên.
- **Màu:** Một màu xanh độc: #3aae46, #76da4e, #b8f46a, chấm #eeffc8; vũng #1f7034 chứa #3aae46 chứa #76da4e; quầng xanh #7dff52 nhẹ dưới vũng; khí độc xanh lá nhạt. Không tím, không viền tối.
- **Nhịp:** Lặp liền 2,0 s (khung cuối nối vào khung đầu, không giật). Mười ba bọt mỗi vòng (mỗi bọt sống 1 s, vỡ trong 0,1 s cuối), bốn giọt rơi (phồng 0,5 s, rơi 0,3 s), năm bọt vỡ trên vũng, khí độc sống 1,8 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Lân quang (sau mục tiêu) | Quầng sáng | cộng màu | 0,00 đến 2,00 | Quầng xanh mềm dưới vũng, thở nhẹ theo vòng. |
| Vũng độc (sau mục tiêu) | Vết đất | thường | 0,00 đến 2,00 | Vũng độc nhỏ dưới chân: ba tông lồng nhau, mép uốn chậm, tông sáng lệch lên trên. |
| Khí độc (sau) (sau mục tiêu) | Khói | thường | 0,00 đến 2,00 | Năm làn khí độc mờ bốc lên quanh vai và đầu, nở ra, nhạt dần. |
| Bọt (sau) (sau mục tiêu) | Hạt | thường | 0,00 đến 2,00 | Bọt độc mọc từ sau lưng, nhạt hơn bọt trước. |
| Thân nhiễm độc | Phụ | thường | 0,00 đến 2,00 | Thân ngả xanh độc, đậm từ chân lên, thở theo vòng (chỉ trong hình mục tiêu). |
| Giọt độc | Hạt | thường | 0,00 đến 2,00 | Bốn giọt độc phồng ra ở tay và chân, kéo dài, rơi xuống vũng; chạm vũng thì nảy một vòng nhỏ. |
| Bọt vỡ trên vũng | Tan biến | thường | 0,00 đến 2,00 | Năm bọt nhỏ phồng lên trên mặt vũng rồi vỡ. |
| Bọt (trước) | Hạt | thường | 0,00 đến 2,00 | Bọt độc mọc từ hai bên thân, nổi lên, phồng to rồi vỡ thành vòng mảnh. |

### Tê điện (trạng thái): Tia điện bò trên thân, sao điện quay trên đầu (choáng), lặp liền

Dài 1,20 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0b1640` `#1d47d6` `#2f7dff` `#5fc4ff` `#a8e6ff` `#e4f8ff` `#ffffff`, màu nhấn `#7fd8ff`.

- **Hình:** Chín tia điện ngắn nhảy giữa hai điểm trên viền thân vào những lúc lệch nhịp, nối nhau nên lúc nào cũng có một tia (sáu tia vòng trước người, ba tia sau lưng mờ hơn), mỗi tia gấp khúc như "Sét 2": dày ở giữa, nhọn hai đầu, lõi trắng to và viền xanh mảnh, đổi hình một lần giữa chừng như chớp, có một nhánh nhỏ. Lúc có tia, thân loé xanh và quầng điện quanh viền thân sáng lên. Tia lửa nhỏ văng ra ở hai đầu tia rồi rơi. Trên đầu, ba sao điện quay trên một vòng dẹt (nửa xa vẽ sau đầu) kéo theo vệt chấm: dấu hiệu bị choáng.
- **Màu:** Lõi #f2fcff, viền #5fc4ff, quầng hai tầng xanh lơ #7fd8ff gần và xanh lam #2a6cff xa (chính tia làm nhòe); thân loé #6fb8ff. Không viền tối, không làm tối nền.
- **Nhịp:** Lặp liền 1,2 s (khung cuối nối vào khung đầu, không giật). Chín tia mỗi vòng, mỗi tia sống 0,12 đến 0,16 s và đổi hình ở giữa; sao quay một vòng mỗi 1,2 s; tia lửa sống 0,3 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Sao choáng (sau) (sau mục tiêu) | Phụ | thường | 0,00 đến 1,20 | Nửa xa vòng sao trên đầu, nhỏ và nhạt, vẽ sau đầu. |
| Tia điện (sau) (sau mục tiêu) | Lõi | thường | 0,00 đến 1,20 | Ba tia điện sau lưng, mảnh và nhạt hơn, ló ra hai bên thân. |
| Quầng điện (sau mục tiêu) | Quầng sáng | cộng màu | 0,00 đến 1,20 | Quầng xanh mềm quanh viền thân, sáng lên khi có tia (chính hình mục tiêu làm nhòe), để còn đọc được ở cỡ game. |
| Thân loé điện | Chớp | cộng màu | 0,00 đến 1,20 | Thân loé xanh nhạt mỗi khi có tia, tắt theo tia (chỉ trong hình mục tiêu). |
| Tia điện (trước) | Lõi | thường | 0,00 đến 1,20 | Sáu tia điện vòng qua trước người, lõi trắng to, viền xanh mảnh, quầng nhòe hai tầng, một nhánh nhỏ. |
| Tia lửa điện | Tia lửa | cộng màu | 0,00 đến 1,20 | Ba tia lửa nhỏ văng ra từ hai đầu mỗi tia điện, rơi theo trọng lực, tắt trong 0,3 s. |
| Sao choáng (trước) | Phụ | thường | 0,00 đến 1,20 | Ba sao điện bốn cánh quay quanh vòng dẹt trên đầu, kéo vệt chấm xanh. |

### Ướt (trạng thái): Nước chảy trên thân, nhỏ giọt thành vũng, lặp liền

Dài 2,00 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0b2a5c` `#134a98` `#2470d2` `#4ab2f2` `#b4efff` `#e8fdff` `#ffffff`, màu nhấn `#4ab2f2`.

- **Hình:** Bảy giọt nước trượt xuống dọc thân (từ đầu, vai và ngực) (giọt hình hạt lệ đầu nhọn chỉ lên, tông xanh giữa, mặt sáng và chấm trắng như quả cầu nước), chậm rồi nhanh dần. Bốn giọt phồng ra ở hai tay và hai chân, rơi xuống vũng nước mỏng dưới chân, té ba hạt nhỏ và loang một vòng gợn. Thân sẫm và bóng hơn như bị ướt: một vệt sáng chạy dọc thân từ trên xuống.
- **Màu:** Giọt #4ab2f2, mặt sáng #b4efff, chấm trắng; vũng trong suốt #2470d2 chứa #4ab2f2 với mép sáng #b4efff; thân phủ xanh sẫm trong suốt và vệt bóng trắng. Không viền tối.
- **Nhịp:** Lặp liền 2,0 s (khung cuối nối vào khung đầu, không giật). Bảy giọt trượt (mỗi giọt 1,5 s), bốn giọt nhỏ xuống (phồng 0,55 s rồi rơi), mỗi giọt chạm vũng loang vòng gợn 0,5 s; vệt bóng chạy hết thân một lần mỗi vòng.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vũng nước (sau mục tiêu) | Vết đất | thường | 0,00 đến 2,00 | Vũng nước mỏng dưới chân: hai tông xanh trong suốt lồng nhau, mép sau sáng, mép uốn chậm. |
| Gợn nước (sau mục tiêu) | Va chạm | thường | 0,00 đến 2,00 | Mỗi giọt chạm vũng: ba hạt nhỏ té lên và một vòng gợn loang ra. |
| Thân ướt | Phụ | thường | 0,00 đến 2,00 | Thân phủ một lớp xanh sẫm trong suốt và một vệt bóng trắng chạy từ đầu xuống chân mỗi vòng (chỉ trong hình mục tiêu). |
| Giọt trượt | Thân | thường | 0,00 đến 2,00 | Bảy giọt nước trượt dọc thân, chậm rồi nhanh dần, kéo dài khi nhanh, mờ đi ở chân. |
| Giọt nhỏ xuống | Hạt | thường | 0,00 đến 2,00 | Bốn giọt phồng ra ở hai tay và hai chân, kéo dài rồi rơi xuống vũng. |

### Trói gió (trạng thái): Hai vòng gió của Gió E siết giữ quanh người, lặp liền

Dài 2,00 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Hai vòng năng lượng có khói dựng lại từ ảnh (đúng hai vòng của "Gió E") ép dẹt quanh người ở ngang gối và ngang ngực, nửa xa vẽ sau người, nửa gần vẽ trước người, giữ chặt (không bung): thở nhẹ, lắc nhẹ, mép uốn động theo nhiễu đi vòng tròn nên lặp liền. Trên mỗi vòng có ba dải gió mảnh của "Gió C" chạy vòng quanh để thấy vòng đang quay. Hai chiếc lá bị cuốn bay vòng theo.
- **Màu:** Năng lượng xanh ngọc #12806e, #22b896, #74f0c8, lõi #eafff7; khói xám xanh #58646a, #85929a; dải quay xanh ngọc với lõi trắng xanh; quầng là chính vòng làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 2,0 s (khung cuối nối vào khung đầu, không giật). Vòng thở hai nhịp mỗi vòng, lắc một nhịp (hai vòng lệch nửa nhịp); dải gió quay hai vòng mỗi 2 s; lá bay một vòng mỗi 2 s.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Khói (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 2,00 | Khói nửa xa của hai vòng. |
| Quầng (sau) (sau mục tiêu) | Quầng sáng | cộng màu | 0,00 đến 2,00 | Nửa xa của hai vòng làm nhòe. |
| Vòng (sau) (sau mục tiêu) | Thân | thường | 0,00 đến 2,00 | Nửa xa của hai vòng, vẽ sau người. |
| Dải quay (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 2,00 | Phần xa của các dải gió mảnh chạy vòng (tối hơn). |
| Lá (sau) (sau mục tiêu) | Hạt | thường | 0,00 đến 2,00 | Lá đi qua phía sau người. |
| Khói (trước) | Thân | thường | 0,00 đến 2,00 | Khói nửa gần của hai vòng. |
| Quầng (trước) | Quầng sáng | cộng màu | 0,00 đến 2,00 | Nửa gần của hai vòng làm nhòe. |
| Vòng (trước) | Thân | thường | 0,00 đến 2,00 | Nửa gần của hai vòng (ngang gối, ngang ngực), giữ chặt, thở và lắc nhẹ. |
| Dải quay (trước) | Chuyển động | thường | 0,00 đến 2,00 | Phần gần của ba dải gió mảnh trên mỗi vòng, chạy vòng quanh người. |
| Lá (trước) | Hạt | thường | 0,00 đến 2,00 | Lá đi qua phía trước người. |

### Cháy (vòng quay): Ba ngọn lửa nhỏ bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#4a0c06` `#b8300c` `#f0561c` `#ff8a2a` `#ffad3a` `#fff1c6` `#fff8e2`, màu nhấn `#ff8a2a`.

- **Hình:** Dạng vòng quay, đơn giản: ba ngọn lửa nhỏ ba tông lồng nhau (như "Lửa tái tạo 2") bay vòng, đuôi lửa đỏ cam lõi vàng. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Đuôi đỏ cam #f0561c lõi vàng #ffd27a; ngọn lửa #f0561c chứa #ffad3a chứa #fff1c6. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: ngọn lửa nhỏ ba tông, phập phồng nhẹ. |

### Đóng băng (vòng quay): Ba mảnh băng nhỏ bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0f2238` `#24508f` `#3d86c8` `#7cc8f0` `#aee4fb` `#d8f3ff` `#ffffff`, màu nhấn `#8fdcff`.

- **Hình:** Dạng vòng quay, đơn giản: ba mảnh băng hình thoi tô cứng hai mặt (mặt sáng trái, mặt tối phải như "Băng 4") bay vòng, đuôi sương xanh băng lõi trắng. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Đuôi xanh băng #7cc8f0 lõi #f6fdff; mảnh băng mặt sáng #d8f3ff, mặt tối #3d86c8, chóp trắng. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: mảnh băng hình thoi hai mặt, xoay nhẹ. |

### Nhiễm độc (vòng quay): Ba bọt độc bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0f3d24` `#1f7034` `#3aae46` `#76da4e` `#b8f46a` `#eeffc8` `#ffffff`, màu nhấn `#9be24a`.

- **Hình:** Dạng vòng quay, đơn giản: ba bọt độc tròn ba tông (như "Độc") bay vòng, đuôi xanh độc lõi xanh chanh. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Đuôi #3aae46 lõi #b8f46a; bọt #3aae46, #76da4e, #b8f46a, chấm #eeffc8. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: bọt độc tròn ba tông, phồng xẹp nhẹ. |

### Tê điện (vòng quay): Ba sao điện bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0b1640` `#1d47d6` `#2f7dff` `#5fc4ff` `#a8e6ff` `#e4f8ff` `#ffffff`, màu nhấn `#7fd8ff`.

- **Hình:** Dạng vòng quay, đơn giản: ba sao điện bốn cánh lõi trắng viền xanh (màu của "Sét 2") bay vòng, đuôi xanh lơ lõi trắng, sao chớp nháy. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Đuôi #5fc4ff lõi #f2fcff; sao lõi #f2fcff, viền #5fc4ff, quầng #7fd8ff. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: sao điện bốn cánh, chớp nháy và đổi cỡ nhanh. |

### Ướt (vòng quay): Ba giọt nước bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#0b2a5c` `#134a98` `#2470d2` `#4ab2f2` `#b4efff` `#e8fdff` `#ffffff`, màu nhấn `#4ab2f2`.

- **Hình:** Dạng vòng quay, đơn giản: ba giọt nước (như quả cầu nước: xanh giữa, mặt sáng, chấm trắng) bay vòng, đầu tròn đi trước, đuôi nước xanh lõi xanh nhạt. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Đuôi #2c8fe0 lõi #b4efff; giọt #4ab2f2, mặt sáng #b4efff, chấm trắng. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: giọt nước tròn hai tông với chấm trắng. |

### Trói gió (vòng quay): Ba dải gió và lá bay vòng quanh thân, lặp liền

Dài 1,60 s, lặp liền (trạng thái bám trên thân, không có va chạm). Dải màu (tối đến sáng): `#1f5f56` `#2a8a7a` `#4fc0a8` `#7fdcc4` `#9ee8d2` `#d8fff2` `#ffffff`, màu nhấn `#4fc0a8`.

- **Hình:** Dạng vòng quay, đơn giản: ba dải gió xanh ngọc lõi trắng (như dải của "Gió C") quay vòng, mỗi dải kéo theo một chiếc lá nhỏ. Ba vật bay vòng quanh eo trên một vòng dẹt, mỗi vật kéo một đuôi thon hai tông dọc theo vòng (to ở đầu, nhọn ở cuối). Nửa vòng phía gần vẽ trước người, nửa phía xa vẽ sau người, nhỏ và nhạt hơn, nên vòng ôm quanh thân.
- **Màu:** Dải #4fc0a8 lõi #effff9; lá hai tông #5f9a3a, #9fd45a. Quầng là chính đuôi làm nhòe. Không viền tối.
- **Nhịp:** Lặp liền 1,6 s (khung cuối nối vào khung đầu, không giật). Ba vật cách đều nhau, quay đúng một vòng mỗi 1,6 s; vòng nghiêng nhấp nhô nhẹ theo vị trí.

| Lớp | Vai | Hoà màu | Sống (s) | Việc của lớp |
|---|---|---|---|---|
| Vòng (sau) (sau mục tiêu) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía sau người, nhỏ và nhạt hơn. |
| Vòng (trước) | Chuyển động | thường | 0,00 đến 1,60 | Phần đuôi và vật đang đi qua phía trước người: chiếc lá nhỏ hai tông ở đầu mỗi dải, lật theo vòng. |

## 4. Code

| File | Nội dung |
|---|---|
| `tools/element_vfx_lab/vfx_engine.js` | `window.VFX`: khung 480 x 480, điểm chân `P`, hàm ease, `rng(seed)` (mulberry32), `noise`, `ramp` (lấy màu theo vị trí trong dải), hình (`glow`, `puff`, `ring`, `taper`, `tongue`, `bolt`, `star`), hạt bắn theo công thức có lực cản và trọng lực (`ball`, `ballVel`) để kéo thời gian tới lui đúng y hệt, méo (`distortRows`, `distortCols`), ba nền, hình nhân, `render`, `shake`. Bộ công cụ hữu cơ (vòng 2): nhiễu gradient `n2`, `fbm` (các bậc xoay để không lộ lưới), `ridge` (nhiễu sống lưng cho gân, sợi, vết nứt), `curl` và `advect` (hạt theo dòng xoáy, trọng lực, lực cản, nền nảy), `field` (trường giá trị trên lưới thưa), `metaballs` (khối cộng mật độ, kéo giãn theo vận tốc, bẹt), `lut` và `paint` (bảng màu theo mật độ, vẽ trường lên khung), `sampleGrid`, `memo` (một trường dùng cho nhiều lớp trong cùng khung), `ribbon` (dải có bề rộng theo nhiễu và đứt quãng), `wobbleLoop` (vòng méo), `lumpy` (hình kín mép lổn nhổn), `texture` (vân vẽ một lần rồi dùng lại), `skew` (cỡ lệch). Bộ vector (vòng 3): `contours` (đường đồng mức bằng marching squares), `chaikin` (cắt góc cho mép mượt), `vshape` (trường thành `Path2D` phẳng, dịch được, bỏ mẩu quá nhỏ, `relax` làm mượt thêm các đỉnh trước khi cắt góc), `vstack` (chồng tông phẳng, mỗi tông cắt trong hình bóng), `vlight` (đổ bóng kiểu cel: dải viền sáng, dải tối, dải sáng trong, bằng cách dịch hình bóng theo hướng sáng) |
| `tools/element_vfx_lab/vfx_elements.js` | `window.VFX_ELEMENTS`: chín nguyên tố, bốn thẻ lửa và sét dựng lại từ ảnh tham khảo và mười thẻ đòn bắn nước (bản 1, bản 2 và cầu lớn), ba thẻ mưa nước, "Sét 2", "Đất 2" và "Đất 3", mỗi cái `{ id, name, title, dur, hit, pal, accent, shape, colour, timing, shake(t), build(seed), layers }` (thêm `loop: true` cho thẻ lặp liền). Khối `WIND` đưa bộ vẽ gió ra `window.VFX_KIT` (`soft`, `drawPiece`, `ringHalf`, `ringAt`, `band`, `leaf` ...); khối `STATUS` ở cuối file dùng nó cho sáu thẻ trạng thái (mục 2.19) |
| `tools/element_vfx_lab/vfx_spread.js` | Mười thẻ đánh lan trên nhóm sáu hình nộm (`multi: true`), dùng lại các thẻ đã duyệt và vòng trạng thái; công thức trong `element-vfx-lab-spread-recipe.md` |
| `tools/element_vfx_lab/vfx_burst_data.js` | `window.VFX_BURST`: hiệu ứng dựng lại (mục 2.8), tạo bằng `export_burst.py`, không sửa tay |
| `tools/element_vfx_lab/export_burst.py` | đổi SVG của `vectorfx.py rebuild smoke-burst` sang `vfx_burst_data.js` |
| `tools/element_vfx_lab/rebuild_burst2.py`, `vfx_burst2_data.js` | bản 2: tách sét, lớp lồng nhau, làm mượt theo thời gian (mục 2.9); dữ liệu tạo bằng script, không sửa tay |
| `tools/element_vfx_lab/rebuild_water_shot.py`, `vfx_water_shot_data.js` | nước té dựng lại từ ảnh đòn bắn nước (mục 2.10); dữ liệu tạo bằng script, không sửa tay |
| `tools/element_vfx_lab/index.html` | trang xem: thẻ, khung, điều khiển, danh sách lớp, ghi chú; thẻ `loop: true` lặp không nghỉ; nút "Nhiều quân" vẽ hiệu ứng trên bảy quân nhỏ lệch nhịp (`render` với `noBg`) |

Mọi thứ tất định: `build(seed)` gieo sẵn mọi số ngẫu nhiên (vị trí hạt, góc, độ dài) một lần, `draw(c, t, S)` chỉ là hàm của thời gian. Nhờ vậy kéo thanh thời gian về sau hay về trước đều cho đúng khung đó.

## 5. Thêm một nguyên tố

1. Viết dải 7 màu tối đến trắng có đổi sắc, một màu nhấn, và ba câu: hình, màu, nhịp.
2. Chọn `dur` (thường 1,6 đến 2,4 s) và `hit` (lúc va chạm).
3. Liệt kê lớp theo vai ở mục 2.2; mỗi lớp có `t: [bắt đầu, kết thúc]`, `blend` (`add`, `normal`, `distort`), `back: true` nếu vẽ sau mục tiêu, và một câu `desc` nói lớp làm việc gì.
4. Đưa mọi số ngẫu nhiên vào `build(seed)`; trong `draw` chỉ đọc trạng thái và `t`. Hình mềm (khói, lửa, chất lỏng, khí) nên là trường (`field`, `metaballs`) qua bảng màu (`lut`, `paint`), không phải chồng hình tròn; hạt đi bằng `advect`. Muốn nét vector thì cắt chính trường đó bằng `vstack` hoặc `vlight` thay cho `paint`.
5. Thêm object vào mảng trong `vfx_elements.js`. Trang tự có thẻ mới.
6. Kiểm tra trên cả ba nền, bật "Cỡ game", và xem từng lớp riêng: lớp nào không đọc được khi đứng riêng thì chưa có việc rõ.
