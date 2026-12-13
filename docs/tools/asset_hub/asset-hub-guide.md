# Asset Hub: xem toàn bộ asset của repo

Trang web chạy trên máy (`tools/asset_hub/`), đọc thẳng repo. Hub cho biết mỗi nhân vật **cần có gì, đã có gì, còn thiếu gì**, và cho xem mọi effect trong `lib-fx/`. Không gọi API trả phí.

```
npm start            chọn 1 (hoặc npm run hub)  ->  http://127.0.0.1:8766/
python tools/asset_hub/server.py [--port 8766] [--no-browser]
python tools/asset_hub/scan.py               bảng tóm tắt trên dòng lệnh (số liệu giống scripts/asset_status.py)
python tools/asset_hub/scan.py heroes/surya  toàn bộ slot của một nhân vật, dạng JSON
```

## Tab Nhân vật

- **Thẻ**: mỗi nhân vật một thẻ gồm ảnh master, class, role, tier, thanh tiến độ và các bước tiếp theo. ☆ ghim nhân vật lên đầu danh sách (lưu trong `out/.work/asset_hub.json`). Chip lọc theo class, ô tìm theo id hoặc tên skill.
- **⏳ Chờ duyệt**: mọi slot đang ⏳ của mọi nhân vật trong một danh sách, mỗi dòng có ✅ Duyệt / ❌ Trả lại / Xem, và nút "Duyệt tất cả".
- **Ma trận**: mỗi hàng một nhân vật, mỗi cột một slot chuẩn. Ô "di chuyển" lấy run, walk hoặc fly; ô "đánh" lấy attack hoặc shoot. Ô "idle" lấy `idle_side`; nếu không có thì lấy master, vì khung chuẩn ghi idle = master (1 hình). Cột skill ghi số skill xong trên tổng số skill: một skill tính là xong khi có ít nhất một animation `skill_<tên>...` xong, kể cả các bản puppet hay charge. "chưa chọn" nghĩa là nhân vật chưa có skill nào. `–` nghĩa là class hoặc role đó không cần slot này.
- **Trang một nhân vật**: các slot chia nhóm Ảnh tĩnh, Animation, VFX của nhân vật và Khác. Bấm vào slot có file để mở trình xem:
  - Khung hình: play/pause, xem từng hình (phím ← →, Space), kéo thanh tua, đổi fps, đổi cỡ (vừa khung, 0.5× = cỡ game với khung @2x, 1×, 2×, 3×), đổi nền (ô cờ, tối, sáng, cỏ, magenta), xem các gif có trong thư mục.
  - Ảnh nhiều pha (`_p1`, `_p2`, `_p3`) hiện cạnh nhau. Clip chưa cắt khung phát như video.
  - **Trạng thái** (khung bên phải): ✅ Duyệt / ❌ Trả lại / ⏭ Để sau / ⏳ Chờ duyệt ghi thẳng vào `brief.md` (phím A duyệt, R trả lại), có nút Hoàn tác. Slot chưa có dòng trong manifest có "Ghi là xong" / "Ghi là để sau" (thêm dòng cuối bảng). Đầu trang nhân vật có "Duyệt tất cả ⏳".
  - **✎ Sửa khung** (sheet trong `frames/<sheet>/`): xem mục "Sửa từng khung" bên dưới.
  - **✨ Ghép VFX**: xem mục "Ghép VFX lên nhân vật" bên dưới.
