# Tách frame, chọn khung, xoá vật thể: hiện trạng và chỗ còn yếu

Quy trình đi qua ba công cụ: `scripts/sprite_prep/` (tách, cờ, xuất; doc `docs/scripts/sprite_prep/sprite-prep-guide.md`), Frame Tuner (tab của Asset Hub; doc `docs/tools/frame_tuner/frame-tuner-guide.md`) và trình sửa khung của Asset Hub (`docs/tools/asset_hub/asset-hub-guide.md`, "Sửa từng khung"). Doc này ghi những gì đang chạy và những chỗ người dùng đánh giá là cần cải thiện nhiều (2026-12-13), kèm số đo, để một phiên mới (máy khác, Claude app) bắt đầu từ đây.

## 1. Luồng hiện tại

| Bước | Công cụ | Kết quả |
|---|---|---|
| Tách | `python scripts/sprite_prep/prep.py split <ws> <clip ...>` hoặc Frame Tuner tab Take | mọi khung gốc (24 fps) đã xoá nền, neo theo chân, vào `<ws>/.work/prep/<clip>/<hero>/raw/` (git bỏ qua: máy khác phải tách lại, cần ffmpeg) |
| Cờ | `analyze.clip_flags` | mỗi khung: `edge` (chạm mép ô), `pink` (hồng hơn khung 0), `spike` (diện tích > 1,35 × trung vị), `pieces` (nhiều mảnh rời) |
| Dọn | Frame Tuner tab Dọn khung | cọ xoá, lasso xoá, bấm xoá mảnh, chỉ giữ mảnh, cọ khôi phục, chép thao tác sang N khung sau, khử nhiễu cả clip; lưu không phá ảnh vào `prep/<hero>/<clip>.edits.json` |
| Chọn | Frame Tuner tab Chọn khung, hoặc viết tay `prep/<hero>/<action>.seq.json` | đoạn (clip, khung giữ, ms mỗi khung, dx, dy), khung va chạm, lặp vòng |
| Xuất | `prep.py export <ws> <hero> <action ...>` hoặc tab Xuất | `out/<class>/<id>/frames/<sheet>/` qua `video_to_sheet.py`; lần xuất đầu chốt canvas và cỡ thân |
| Sửa sau xuất | trình sửa khung của Hub | chỉ cho sheet KHÔNG xuất từ sprite_prep (sheet sprite_prep phải sửa trong Frame Tuner rồi xuất lại) |

Giao diện (2026-12-13): Frame Tuner chỉ còn hai tab, **Khung** (lưới mọi khung + xem trước + sửa khung đang chọn trên một màn hình) và **Xuất**; chi tiết trong `docs/tools/frame_tuner/frame-tuner-guide.md`. Đã làm cùng ngày: cờ theo khung lân cận có chia thân / vật lạ (mục 3.2) và `prep.py autoseq` / nút *Tự chọn khung* (mục 3.1, 3.5, 3.6 một phần: nhịp theo pha); đo và cách dùng ở `docs/scripts/sprite_prep/sprite-prep-guide.md`. Chưa làm: xoá vật thể tự động (3.3), gộp hai nơi sửa (3.4), thay khung bỏ bằng khung đã sửa (3.5).

## 2. Lần chạy làm mẫu: lưới `heroic_ref_five`, 2026-12-13

15 sheet (run, attack hoặc shoot, death × ash_ranger, cinder_maul, pale_seraph, red_axe, magma_giant) được chọn khung **bằng script viết tay**, không qua giao diện: run = một chu kỳ tìm bằng độ khác ảnh nhỏ nhất giữa khung đầu và cuối, lấy 1 trong 3 khung; attack = bỏ các khung có cờ `spike` / `pink` quanh cú đánh; death = bỏ khung 5-14 (lửa do model vẽ). Mọi khung 67 ms. Các dòng manifest của 15 sheet đang ⏳.

Những gì nhìn thấy sau khi xuất (ảnh tổng hợp ở cỡ game):

| Vấn đề | Ở đâu | Số đo / dấu hiệu |
|---|---|---|
| Vệt chém trắng do model vẽ còn sót | cinder_maul attack khung 10, red_axe attack khung 12 | khung bị bỏ có diện tích 1,47-1,92 × trung vị (cinder 23-26), 1,29-1,69 (red 59-62); khung sát đó vẫn còn mẩu vệt |
| Vật thể do model thêm | ash_ranger shoot khung khoảng 7-16 | mũi tên trên dây cung (prompt đã cấm, model vẫn vẽ) |
| Vật của ô bên cạnh lọt sang | red_axe death khung 32 trở đi (cán rìu thò ra ngoài ô), magma_giant attack khoảng khung 68-72 (mũi tên của ash_ranger) | cờ `edge` ở mọi khung từ 32 của red_axe và magma death |
| Hiệu ứng do model vẽ trong clip chết | mọi hero, khung 5-14 của `death_t01` | diện tích 2-5 × trung vị; bỏ cả đoạn làm cú ngã bị hụt nhịp |
| Vòng lặp không có | magma_giant run | độ khác chỗ nối 0,076 (bốn hero kia 0,010-0,024); clip chỉ lắc tại chỗ, quay mặt ra trước |
| Nhịp chậm hơn mẫu | cả 15 sheet | 67 ms mỗi khung: death khoảng 1 s (mẫu `hero.md` §6 khoảng 0,3 s), run 7 khung khoảng 0,47 s (mẫu 0,2 s), attack 1,1-1,3 s (mẫu 0,75 s) |
| Cờ báo nhầm | ash_ranger death | `spike` ở gần như mọi khung 0-29 (cây cung dài làm diện tích lớn ngay từ khung 0), nên cờ không còn giúp lọc |
| Khung đứng yên lặp | ash, pale, magma attack | `motion_check.py` báo FROZEN ở 2-3 chỗ nối |

