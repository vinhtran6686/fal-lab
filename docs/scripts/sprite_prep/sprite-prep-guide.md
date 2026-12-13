# sprite_prep: từ clip động tác đến sheet sprite (tách, dọn, chọn khung, xuất)

Thư viện và lệnh dòng lệnh đứng sau trang Frame Tuner (`tools/frame_tuner/`, cách dùng trang: `docs/tools/frame_tuner/frame-tuner-guide.md`). Trang và lệnh dùng chung code và chung file. Không gọi model, không tốn tiền.

## Lệnh
```
python scripts/sprite_prep/prep.py list                                     workspace và bảng trạng thái
python scripts/sprite_prep/prep.py split <ws> [clip ...] [--hero H]         tách mọi khung của clip (cache .work/)
python scripts/sprite_prep/prep.py flags <ws> <clip> <hero>                 khung nghi ngờ
python scripts/sprite_prep/prep.py fit <ws> <hero>                          canvas mà mọi động tác đã chọn khung cần
python scripts/sprite_prep/prep.py export <ws> <hero> [action ...] [--asset DIR]   xuất sheet (DIR: xuất thử vào chỗ khác)
```
`<ws>` là thư mục workspace, ví dụ `out/heroes/_lineups/heroic_ref_five`.

## File trong workspace
| File | Vào git | Nội dung |
|---|---|---|
| `sprite_prep.json` | có | lưới (`cols`, `rows`, `x_margin`, `pad`, `gap`), hero (asset, tier, `cell` @1x, `body_2x`, `shadow`), clip (đường dẫn, hero có trong clip), động tác của từng hero (`sheet`, `takes`, `pick`, `loop`) |
| `prep/<hero>/<clip>.edits.json` | có | dọn khung không phá ảnh: `denoise` (mảnh lẻ, viền hồng, vệt chém; `despill` khử ám tím của nền magenta theo kênh màu, `sharpen` làm nét) + `ops` theo **số khung gốc** của clip (24 fps): `brush`, `lasso`, `piece` (erase / keep / restore) |
| `prep/<hero>/<action>.seq.json` | có | chuỗi khung: các đoạn (clip, khung gốc giữ, ms mỗi khung, dx, dy), khung va chạm, lặp vòng |
| `.work/prep/<clip>/<hero>/raw/fNNN.png` | không | mọi khung đã cắt, xóa nền, neo chân; `info.json` (cửa sổ, neo, vùng cắt, chiều cao thân) |
| `.work/prep/<clip>/<hero>/edited/` | không | ảnh đã áp thao tác (cache theo mã của thao tác) |
Workspace một asset (`out/<class>/<id>/` có clip trong `source/video/`) không cần `sprite_prep.json`: cấu hình tự dựng từ tên clip (lưới 1 × 1; động tác = tên clip bỏ `_tNN`, sheet = phần tới `_side`), lưu ra file khi đổi thiết lập trên trang; sửa tên sheet trong file đó nếu cần.

## Các bước và quy tắc
1. **Tách** (`split.py`): cắt ô cố định như `scripts/lineup/lineup_split.py` (dùng lại hàm xóa nền và giữ thân chính của nó), nhưng giữ **mọi** khung và neo theo **bàn chân** (8% dưới cùng của hình khung 0), không theo tâm cả hình, nên vũ khí dài không kéo lệch tâm. Mọi clip của lưới bắt đầu từ cùng ảnh lưới nên mỗi hero có cùng phép dịch ở mọi take: ghép đoạn từ hai take gần như không lệch. Đổi thông số lưới thì tách lại (thao tác cũ sẽ trỏ sai điểm ảnh; trang báo khi gặp).
2. **Dọn** (`edits.py`): ảnh gốc → khử nhiễu → các thao tác theo thứ tự.
   - `denoise.despill: 12`: chỗ min(R, B) vượt G quá 12 thì kéo R và B xuống phần vượt (viền tím hồng tối còn lại của nền magenta thành trung tính;
     vải tím xám R ≈ G < B không bị đụng); điểm viền sát nền trong suốt mà ám tím mạnh giảm nửa độ đục. `bright pink` cũ (`pink`) chỉ bắt hồng sáng.
   - `denoise.sharpen: 0.8`: unsharp mask (bán kính 1 px) trên màu, điểm trong suốt lấy màu của điểm thấy được gần nhất nên viền không bị quầng tối.
   - Thao tác `lasso` / `brush` chế độ `erase_tint`: chỉ xoá các điểm tối ngả tím hoặc ngả xanh (độ sáng < 110) hoặc gần đen (< 50) trong vùng,
     cho vật của hero bên cạnh lọt sang ô (mũi tên của ash_ranger trong `skill2_t01` của pale_seraph, khung 48-51); màu của hero giữ nguyên.
     Phần chắc chắn nằm ngoài người thì dùng `erase` thường.
   - `enhance_x2(rgba)` (hàm, không phải khoá edits): phóng ×2 Lanczos → hai lần lọc song phương giữ viền (làm phẳng vệt nén thành mảng màu phẳng) →
     làm nét (bán kính 1,6) → tăng tương phản độ đục (70-190 → 0-255) cho viền gọn. Miễn phí, nhanh; không thêm chi tiết thật (muốn chi tiết thật thì
     cần clip có nhân vật to hơn). Dùng qua `gen-lightning --onto ... --enhance`. "Khôi phục" lấy lại điểm ảnh của ảnh gốc đã khử nhiễu. Một cách làm duy nhất (Python), trang chỉ gửi thao tác.
