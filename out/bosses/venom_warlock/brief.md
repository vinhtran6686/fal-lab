# venom_warlock (boss)
Idea (user): "nhân vật boss, sử dụng độc --creative"
Class: boss, tier XL, {H}=120, canvas 308x204 @1x (profile boss), body biped, weapon hand: both (one fang blade in each hand)
Concepts offered: A Nhện Mẫu Độc (quadruped spider, XXL), B Cóc Chúa Đầm Lầy (toad, XL), C Y Sư Quỷ Độc (plague warlock, biped, XL)
Choices: Concept C body, Weapon A (twin fangs + venom sac), Palette muted purple-grey + sickly green, Size XL
{design}: a tall gaunt hunched boss, about 3 heads tall, top-heavy with huge long arms and big hands and a small head in a long-beaked plague mask, a ragged muted purple-grey hooded robe with a torn hem and short legs, holding a curved fang-shaped dagger in each hand, its blade a pale bone colour tipped with sickly green; its ONE signature feature is a huge swollen venom sac strapped to its back, drawn as a sickly green bulb with a flat layered drip; the outlines are dark purple
Approved stills: (none yet)

Candidates (awaiting user): master_v03 recommended (vivid green accent, flat), master_v04 alternative

APPROVED (user, 2026-10-17): master_v01 (user: "master v01 ổn nhất - chốt"). Design now follows v01:
{design}: a tall gaunt hunched boss, about 3 heads tall, top-heavy with huge long bandaged brown arms and big mitten hands and a small head in a pale long-beaked plague mask under a muted purple-grey hood, a ragged muted purple-grey robe with a torn hem, brown bandaged short legs, a brown leather harness crossing the chest, small pale bone spikes on the hood and shoulders, holding a curved bone-coloured fang dagger tipped with sickly green in each hand; its ONE signature feature is a huge swollen sickly green venom sac strapped to its back with a flat layered drip; the outlines are dark purple
Icon: rim muted stone-grey, badge muted khaki (enemy.md)

Stills awaiting approval: view_side_v01, view_front_v02, view_back_v01, view_up_side_v01, icon_v02 (master_v01 approved)

APPROVED (user, 2026-10-17): view_side_v01, view_front_v02, view_back_v01, view_up_side_v01, icon_v02 (+ master_v01).
The standing stills count as the idle state (user: "các biến thể hiện có về hướng được xem là idle").
Animation request: attack, walk (move), death. Size XL: --cell 308x204, --target-height 240.

Đưa về main 2026-12-13 từ nhánh cũ `ccr-b7b162c8-vo0rkh` (bố cục cũ `design/`, `raw/` đổi thành `source/design/`, `source/video/`). Các dòng manifest dưới đây dựng lại từ các mục APPROVED ở trên; phần còn lại theo `classes/boss.md` §6 (Asset Hub tự hiện ô còn thiếu).

## Asset manifest
| Asset | Từ | Loại | Trạng thái | Ghi chú |
|---|---|---|---|---|
| master (= idle) | fal-image | ảnh tĩnh | ✅ v01 | user 2026-10-17: "master v01 ổn nhất - chốt"; v02-v04 là ứng viên cũ chưa chọn |
| view_side | fal-image | ảnh tĩnh | ✅ v01 | user 2026-10-17 |
| view_front | fal-image | ảnh tĩnh | ✅ v02 | user 2026-10-17; v01 ứng viên cũ |
| view_back | fal-image | ảnh tĩnh | ✅ v01 | user 2026-10-17 |
| view_up_side | fal-image | ảnh tĩnh | ✅ v01 | user 2026-10-17 |
| icon | fal-image | ảnh tĩnh | ✅ v02 | user 2026-10-17; v01 ứng viên cũ |
| attack_side | video-sprite | one-shot | ✅ clip t01 (chưa cắt khung) (duyệt 2026-12-13) | `source/video/attack_side_attack_t01.mp4` |
| death_side | video-sprite | one-shot | ✅ clip t01 (chưa cắt khung) (duyệt 2026-12-13) | `source/video/death_side_death_t01.mp4` |
| walk_down | video-sprite | loop | ✅ clip t01 (chưa cắt khung) (duyệt 2026-12-13) | `source/video/walk_down_side_t01.mp4` |
| walk_side, walk_up | video-sprite | loop | ❌ | |