## 3. Chỗ còn yếu (chưa có lời giải trong code)

1. **Chọn khung tự động**: chưa có. Mỗi động tác đang cần người (hoặc Claude viết script) chọn tay. Thiếu: tìm đoạn có chuyển động thật (bỏ đầu clip đứng yên và đuôi quay về tư thế nghỉ), chọn khung va chạm, nhịp theo bảng mẫu của `classes/<class>.md` §6, tìm chu kỳ lặp và báo khi không có.
2. **Cờ chưa đủ tin**: ngưỡng so với khung 0 và trung vị bị lệch khi khung 0 đã có vật lớn (cung, khiên) hoặc khi nhân vật đổi dáng nhiều (ngã nằm). Cần cờ so với khung lân cận, và phân biệt "vật lạ" (vệt chém, mũi tên, hiệu ứng) với thân.
3. **Xoá vật thể**: đang làm tay từng khung (cọ, lasso, mảnh). Thiếu: xoá theo màu hoặc vùng trên nhiều khung cùng lúc, bám theo vật khi nó di chuyển giữa các khung, và tự cắt phần của ô bên cạnh lọt vào ô (lưới nhiều nhân vật).
4. **Hai nơi sửa khung không thông nhau**: sheet sprite_prep chỉ sửa được trong Frame Tuner (sửa ở Hub sẽ mất khi xuất lại); sheet khác chỉ sửa được trong Hub. Người dùng phải nhớ sheet nào thuộc đường nào.
5. **Bỏ khung làm hụt chuyển động**: bỏ đoạn có vệt chém hoặc lửa làm cú đánh, cú ngã bị nhảy (motion_check báo SPIKE ở chỗ nối). Thiếu: thay khung bị bỏ bằng khung sửa (xoá vật) thay vì bỏ hẳn.
6. **Thời gian mỗi khung đều nhau**: chưa có nhịp theo pha (nhanh ở cú đánh, giữ ở tư thế cuối).

## 4. Tiếp tục từ máy khác (Claude app, phiên trên cloud)

- Repo trên GitHub là đủ để đọc, sửa code và doc, commit, push. Asset Hub, Frame Tuner, Rig Studio là server cục bộ: không mở được từ điện thoại; muốn xem kết quả trên điện thoại thì xuất ảnh hoặc gif rồi xem trong chat.
- `.work/` (khung đã tách, file tạm) không có trong git: trên máy khác chạy lại `prep.py split` (cần ffmpeg) trước khi chọn hoặc xuất.
- Không có `FAL_KEY` thì mọi việc trả phí dừng; có (biến môi trường của phiên cloud) thì quy tắc chi phí trong `CLAUDE.md` vẫn áp dụng.
- Memory của Claude nằm trên máy cục bộ, không đi theo repo. Những quy tắc người dùng đã chốt mà một phiên mới cần biết:
  - Một phiên một bước xong: cắt bản gốc ngay trong phiên, xoá take và ảnh không duyệt, không giữ "để chọn sau".
  - Clip: mô tả từng clip để duyệt, tạo hết, rồi mới cắt khung một lần ở cuối.
  - Ảnh pha của skill: `pose_skill_<tên>_p1/p2/p3_vNN`.
  - `lib-fx/` là kho fx chung; xem fx riêng, không gắn nhân vật.
  - Thử nghiệm "không tốn tiền" trong phiên Claude của Asset Hub: hạ ngưỡng mỗi lệnh về 0 trước, vì ảnh low (khoảng 0,014 USD) dưới ngưỡng 0,05 USD tự chạy không hỏi.
- Việc còn mở trong repo (2026-12-13): 15 sheet của lưới ở §2 đang ⏳; `out/heroes/gale_archer/` là nhân vật sinh ra từ lần thử tab Claude (4 ảnh, 0,0568 USD), người dùng chưa quyết giữ hay xoá; magma_giant skill1 có chuỗi khung và thao tác dọn đang làm dở (`out/heroes/_lineups/heroic_ref_five/prep/magma_giant/skill1*`).


## Cập nhật 2026-12-13 (tối): xóa vật thể tự động, bản đầu

`scripts/sprite_prep/objects.py <thư mục khung> [--apply]` xóa phần mô hình tự vẽ thêm: (1) mảnh rời nhạt màu (vệt trăng khuyết trắng, tia sáng), (2) mảnh rất nhỏ, (3) mảng trắng/xám trung tính lớn (từ 60 px) dù dính vào thân, vì vệt chém hay chạm vào tay hoặc vũ khí nên nối liền với thân. Mảnh rời CÓ màu (đầu chùy vung xa) được giữ. Bản gốc lưu ở `<thư mục>.orig`. Thử trên `out/heroes/briar_warden` clip attack: 6 khung vệt trắng được xóa sạch, đầu chùy còn nguyên; clip skill gần như không đổi (1 px). Giới hạn: chỉ xử lý vệt trắng/xám; vệt có màu (lửa, điện) và hiệu ứng dính vào thân mà màu giống thân chưa xử lý được. Chưa nối vào Frame Tuner (mới chạy từ dòng lệnh trên thư mục khung của clip đã hoàn thiện, trước `video_to_sheet.py`).

Cảnh báo: quy tắc màu trung tính của `objects.py` tự tắt khi khung đầu có mảng trắng/xám lớn (pale_seraph, holy_commander, giáp thép); lúc đó chỉ xóa mảnh rời. Vẫn nên xem lại kết quả.