- **Ô trống** (slot chưa có file): bấm vào mở bảng "Làm slot này": cách làm, chi phí dự kiến, các đường 0 USD có sẵn (cắt từ clip trong Frame Tuner, ghép VFX cho slot `fx_*`, mở Rig Studio cho slot Puppet Kit) và một yêu cầu soạn sẵn để dán vào Claude Code (skill `/fal-image` hoặc `/video-sprite`, id, slot, role, số liệu mẫu của §6, chi phí). **Hub không bao giờ gọi API trả phí**: ảnh và clip trả phí phải đi qua skill (preflight, lint, báo giá và chờ đồng ý).
  - **✎ Chỉnh trong Frame Tuner** (slot có nhãn `FT`): slot cắt từ clip (clip của chính nhân vật trong `source/video/`, hoặc clip của một lưới có `sprite_prep.json` chứa nhân vật này) mở tab **Frame Tuner** của Hub ở đúng workspace, nhân vật và động tác. Slot đã có khung mở tab Dọn khung (tẩy từng khung, khử nhiễu), slot chưa có khung mở tab Take để cắt. Bấm thẳng vào ô trống có dòng "bấm để cắt trong Frame Tuner" cũng mở như vậy. Hub tự chạy server của Frame Tuner (cổng 8767) lần đầu mở tab và chuyển mọi yêu cầu `/tuner/*` tới nó; tắt Hub thì Frame Tuner cũng tắt. Ánh xạ sheet → workspace / động tác lấy từ `scripts/sprite_prep/workspace.py` (`Workspace.discover()`), không tự đoán tên. Sheet dựng bằng Puppet Kit, ảnh tĩnh và fx không chỉnh trong Frame Tuner.

### Trạng thái của một slot

| Nhãn | Nghĩa |
|---|---|
| Xong | manifest ghi ✅ |
| Chờ duyệt | manifest ghi ⏳ |
| Chưa làm | manifest ghi ❌, hoặc slot chuẩn không có dòng nào trong manifest và không có file. Ô trống ghi cách làm (skill hoặc công cụ) và số liệu mẫu |
| Để sau | manifest ghi ⏭, hoặc dòng của khung chuẩn ghi ⏭ / later (ví dụ `thorn_side` của enemy). Có thể ẩn bằng ô "ẩn mục để sau" |
| Có file, chưa ghi manifest | tìm thấy file trên đĩa nhưng manifest không có dòng nào cho nó |
| `!` | manifest ghi xong nhưng Hub không tìm thấy file |

### Slot lấy từ đâu

Hub không giữ danh sách riêng. Mỗi lần mở trang, nó ghép ba nguồn:

1. **Khung chuẩn của class**: bảng §6 trong `.claude/skills/fal-image/classes/<class>.md`. Class đọc từ dòng `Class:` của `brief.md`; nếu không có thì đoán theo thư mục (`heroes` → hero). Dòng dành riêng cho một role (melee, ranged) chỉ hiện khi `brief.md` ghi role đó. Nếu chưa ghi role thì hiện cả melee lẫn ranged. Dòng `<name>` được nhân ra cho từng skill, tên skill lấy từ manifest, từ ảnh `pose_skill_*` và từ sheet `skill_*`. Muốn đổi khung chuẩn thì sửa bảng §6, Hub tự theo.
2. **Manifest** trong `brief.md` (mục `## Asset manifest`), đọc bằng `read_manifest` của `scripts/asset_status.py`. Các dòng không có trong khung chuẩn (`idle_side`, `attack_diag_side`, `rig`...) cũng hiện thành slot. Hai dòng cùng tên (`skill_crescent_side` và `skill_crescent_side (có fx)`) thành hai slot riêng, mỗi slot giữ trạng thái của dòng mình. Slot skill của khung chuẩn bị bỏ khi một slot khác đã có cho skill đó (ví dụ manifest ghi `skill_sweep` thì không hiện thêm `skill_sweep_side` trống).
3. **Đĩa**:
   - `source/design/<slot>_vNN.png`: lấy bản mới nhất, mỗi pha một bản.
   - `frames/<slot>/`: lấy `preview.gif` hoặc gif khác, khung trong `frames/@2x`, `@1x` hoặc `frames/`, và `sheet.png`.
   - FX: `frames/fx/<tên>/` và `source/vfx/<tên>/design/`.
   - Clip: theo đường dẫn ghi trong cột ghi chú của manifest, hoặc `source/video/<slot>_*.mp4`.
   - Sheet không thuộc slot nào: nếu tên dạng `X_<biến thể>_side` thì gắn vào slot `X_side` như một bản khác (ví dụ `levelup_puppet_side`), còn lại hiện thành slot riêng.

`fps` lấy từ `meta.json` (`states.<sheet>.fps`) của nhân vật. Không có thì dùng 15.

Thư mục bắt đầu bằng `_` (`_lineups`, `_trash`) không được tính là nhân vật. Thư mục nhân vật chưa có `brief.md` vẫn hiện, kèm dòng báo, để bạn xoá được.

## Đổi trạng thái trong manifest

