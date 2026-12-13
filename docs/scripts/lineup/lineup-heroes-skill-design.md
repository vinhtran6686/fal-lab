# Thiết kế skill hero trong clip lưới: khoá tỷ lệ, khoá hướng, để model tự tạo dáng

Quy tắc viết prompt cho skill (đòn đặc biệt) của hero khi nhiều con cùng một clip. Rút ra từ 7 clip của `out/heroes/_lineups/dust_wanderer_five/` (trọng kiếm, một master nhân bản; mẫu cuối cùng được chốt: `prompts/hero-lineup-two-skills-freeform.txt`). Quy trình chung: `lineup-heroes-from-masters.md`; bài học theo từng lần: `lineup-heroes-lessons.md`.

## 1. Khoá tỷ lệ: chặn model tự phóng to
Model hay phóng to thứ đang vung về phía camera: thanh kiếm phình to, vệt xám dày, người to ra khi đánh. Cách chặn đã chạy (clip chốt không còn kiếm phình):
- Một khối riêng "SIZE LOCK" trong prompt: nhân vật và vũ khí giữ đúng cỡ, tỷ lệ, thiết kế như ảnh đầu vào **ở mọi khung**; kiếm không dài ra, to ra, đổi hình khi vung; nhân vật không to ra hay nhỏ đi; luôn là một thanh kiếm sắc nét, **không bao giờ là vệt mờ hay hình quá khổ**.
- Cỡ thật nằm ở ảnh đầu vào, không nằm ở prompt (model bỏ qua phần trăm trong prompt: `lineup-workflow.md` bước 1). Ghép bằng code, mỗi con cao 0,30 khung, chân ở 0,80 chiều cao khung.
- Một thanh kiếm duy nhất: "exactly ONE sword, always in his hands". Câu "kéo mũi kiếm trên đất" làm model sinh thanh kiếm thứ hai cắm đất.
- Chừa chỗ cho đòn: con đứng sát mép phải bị cắt đòn đâm hoặc chém ra phải (lưới 5 con, con ở ô cuối). Khung 1920x1080, hai con cách nhau 2,6 lần chiều cao một con (h), chừa trống bên phải con cuối ít nhất 2h; 480P (832x480) mỗi con vẫn cao khoảng 144 px, đủ cho sprite 120 px @2x.

## 2. Khoá hướng: định nghĩa một lần, dùng từ của màn hình
Viết trong prompt (và giữ nguyên ở mọi con):
- "Left and right are the screen's left and right." Mọi hướng dùng từ của màn hình, không trộn từ của cơ thể.
- Mọi con quay mặt sang **phải màn hình** (nhìn nghiêng, tay cầm kiếm theo phía màn hình) và giữ mặt, mắt nhìn địch suốt clip.
- Địch **không vẽ**, đứng ngay trước con, bên phải màn hình, cao ngang ngực, cách một chiều dài kiếm: mọi đòn đánh có đích, không vung vào không khí.
- Mô tả mỗi hướng bằng cặp điểm trên màn hình ("từ trên-trái xuống dưới-phải"), không viết "trái rồi phải" (model hiểu thành hai nhát ngược nhau). Hướng chung của skill ("quét từ đất lên trời, về phía phải") đủ; không cần nói quỹ đạo từng khung.
- Hai con giống hệt nhau: gọi bằng vị trí (LEFT hero, RIGHT hero), thêm "hai động tác hoàn toàn khác nhau, không bao giờ chạm nhau". Mô tả quá chung cho cả hai con khiến con thứ hai chép con thứ nhất.

## 3. Mô tả động tác: ít, để model tự tạo dáng từ đầu đến cuối
Kết quả 7 lần, theo mức chi tiết của mô tả động tác:

| Mô tả | Điều xảy ra |
|---|---|
| Chuỗi nhịp chi tiết có tư thế cuối ("kéo kiếm sau hông... kết thúc kiếm giơ cao") | Model vẽ **tư thế cuối trước**, rồi quay lại thế chuẩn bị; cung vung bị bỏ, thanh kiếm teleport |
| Từng nhịp bằng hướng trái/phải | Động tác cứng, kiểu "dán pose", thiếu mềm |
| Câu mục đích chung cho cả hai con | Con thứ hai chép con thứ nhất |
| Hai clip riêng, mỗi clip một con | Không tốt hơn; đắt gấp đôi; người dùng loại |
| Boss tay không, ba con giống hệt, mỗi con chỉ một câu ý tưởng (claw sweep, night howl, lunge bite), kèm "sáng tạo tối đa, không đơ" | Cả ba con làm **cùng một màn trình diễn** (thu người, quét tay có vệt trăng khuyết, giơ tay gầm): ý tưởng gần nhau hòa vào nhau; thêm lời kêu gọi sáng tạo không làm chúng khác nhau, chỉ thêm chuyển động liên tục |
| **Chỉ hướng + khoá tỷ lệ + "tự tạo chuyển động như kiếm sĩ thật với kiếm rất nặng, dùng cả thân, chân, tay"** | Chuyển động mềm, có bước chân và xoay người, nhiều đòn khác hướng; người dùng chốt |

Quy tắc:
- Skill chỉ nói **là gì** và **hướng nào** ("quét kiếm từ đất lên trời về phía phải"; "combo vài đòn chém, mỗi đòn một hướng, vào địch bên phải"). Không liệt kê nhịp, không viết tư thế cuối, không viết "ends high / giữ ở trên cao" (model luôn cố tạo pose đó).
- Vật lý chung đủ cho cả clip: lực đi từ chân và hông lên thân, vai, tay, rồi mới tới lưỡi kiếm; kiếm trễ sau tay rồi quật; chân đạp và chôn xuống, gối chịu tải; đà kéo thân thêm một chút rồi lấy thăng bằng; áo, tóc theo sau. Chuyển động phải kết hợp bước chân, hông, thân, hai tay (khi đòn cần).
- Cho phép model "choose the footwork, the body motion and the arcs yourself". Hai lần mô tả chi tiết không đạt thì viết câu mục đích (`lineup-heroes-lessons.md` §3), không thêm chi tiết.
- Vẫn giữ các ràng buộc an toàn: bắt đầu ngay khung đầu, một thanh kiếm, giữ thiết kế, nền magenta cố định, cấm hiệu ứng.

## 4. Sau khi có clip
- Model vẫn vẽ vệt trắng/hồng/xám (trăng khuyết, vệt vung) ở vài khung giữa mỗi đòn dù đã cấm; để model tự sáng tạo thì vệt nhiều hơn. Xoá ở bước tách khung (`scripts/sprite_prep/objects.py`, Frame Tuner); bỏ khung hỏng làm đòn bị nhảy (`docs/pipeline/frame-cut-pipeline-state.md`).
- Chuyển động thật chiếm khoảng 40% đầu clip, phần còn lại là giữ tư thế cuối. Từ một clip như vậy cắt được nhiều pose riêng (chuẩn bị, vung, đón đòn, kết thúc).
- Tách khung khi các con không đứng ở tâm ô đều nhau (lưới 2 con ở §1): cắt cửa sổ quanh từng con bằng `ffmpeg crop` rồi chạy `lineup_split.py --cols 1`.
- Ba con trong một clip (boss tay không, 768P, mỗi con cao 0,27 khung, cách nhau 2,3h): ba động tác khác nhau, cỡ ổn định, không có vệt; nhưng các con bắt đầu lệch nhau (khoảng 0,7 s, 1,3 s, 2 s) dù prompt có "start at the very first moment", nên con ở xa bên phải chỉ còn nửa clip cho chuyển động. Chọn khung theo từng con, không giả định cùng nhịp.
- Các ý tưởng càng gần nhau (quét tay, gầm, vồ: đều có tay móng và há miệng) thì càng dễ hòa vào một động tác. Mỗi con cần một điểm riêng về chuyển động thân (hướng chính của đòn, bước chân hay đứng tại chỗ) ngoài câu ý tưởng; chỉ ý tưởng cộng lời kêu gọi sáng tạo là chưa đủ.
