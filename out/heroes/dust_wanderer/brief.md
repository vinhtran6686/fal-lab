# dust_wanderer (Lãng Khách Phong Trần)

style: chunky, body type brawny (~3-3,2 đầu; ra khoảng 4 đầu, chấp nhận) (`.claude/skills/fal-image/style-chunky.md`)

## Request
User (2026-12-13): "tóc 2 mái + dài, sử dụng trọng kiếm, có vẻ ngoài phong trần; đầu tư trang phục và vũ khí là điểm đặc biệt của dự án, bám theo style chung". Ngân sách 0,4 USD. Mọi lựa chọn còn lại do Claude quyết (**chọn thay người dùng**, chờ duyệt).

## Class / size
- Class: hero (`classes/hero.md`), tier M, `{H}` 60 px, canvas 176x140 @1x
- Role: melee (chọn thay người dùng)

## Preflight (design note) — mọi quyết định đều "chọn thay người dùng"
| Chi tiết (hero.md §7b) | Quyết định |
|---|---|
| Cỡ vũ khí so với thân | lưỡi dài ~85% chiều cao nhân vật (chạm đất tới ngực), rộng bằng đầu, ba tông thép phẳng + một rãnh sẫm + một vết mẻ |
| Tay | tay bên TRÁI ảnh cầm chuôi (nắm tay lớn, thấy rõ); tay bên phải ảnh nắm rỗng ở thắt lưng; hai tay khi ra skill |
| Nghỉ ở idle | cắm mũi xuống đất cạnh chân trước (hình học an toàn nhất: mũi không rơi dưới đường đất, chuôi + đầu chuôi trong khung) |
| Dáng, phần mềm | chân rộng, trọng lượng dồn chân sau; tóc dài tới giữa lưng 3 cụm, hai mái rẽ giữa ôm mặt; khăn 2 cụm; vạt áo 4 vết rách lớn |
| Phần phóng đại | trọng kiếm (nét riêng của vũ khí), tóc (nét riêng của nhân vật) |

### Trang phục & vũ khí (điểm đặc biệt của dự án): mỗi chi tiết là một mảng lớn phẳng, không phải đường mảnh
- Áo choàng dài gỉ sét, cổ cao dựng, vạt rách 4 khấc lớn (phong trần = hao mòn bằng mảng, không bằng nét)
- Giáp vai bất đối xứng 3 tấm thép chồng, một vết lõm ở tấm trên (chỉ vai trái ảnh)
- Đai da + khoá đồng to bằng nắm tay; dây chéo ngực + khoá đồng thứ hai
- Khăn kaki 2 cụm lớn, đuôi rách 2 khấc
- Giáp tay da nâu một bên; ủng da cổ gập to
- Kiếm: bản rộng 3 tông, rãnh sẫm, mẻ một bên, chắn tay đồng cong xuống, cán quấn 3 dải, đầu chuôi tròn đồng + đá hổ phách

## Slots
- `{id}`: dust_wanderer; `{body}`: biped
- `{design}` (master v01, **chọn thay người dùng**): `source/design/prompts/master_p01.txt` (nguyên văn).
- **COLOUR PLAN (hex)**: đỏ gỉ sét 12° `#3A1812 #7A3220 #B65A3A #E8A07E` (áo choàng); họ ấm: da `#C98B5A #8F5535 #E8B88A`, tóc `#3A241C #6B4630`, da thuộc `#6B4630 #3E281C`, kaki `#D9C08F #A88F62`; thép xanh xám `#8896A8 #4A5666 #C9D3E0` chỉ cho lưỡi và giáp vai; vàng đồng `#E0A93A #9A6A1E` chỉ khoá, chắn tay, đầu chuôi; hổ phách `#FFD98A` mắt và đá; viền `#2A1A22`.
- `{idle}`: đứng vững chân rộng, kiếm cắm mũi xuống đất cạnh chân trước.
- `{skills}`: Earthsplit (bổ dọc hai tay): pose A chuẩn bị (kiếm giơ cao), pose B kết thúc (kiếm cắm xuống đất).

## Asset manifest (tất cả chọn thay người dùng → ⏳ chờ duyệt)
| Slot | Trạng thái | Ghi chú |
|---|---|---|
| master | ⏳ | `source/design/master_v01.png` |
| icon | ⏳ | `icon_v01.png` (kèm chuôi kiếm sau vai) |
| pose_skill_earthsplit_a / _b | ⏳ | chuẩn bị (kiếm giơ cao) / kết thúc (kiếm cắm đất) |
| run_side | ⏳ v02 | 11 khung, canvas 240x144 (kiếm dài cần canvas lớn hơn hero M thường 176x140). Hai tay kéo lê kiếm, mũi quẹt đất. v01 (vác kiếm trên vai) bị người dùng loại: sai vật lý |
| attack_side | ❌ | v01: đứng tại chỗ, "giả"; v02: có bước lao + chém chéo nhưng model tự vẽ vệt trắng/hồng ở khung 28-34 và nhân vật chạm mép khung → không xuất được. Cần sinh lại (~0,045 USD) |
| skill clip, death, respawn, levelup, fx | ❌ | chưa làm (hết ngân sách) |