`tools/asset_hub/manifest.py`. Mỗi lần đổi chỉ sửa chữ trong ô Trạng thái của đúng dòng đó (số dòng và nội dung dòng lấy từ `read_manifest` của `scripts/asset_status.py`); nếu dòng đã khác lúc trang tải (một phiên Claude vừa sửa brief) thì từ chối, tải lại trang rồi làm lại. Chữ mới: dấu (✅ ❌ ⏭ ⏳) + phần còn lại của ô cũ (bỏ cụm "chờ … duyệt" khi duyệt hoặc trả lại) + "(duyệt <ngày>)". Mỗi lần đổi ghi một dòng vào `history.md` dưới tiêu đề `## <ngày>: Asset Hub`. Giữ nguyên kiểu xuống dòng (CRLF/LF) của file.

```
python tools/asset_hub/manifest.py approve-all [--note TEXT] [--apply]   mọi dòng ⏳ của mọi nhân vật -> ✅ (không --apply = chạy thử)
```

## Sửa từng khung

Tab **✎ Sửa khung** của một sheet (`tools/asset_hub/sheet_edit.py`):

- Cọ tẩy (B), lasso tẩy (L), cỡ cọ ([ ]), hiện mờ khung trước (onion), hoàn tác (Ctrl+Z), chuyển khung (← →, hoặc bấm dải khung bên dưới), đánh dấu xoá khung (D).
- **Lưu**: ghi đè khung `@2x` đã sửa, dựng lại `@1x` (thu ½, LANCZOS), `sheet.png` (dải ngang) và `preview.gif` (nền 200,200,190) giống `video_to_sheet.py`. Khung bị xoá thì các khung sau được đánh số lại, `meta.json` cập nhật `frames` và dịch `hit_frame` (xoá đúng khung hit thì bỏ hit).
- Lần lưu đầu chép bản gốc (thư mục sheet + mục `states` trong `meta.json`) vào `<asset>/.work/hub_edits/<sheet>/`; nút **Khôi phục bản gốc** trả lại.
- Chỗ sửa ở đây là sửa trên kết quả: dựng lại sheet đó (`puppet.py render`, `video_to_sheet.py`, `apply_recipe.py`) sẽ ghi đè và mất chỗ sửa. Sửa ở Hub sau bước dựng cuối cùng, hoặc sửa ở nguồn (rig, clip) rồi dựng lại.
- Không dùng cho:
  - sheet xuất từ Frame Tuner (`meta.json` `states.<sheet>.prep` có giá trị): lần xuất sau sẽ ghi đè chỗ sửa ở Hub, nên tab chỉ hiện lý do và nút mở Frame Tuner (tab Dọn khung để tẩy, Chọn khung để bỏ khung);
  - thư mục không có `frames/@2x`.
- Sheet có lớp fx khớp từng khung (`frames/fx/<x>/fx.json` có `state` = sheet này) chỉ cho tẩy, không cho xoá khung (xoá sẽ làm lệch lớp fx).
- Có `frames/export_manifest.json` thì Hub nhắc dựng lại nó (`tools/frame_tuner/build_export_manifest.py`) khi xuất gói.

## Ghép VFX lên nhân vật

Tab **✨ Ghép VFX** (`tools/asset_hub/fx_compose.py`), dùng effect của `lib-fx/` cho một sheet của nhân vật:

- Chọn sheet, effect (effect chưa có khung thì Hub build trước), tên fx, bảng màu (`palettes.py`), cỡ, khung bắt đầu (mặc định = khung hit của sheet). Effect cũ: trước / sau thân, lật. Effect fxkit: seed; Shift + bấm đặt hướng bắn tới.
- Bấm vào khung hình để đặt điểm gốc. Xem nhanh dùng khung của thư viện (gần đúng). **Dựng thử** chạy `lib-fx/build.py` ở chế độ biến thể (`--out`, thư viện và `catalog.json` không đổi) đúng fps của sheet, ghép vào `.work/hub_fx/<tên>/` và phát kết quả thật (~7 s, 0 USD).
- **Lưu vào nhân vật** ghi `frames/fx/<tên>/<back|front>/frames/@2x|@1x/<kind>_<id>_fx_<tên>_<lớp>_NN.png` (canvas bằng ô thân, khung n đi với khung thân n), `fx.json` cùng định dạng `frames/fx/levelup` của holy_commander, `preview_with_body.gif`, `preview_fx_only.gif`, thêm `fx.<tên>` vào `meta.json` và công thức `source/fx/hub_<tên>.json` để dựng lại. Slot `fx_<tên>` của nhân vật hiện kết quả.
- Effect cũ: `anchor_2x` của effect đặt đúng điểm bấm, một lớp. Effect fxkit: `--from` = điểm bấm, `--to` = điểm Shift + bấm, mỗi khung dán ở `origin` mà build.py trả, hai lớp back / front.