3. **Cờ** (`analyze.py`): chạm mép, hồng (nhiều hơn khung 0 ít nhất max(40, số của khung 0) điểm), diện tích > 1,35 × trung vị (vệt chém, hiệu ứng), nhiều mảnh ≥ 30 px. Vòng lặp: chấm chỗ nối cuối → đầu so với bước thường, gợi ý điểm cắt.
4. **Xuất** (`export.py`): mỗi hero MỘT hệ số thu phóng `body_2x / body_px` (chiều cao đứng trong clip, đo ở khung 0) cho mọi động tác, vì `video_to_sheet.py` không tự đưa về chiều cao đích. Rồi dựng một set tạm và gọi `video_to_sheet.py --cell <cell>` (thêm `--no-shadow` khi `shadow` tắt). Lần xuất đầu của asset chốt canvas và diện tích thân: `fit()` đo trước mọi động tác; `export_order()` xuất động tác một lần (attack trước) rồi mới tới vòng lặp. `meta.json` của asset ghi `prep` (workspace, động tác, chuỗi, clip, hệ số).

## Đã kiểm
- Tách `attack_t01` (5 hero × 107 khung): ~40 s; `skill3_knight_ash_t03` (2 hero): ~14 s.
- Xuất `cinder_maul` attack vào một bản sao asset: canvas 220 × 196, thân 168 px @2x, chân đúng chỗ, bóng có.
- Trang (Playwright, server chạy từ `tools/frame_tuner/` như .bat): tạo chuỗi, xóa mảnh, cọ xóa, tải lại vẫn còn thao tác; chọn khung bằng bấm đúp và K, khung va chạm H, lặp vòng, tải lại rồi đọc file `.seq.json` đúng; xuất vào đường dẫn tương đối (tính từ gốc repo); chặn ghi đè sheet không phải của workspace (HTTP 409, trang hỏi lại); không lỗi console.
- `meta.json` sau khi xuất: giữ `source` tương đối của clip trong asset (để `source_prune.py` giữ clip), chỉ đổi đường dẫn tuyệt đối của clip lưới thành đường dẫn trong repo; `video.set` ghi là set tạm; `prep` ghi workspace, chuỗi, clip, hệ số. Lần xuất đầu ghi `body_px` của hero vào `sprite_prep.json` để hệ số không trôi.
- Trang cũ của holy_commander qua server mới: `apply_recipe.py attack` ra đúng từng điểm ảnh (18/18 khung @2x và @1x) so với bản trong repo.


## Cờ khung và chọn khung tự động (2026-12-13)
**Cờ** (`analyze.clip_flags`, `prep.py flags`): mỗi khung được tách thành THÂN (mảnh liền chồng lên thân khung trước; khung 0 lấy mảnh lớn nhất) và VẬT LẠ (mọi mảnh ≥ 30 px khác: vệt chém, mũi tên, vật của ô bên cạnh). Cờ đo theo các khung lân cận chứ không theo khung 0 hay trung vị cả clip: `edge` chạm mép ô; `foreign` vật lạ ≥ 12% thân và ≥ 80 px; `jump` thân đổi diện tích > 30% so với khung trước; `spike` diện tích > 1,35 × trung vị 12 khung lân cận; `pink` màu hồng hơn trung vị lân cận; `empty`. Đo trên `heroic_ref_five`: ash_ranger death báo 6/107 khung (cũ: gần mọi khung 0-29), cinder_maul attack báo đúng 23-25 là khung tay đã bỏ. Chưa bắt được vệt chém dính liền thân (cần xoá vật thể, mục 3 của `docs/pipeline/frame-cut-pipeline-state.md`).

**`prep.py autoseq <ws> <hero> <action> [--clip C] [--write]`** (cũng là nút *Tự chọn khung* và `GET /api/prep/autoseq`): `analyze.auto_seq`. Chuyển động đo trên THÂN (hiệu ứng model vẽ không tính). Động tác một lần: bỏ đầu và đuôi đứng yên, giữ khung đầu và cuối, lấy N khung cách đều theo lượng chuyển động, chỉ trong các khung không bị cờ (khung bị cờ nằm trong đoạn chuyển động được ghi chú để dọn), khung va chạm = khung sau thay đổi lớn nhất (attack, shoot, skill). Run / walk: tìm chu kỳ NGẮN NHẤT còn khép vòng (khung cuối sau chu kỳ giống khung đầu), báo khi không có vòng. Nhịp (số khung, tổng ms) theo `fal-image/classes/hero.md` §6 (run 6 khung 0,2 s, attack và shoot 22 khung 0,75 s, death 9 khung 0,3 s, còn lại 30 khung 1 s); ms chia theo pha: khung va chạm ×2,5, khung cuối ×3 (giữ tư thế cuối). Ghi ra seq.json để sửa tiếp; không thay cho mắt người (xem lưới và bản xem trước).
