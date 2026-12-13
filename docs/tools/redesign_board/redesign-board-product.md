# Redesign Board: nhìn như người làm sản phẩm (2026-12-13)

Người dùng mục tiêu: người làm game KHÔNG rành kỹ thuật, dùng điện thoại, muốn tạo hoặc chỉnh nhân vật mà không biết prompt, model, fal.ai, thư mục. Claude là bộ não chính (lên kế hoạch, viết prompt vẽ, kiểm tra); việc nhỏ và lặp nhiều thì giao cho mô hình rẻ.

## 0. Toàn bộ sản phẩm: ba nơi làm việc

| Nơi | Dành cho | Đã có | Cần |
|---|---|---|---|
| **Asset Hub, tab Claude** (máy tính) | tạo nhân vật, chỉnh nhân vật, việc dài: phiên Claude trong Hub, mọi sự kiện hiện trực tiếp, thẻ hỏi (`hub_ask`), thẻ xin phép chi tiền, trần chi phí (`charge.py`) | đủ phần lõi | giao diện đơn giản hơn cho người không rành; luồng "nhân vật mới" dẫn từng bước |
| **Redesign Board** (điện thoại) | xem các bản, so sánh, chọn, gửi yêu cầu sửa | xem nhiều bản, chọn, tiến độ | đường gọi Claude không cần nhắn chat; tạo nhân vật mới |
| **Frame Tuner** (máy tính) | cắt và chọn khung hình | lưới, chọn tự động | xóa vật thể tự động (xem `docs/pipeline/frame-cut-pipeline-state.md`) |

Chuyển giao: Board gửi yêu cầu, Claude (phiên chat hoặc Hub) xử lý và trả ảnh, người dùng chọn trên Board, Claude ghi vào dự án, Frame Tuner dùng bản đã chọn để cắt khung.

**Vị trí của mô hình rẻ**: đặt trong Asset Hub. Hub giữ khóa fal và chạy thường trực nên gọi được theo yêu cầu; người dùng thấy bước "gợi ý" chạy, thấy kết quả, và tự chọn gợi ý nào dùng. Board chỉ hiển thị kết quả đã tính trước. Đã làm cho màn hình Nhân vật mới (`POST /api/llm/ideas`, xem `docs/tools/asset_hub/asset-hub-guide.md`); chưa làm cho gợi ý chỉnh sửa theo ảnh.

## 1. Hành trình hiện tại và chỗ vướng

| Bước | Hôm nay | Vướng của người không rành |
|---|---|---|
| Xem nhân vật | Tab Pose: ảnh chính + dải các bản (v01, v02...) | ổn; chỉ có pose, chưa có master, icon, đạn |
| Nói muốn đổi gì | 6 nút (Làm lại, Xấu thiết kế lại, Sửa chi tiết, Đổi tư thế, Sửa mặt, Sửa vũ khí) + ô chữ + gợi ý | phải tự nghĩ nội dung; đã có gợi ý nhìn ảnh (mục 3) |
| Gửi | Trang ghi yêu cầu vào database | **trang không gọi được Claude**: phải nhắn "xử lý yêu cầu" trong chat. Đây là điểm đau số 1 |
| Theo dõi | Thanh tiến độ + các bước + giờ | đúng, nhưng dừng ở "Đã gửi" cho đến khi người dùng nhắn chat |
| Xem kết quả | Màn hình xem nhiều bản, so sánh A/B, vuốt | ổn |
| Chọn | "Chọn làm bản chính" (có xác nhận), Bỏ, Khôi phục | chọn xong chưa tự ghi vào dự án: Claude còn phải ghi `brief.md` và dọn ảnh |
| Tạo nhân vật mới | **chưa có trên trang**, chỉ trong chat/Hub | người không rành không biết bắt đầu từ đâu |

## 2. Khoảng trống, xếp theo giá trị

1. **Không có đường gọi Claude từ trang.** Cần một trong: (a) bình luận trên artifact đánh thức phiên chat (trang báo `wake: armed`, chưa thử trên máy thật); (b) một worker cục bộ trong Asset Hub đọc hàng đợi (cần máy chạy liên tục); (c) lịch chạy định kỳ (tốn lượt). Chưa chọn.
2. **Tạo nhân vật mới bằng ngôn ngữ thường**: "một nữ cung thủ gió"; trang hỏi 3 câu chọn nhanh (vai trò, màu, cảm giác), Claude viết brief và vẽ 3 ứng viên, người dùng chọn một. Skill `fal-image --creative` đã làm được phần đề xuất; chỉ thiếu giao diện.
3. **Chốt xong là xong**: chọn bản chính phải tự ghi `brief.md`, `history.md`, dọn ảnh không chọn (`source_prune.py`) mà không cần nhắc.
4. **Hiện chi phí và tổng đã tiêu** ngay trên trang (đã có 0,017 USD mỗi ảnh; chưa có tổng ngày/tuần, chưa có trần).
5. Mở rộng loại ảnh: master, icon, đạn, kẻ địch, ảnh khung hình (Frame Tuner).
6. Nhân vật nhiều pose: xem cả bộ (pose A, B, C) cạnh nhau để thấy có đồng bộ không.