## Xoá

Hai nút, dùng cho cả nhân vật lẫn từng asset:

- **🗑 Vào thùng rác**: một chạm, không hỏi lại. Thông báo ở cuối trang có nút **Hoàn tác** (khoảng 8 giây); sau đó vẫn khôi phục được ở tab Thùng rác.
- **Xoá vĩnh viễn**: hỏi xác nhận một lần rồi xoá. File đã commit vẫn lấy lại được bằng git; `.work/` và file chưa commit thì mất hẳn.

**Nhân vật**: hai nút ở đầu trang nhân vật. Chỉ xoá được thư mục nằm trong danh sách nhân vật quét được dưới `out/`.

**Một asset** (một pose hay một skill bị lỗi): trong trình xem, mỗi tab (một bản) có hai nút xoá. Ô slot chỉ có một bản thì có thêm nút 🗑 hiện khi rê chuột. Đơn vị xoá là đúng một bản:

| Bản | Bị xoá cùng |
|---|---|
| ảnh `X_vNN.png` | `X_vNN.json` |
| clip `X.mp4` | `X.json`, `X.prompt.txt`, `X.run.py`, `X_dearc.mp4`, `X_keyed.mp4` |
| sheet `frames/<sheet>/` (hoặc `frames/fx/<tên>/`) | cả thư mục. Mục `states.<sheet>` trong `meta.json` được cất vào thùng rác cùng thư mục, khôi phục thì trả lại |

Server chỉ xoá những gì Hub đang hiển thị cho nhân vật đó và nằm trong thư mục của nhân vật. Clip của lưới dùng chung (`_lineups/`) và rig (`source/rig/`) bị từ chối. Xoá bản mới nhất của một ảnh thì bản cũ hơn (`_vNN` trước đó) hiện thay: trình xem ghi "còn N bản cũ". Hub không sửa `brief.md`: slot manifest ghi ✅ mà mất file sẽ hiện dấu `!`.

## Tab Thùng rác

Mỗi mục là một nhân vật hoặc một asset, kèm thời gian xoá. **Khôi phục** đưa file về chỗ cũ; báo lỗi nếu chỗ cũ đã có file, hoặc nếu nhân vật chủ của asset không còn (khôi phục nhân vật trước). **Xoá vĩnh viễn** hỏi xác nhận. **Dọn sạch thùng rác** xoá hết, không hỏi.

Cấu trúc: `out/_trash/<thời gian>__<nhãn>/_trash.json` (`kind` = character hoặc asset, `owner`, `label`, `items` = đường dẫn gốc, `meta_states`) và `files/<đường dẫn gốc>`.

## Tab Claude

Claude Code chạy ngay trong Hub, trên chính repo này (nạp `CLAUDE.md`, `.claude/skills`, agents như khi dùng VS Code), mọi thao tác hiện trên Hub. Code: `tools/asset_hub/agent.py` (quản lý phiên), mod `tools/asset_hub/mod/` (cầu nối trong mỗi phiên), `static/claude.js` (giao diện). Chi phí fal.ai: `docs/scripts/hub/hub-cost-control.md`.

### Check
Nút **Check** chạy `claude auth status --json`, `claude --version` và `claude plugin validate tools/asset_hub/mod`. Không đăng nhập, thiếu CLI hoặc mod lỗi thì ô nhập, nút "💬 Phiên Claude" và các nút gửi cho Claude bị tắt, kèm lý do (ví dụ chạy `claude auth login`). Hub tự Check khi mở (kết quả giữ 10 phút); Check lại bằng tay bất cứ lúc nào.

### Phiên
| Loại | Tạo từ | Dùng cho |
|---|---|---|
| 🎬 Studio (một phiên) | nút Studio | lên kế hoạch cả dự án; giao việc cho phiên của từng nhân vật bằng tool `hub_delegate` (không tự sửa file nhân vật) |
| 🧍 Nhân vật (một phiên cho mỗi `out/<class>/<id>`) | "💬 Phiên Claude" ở trang nhân vật, "Gửi vào phiên nhân vật" ở ô trống | mọi việc của nhân vật đó |
| 🔧 Việc | "Tách việc" ở phiên nhân vật, "Gửi thành phiên việc mới" ở ô trống, "✨ Nhân vật mới" | một slot / một việc; tách từ phiên nhân vật (`--fork-session`) nên mang sẵn ngữ cảnh mà không làm phiên chính dài thêm |

- Mỗi phiên là một tiến trình `claude -p --input-format stream-json --output-format stream-json` chạy trong thư mục gốc repo, với `--plugin-dir tools/asset_hub/mod`, danh sách tool cho phép, `--disallowedTools "Bash(git push...)"`, system prompt riêng của loại phiên (ghi ra `out/.work/hub_sessions/<id>.system.txt` và truyền bằng `--append-system-prompt-file`: trên Windows `claude` là `claude.CMD`, cmd.exe cắt dòng lệnh ở ký tự xuống dòng). Model và effort: mặc định trong ⚙, hoặc riêng cho từng phiên (ô model ở đầu phiên, dùng từ lần khởi động sau).
- Phiên rảnh quá X phút (mặc định 20, chỉnh trong ⚙) thì tiến trình tắt; nhắn tiếp là chạy lại bằng `--resume` với cùng lịch sử. Hub khởi động lại cũng vậy. Dừng: tắt tiến trình (cả cây, `taskkill /T`), giữ lịch sử. Xoá: bỏ khỏi Hub (lịch sử của Claude vẫn trong `~/.claude/projects/`).
- Một nhân vật chỉ có một phiên đang chạy: tin nhắn tới một phiên khác của cùng nhân vật xếp hàng và chạy khi phiên kia xong. Tin nhắn gửi lúc phiên đang chạy cũng xếp hàng.
- Giao việc: `hub_delegate` trả lời ngay ("đã giao"), việc chạy trong phiên nhân vật, câu trả lời cuối của lượt đó tự gửi lại phiên Studio thành tin nhắn mới.
- Sổ phiên: `out/.work/hub_sessions/sessions.json`; mọi sự kiện của một phiên: `<id>.events.jsonl` (git bỏ qua).

### Mọi thứ hiện trên Hub
Dòng thời gian của một phiên: tin nhắn của bạn (và tin chuyển từ phiên khác), chữ của Claude hiện dần khi đang viết, suy nghĩ (thu gọn), mỗi tool kèm đầu vào và kết quả (Bash hiện lệnh, Read / Edit / Write hiện đường dẫn, Skill hiện tên skill; ✓ hoặc ✗), việc của agent con (lùi vào), các thẻ, khoản chi fal, và cuối mỗi lượt: thời gian, số bước, token vào / ra / cache. Đầu phiên: tổng token, fal đã tiêu của phiên, và "≈API" (ước tính nếu tính theo API; gói Claude không tính tiền theo số này, nên nó không cộng vào ngân sách fal). Ô "log gốc" hiện nguyên các sự kiện. Thanh bên: trạng thái từng phiên (chạy, chờ bạn, rảnh, tắt, lỗi), số thẻ đang chờ; nút 🤖 Claude trên thanh trên có số đỏ khi có thẻ chờ.