## 3. Phân tầng mô hình (đã thử, đo thật)

Nguyên tắc: Claude cho việc phải suy luận và chịu trách nhiệm; mô hình rẻ cho việc nhỏ, nhiều, sai thì không sao vì người dùng tự chọn.

| Việc | Model | Ghi chú |
|---|---|---|
| Lên kế hoạch, viết prompt vẽ cuối, kiểm tra ảnh, viết brief, sửa code, xử lý yêu cầu | Claude (chính) | không đổi |
| Gợi ý chỉnh theo ảnh, viết lại ghi chú người dùng cho rõ, mô tả ảnh bằng lời thường | mô hình rẻ qua `fal-ai/any-llm/vision` (`scripts/llm_assist.py`) | mặc định `google/gemini-3.1-flash-lite` |
| Vẽ ảnh | `gpt-image-2` chất lượng low qua fal.ai | ~0,017 USD/ảnh, không đổi |

Đo thật trên pose gale_archer (cùng ảnh, cùng yêu cầu, 1 lần chạy mỗi model; chi phí ước tính theo số token và bảng giá nhà cung cấp, không phải hóa đơn fal):

| Model (đều có ảnh vào) | Thời gian | Chi phí ước tính | Chất lượng gợi ý |
|---|---|---|---|
| `google/gemini-3.1-flash-lite` | 4,2 s | ~0,0003 | tốt nhất: cụ thể, dễ hiểu (chọn mặc định) |
| `google/gemini-2.5-flash` | 4,1 s | ~0,0005 | tương đương, đắt hơn một chút |
| `google/gemini-2.5-flash-lite` | 3,6 s | ~0,0001 | được, hơi chung chung; rẻ nhất khá |
| `qwen/qwen3-vl-30b-a3b-instruct` | 5,8 s | ~0,0002 | được, câu chữ vụng hơn |
| `meta-llama/llama-4-scout` | 4,0 s | ~0,00005 | ngắn, ít cụ thể |

30 pose chạy một lượt: 0,0105 USD (ước tính), trung bình 4 s mỗi pose. Danh sách model fal chấp nhận do máy chủ trả về khi gọi sai tên (không có `llama-3.2-3b`; có thêm `gpt-5-mini`, `grok-4-fast`, `kimi-k2.5`, các `qwen3-vl`, `claude-haiku-5.5`). Lưu ý: bảng này chạy qua `llm_assist.py` (một lần chạy hàng loạt, tổng ~0,0125 USD, đã ghi vào `out/costs.csv`). Chưa so chất lượng với Claude trên cùng ảnh; nên làm trước khi tin hoàn toàn.

Trang đăng gợi ý đã tính trước vào `suggest.json` (đọc tức thì, không tốn lượt Claude, không cần worker). Nút "Gợi ý sâu (Claude)" vẫn còn, ghi rõ là tốn hơn. Khi có bản mới, chạy lại `llm_assist.py suggest` cho pose đó (3-4 s, ~0,0003 USD) rồi ghi vào bộ sưu tập `suggest` trong database; trang đọc bộ này để ghi đè.

Giới hạn đã biết: `suggest.json` tính theo ảnh v01 của từng pose, nên sau "Làm lại từ bản này" trên v02/v03 gợi ý vẫn là của v01 (cần chạy lại cho bản mới). Giới hạn của kiến trúc: trang artifact không giữ khóa fal, nên mô hình rẻ chỉ chạy được ở nơi có khóa (phiên Claude Code, Asset Hub), không chạy được thẳng từ nút bấm trên điện thoại. Muốn gợi ý theo yêu cầu tức thì thì cần Asset Hub chạy thường trực.

## 4. Kế hoạch đề xuất

1. (xong) Xem nhiều bản + so sánh + chọn bản chính; tiến độ chi tiết; gợi ý rẻ theo ảnh.
2. Thử đường gọi Claude từ trang bằng bình luận (không tốn gì); nếu chạy trên điện thoại thì bỏ cảnh báo "chờ nhắn chat".
3. Chốt bản chính tự ghi dự án (mục 2.3).
4. (xong, trong Asset Hub) Màn "Nhân vật mới" bằng tiếng thường với gợi ý ý tưởng (mục 2.2).
5. Hiện tổng chi phí và trần ngày.
6. So chất lượng gợi ý rẻ với Claude trên 10 pose; nếu kém thì thêm bước "Claude duyệt" chỉ cho gợi ý người dùng bấm gửi.

Câu hỏi để người dùng quyết: có chạy Asset Hub thường trực (mở đường gọi tức thì) hay chấp nhận nhắn chat; trần chi phí mỗi ngày mong muốn.