### Thẻ
| Thẻ | Khi nào | Trả lời |
|---|---|---|
| ❓ Claude hỏi | skill hoặc Claude cần hỏi (trong `-p` không có AskUserQuestion: system prompt bảo dùng tool `hub_ask` cùng tham số) | chọn phương án hoặc tự gõ |
| 💰 Lệnh trả phí cần duyệt | lệnh Bash ước giá quá ngưỡng, quality medium/high, không ước được (vòng lặp, gọi fal trực tiếp, `*.run.py`), hoặc ⚙ "Luôn xem và sửa prompt trước khi vẽ" đang bật | Duyệt (sửa được số tiền tối đa) / Từ chối. Lệnh có `--prompt-file`: thẻ hiện nội dung prompt (sửa được, bản sửa ghi lại vào file trước khi vẽ) và kết quả `scripts/prompt_lint.py` |
| 💰 Khoản chi fal.ai cần duyệt | một `charge` quá ngưỡng hoặc quá ngân sách | Duyệt / Từ chối |
| 🔐 Claude xin dùng ... | tool ngoài nhóm an toàn (WebFetch, WebSearch, Edit / Write ngoài repo ...) | Cho phép / Không |
| 🖼 kết quả | Claude gọi `hub_show` với ảnh, clip hoặc thư mục khung (chỉ dưới `out/` và `lib-fx/`), kèm điểm Claude chấm và slot | xem; bật "cỡ game 60 px" và "hình bóng (tô đen)" (bỏ nền magenta, cắt sát thân); tick danh sách kiểm tra §8 của style nhân vật (`style:` trong brief: chunky hoặc heroic); **✅ Chốt / ↻ Làm lại (kèm ghi chú) / ✗ Bỏ** gửi vào phiên một tin nhắn `[Hub] ...` (system prompt nói Claude làm gì với từng loại: ghi manifest + `source_prune --keep`, thử lại một chỗ sửa, bỏ) |

Mod chờ câu trả lời bằng cách hỏi Hub nhiều lần (mỗi lần tối đa 25 s): đã thử chờ 90 s, tiến trình và hook vẫn sống. Mod lỗi thì lệnh bị từ chối, không cho qua.

### Đính kèm, việc đang chạy, hạn mức
- 📎 cạnh nút Gửi, hoặc kéo thả vào ô nhập: ảnh / clip / txt / json lưu vào `out/.work/hub_uploads/` (git bỏ qua), đường dẫn chèn vào tin nhắn dạng `[đính kèm: <đường dẫn>]`. Kéo một ảnh từ tab khác của Hub (trang nhân vật, VFX) vào ô nhập thì chèn đường dẫn của nó trong repo, không tải lại.
- "Đang chạy" ở thanh bên: tool đã gọi mà chưa có kết quả ở mọi phiên (clip fal, tách khung, build...), kèm số giây; bấm để mở phiên.
- Hạn mức gói Claude (từ sự kiện `rate_limit_event`) hiện cạnh số token ở đầu phiên.

### Quyền
Bash, Read, Glob, Grep, Skill, ToolSearch, TodoWrite, Agent và các tool `hub_*` chạy không hỏi (Bash qua cổng chi phí). Edit / Write / NotebookEdit trong repo chạy không hỏi (trừ `.git/`); ngoài repo, và WebFetch / WebSearch: thẻ 🔐. `.env` không đọc được, lệnh có `FAL_KEY` hoặc `.env` bị từ chối. `git push` bị cấm. Tool không có trong danh sách cho phép bị từ chối luôn. (Thử dùng `--permission-prompt-tool` với một tool của mod: bản Claude Code 2.1.337 không gọi tới hook của mod, nên quyền được làm bằng hook `tool.call`.)

### Tạo bằng Claude
- Ô trống → "Làm slot này" → "🤖 Nhờ Claude làm ngay trong Hub": yêu cầu soạn sẵn (skill `/fal-image` hoặc `/video-sprite`, nhân vật, role, skill, số liệu mẫu của §6, chi phí dự kiến), sửa được, gửi thành phiên việc mới hoặc vào phiên nhân vật.
- "✨ Nhân vật mới": ý tưởng, class, size, role, style (chunky hoặc heroic), cách làm (`--creative` đề xuất 3 concept, thường, `--manual` gói prompt ChatGPT 0 USD), ảnh tham khảo; tạo một phiên việc chạy `/fal-image ...`. Các câu hỏi của skill hiện thành thẻ.
- Kết quả: Claude gọi `hub_show`; file mới tự hiện trong trang nhân vật nhờ tự cập nhật; duyệt / trả lại bằng nút trạng thái như mọi slot.

## Tab Frame Tuner

Frame Tuner (`tools/frame_tuner/`, doc `docs/tools/frame_tuner/frame-tuner-guide.md`) nằm trong Hub: tách clip thành khung, dọn, chọn khung, xem cỡ game, xuất sheet. Mở tab trực tiếp thì thấy workspace dùng lần trước; mở qua nút ✎ của một slot thì nhảy tới đúng động tác (`#tuner?ws=&hero=&sheet=&tab=`). Chuyển tab khác rồi quay lại vẫn giữ nguyên trạng thái trang; "Về trang đầu" tải lại trang.

## Tab VFX

Đọc `lib-fx/catalog.json`.

- Cây bên trái theo nhóm → họ. Mặc định chỉ mở **một họ** (họ chọn lần trước, hoặc họ đầu tiên) để trang nhẹ khi thư viện lớn. "Tất cả" nằm cuối cây và hiện từng trang 24 effect (nút "Xem thêm"). Ô tìm theo tên, id, tag và mô tả tìm trong mọi họ. Chip lọc theo trạng thái (draft, approved, rework) và QA (ok, warn, fail).
- Danh sách chỉ đọc `catalog.json` (mỗi effect thêm một lần kiểm tra `frames/` có không). Khung hình, cảnh báo QA và `meta.json` chỉ tải khi mở một effect (`/api/fx/one`).
- Thẻ effect dùng `preview.gif`. Trình xem có ba tab: khung hình (khi đã build), gif cỡ game (`preview_game.gif`) và gif @2x. Bên cạnh là mô tả, tag, fps, số khung, anchor, hit frame, file code và danh sách cảnh báo QA.
- `frames/` của effect không có trong git. Nút **Build frames** chạy `python lib-fx/build.py <id>` (vài giây, 0 USD). Lệnh này không sửa file nào git đang theo dõi (đã kiểm tra 2026-12-13). Mỗi lần chỉ build một effect.

## Tự cập nhật

Cứ 3 giây trang hỏi server có gì đổi không (`/api/version` trả hai mốc: `chars` = thời gian sửa của `brief.md`, `meta.json`, `frames/`, `source/design`, `source/video` và thùng rác; `fx` = thời gian sửa của `catalog.json`). Mỗi tab chỉ tải lại khi mốc của nó đổi, và không tải lại lúc đang mở trình xem. Chấm xanh ở góc phải đổi thành đỏ khi mất kết nối server.

## Code

| File | Việc |
|---|---|
| `tools/asset_hub/scan.py` | ghép khung chuẩn, manifest và đĩa thành danh sách slot (chỉ đọc) |
| `tools/asset_hub/server.py` | HTTP stdlib trên 127.0.0.1. GET `/api/characters`, `/api/waiting` (hàng chờ duyệt), `/api/sheet?path=&sheet=` (khung và quyền sửa), `/api/fx/palettes`, `/api/character?path=` (kèm `tuner`: sheet → workspace / nhân vật / động tác của Frame Tuner), `/api/fx`, `/api/fx/one?id=`, `/api/trash`, `/api/version`, `/file/<đường dẫn repo>` (chỉ `out/` và `lib-fx/`, hỗ trợ Range cho mp4). `/tuner/*` (proxy tới Frame Tuner). POST (cần header `X-Asset-Hub: 1`) `/api/delete` và `/api/asset/delete` (`mode` = trash hoặc permanent), `/api/restore`, `/api/trash/purge`, `/api/trash/clear`, `/api/pin`, `/api/fx/build`, `/api/tool/studio`, `/api/manifest/status`, `/api/manifest/revert`, `/api/manifest/add`, `/api/manifest/approve-waiting`, `/api/sheet/save`, `/api/sheet/restore`, `/api/fx/compose`; Claude: GET `/api/agent/check`, `/api/agent/list`, `/api/agent/events?id=&since=`, POST `/api/agent/create|send|stop|delete|rename|settings|answer` (giao diện) và `/api/agent/gate|charge|wait|ask|permit|show|sessions|delegate` (mod và script trả phí) |
| `tools/asset_hub/manifest.py` | đổi trạng thái một dòng manifest, thêm dòng, ghi `history.md`; CLI `approve-all` |
| `tools/asset_hub/sheet_edit.py` | sửa khung, xoá khung, dựng lại @1x / sheet / preview, bản gốc trong `.work/hub_edits/` |
| `tools/asset_hub/fx_compose.py` | ghép effect lib-fx lên một sheet (build biến thể, dán theo anchor / origin, lưu lớp fx) |
| `tools/asset_hub/agent.py` | phiên Claude: khởi động / tiếp tục / tách (`claude -p` stream-json), đọc sự kiện, thẻ, cổng chi phí và khoản chi, quyền, giao việc, tự tắt phiên rảnh, Check. API `/api/agent/*` |
| `tools/asset_hub/mod/` | mod Claude Code nạp vào mỗi phiên (`hooks/register.ts`): Bash → `/api/agent/gate`, tool ngoài nhóm an toàn → `/api/agent/permit`, `.env` bị chặn, tool `hub_ask`, `hub_show`, `hub_sessions`, `hub_delegate`. Kiểm tra: `claude plugin validate tools/asset_hub/mod` |
| `tools/asset_hub/static/` | `index.html`, `style.css`, `app.js`, `editors.js` (trình sửa khung, trình ghép VFX, yêu cầu làm slot), `claude.js` (tab Claude); JS thuần, không cần bước build |

Thêm tính năng thì thêm endpoint vào `POSTS` của `server.py` và sửa doc này trong cùng thay đổi.


## Màn hình "Nhân vật mới" cho người không rành kỹ thuật (2026-12-13)

Tab Claude, nút "✨ Nhân vật mới" (`tools/asset_hub/static/claude.js`, `openWizard`). Ba mục trên một màn hình, tiếng thường, không cờ dòng lệnh:

1. **Ý tưởng**: ô mô tả + nút "✨ Gợi ý ý tưởng". Nút này gọi `POST /api/llm/ideas`, chạy `scripts/llm_assist.py ideas` (mô hình rẻ `google/gemini-3.1-flash-lite`, khoảng 0,0005 USD, 2 đến 4 giây, ghi vào `out/costs.csv`), trả 6 ý (tên + một câu); bấm một ý để điền vào ô. Trần cứng 60 lần mỗi ngày (`LLM_DAILY_MAX` trong `server.py`). Claude vẫn là mô hình chính cho mọi việc còn lại.
2. **Loại nhân vật**: thẻ lớn Anh hùng / Đồng minh / Kẻ địch / Kẻ địch bay / Trùm / Chưa biết (Claude hỏi lại). Tùy chọn thêm (gập lại): cách chiến đấu, kích cỡ, cảm giác hình vẽ, ảnh tham khảo.
3. **Cách làm**: Claude đề xuất 3 ý (mặc định, 0 USD ở bước này) / vẽ ngay / tự vẽ bằng ChatGPT.

Dưới cùng có câu tóm tắt "Bạn sẽ tạo: ..." và lộ trình ba bước; nút Bắt đầu chỉ bật khi đã mô tả. Kết quả vẫn là một phiên job chạy `/fal-image <ý> <cờ>`, các câu hỏi hiện thành thẻ như trước. Thử trên Hub dựng trong phiên cloud (Playwright, 1280 px): chọn ý, tóm tắt, nút hoạt động; chưa chạy phiên Claude thật ở bước Bắt đầu vì cần `claude` đăng nhập trên máy bạn.

## Màn hình "Chỉnh nhân vật" (2026-12-13)

Tab Claude, nút "🛠 Chỉnh nhân vật" (`openEditWizard` trong `claude.js`). Chọn nhân vật (lưới ảnh) → chọn ảnh cần sửa (master, icon, pose... lấy từ các slot đã có ảnh) → chọn bộ phận (Mặt / Vũ khí / Trang phục / Màu / Dáng / Khác, mỗi nút thêm một câu gợi ý sẵn vào ô) và viết điều cần đổi. Nút "✨ Gợi ý theo ảnh này" gọi `POST /api/llm/suggest` (`llm_assist.py suggest`, mô hình rẻ nhìn đúng ảnh đó, ~0,0004 USD, chung trần 60 lần mỗi ngày với gợi ý ý tưởng); bấm gợi ý nào thì câu đó được thêm vào ô. Bắt đầu mở một phiên job dặn Claude: vẽ lại ĐÚNG MỘT ảnh (low, ~0,017 USD) với ảnh hiện tại và master làm `--ref`, giữ nguyên phần không nhắc tới, ra bản `_vNN` mới, và không xóa bản cũ cho tới khi người dùng chốt.
