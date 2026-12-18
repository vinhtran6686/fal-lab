# jade_guardian (hero)
Ý tưởng (user): "Thiết kế thêm nhân vật khác đi bạn" (thử model flux-2-klein-4b trên Cloudflare Workers AI, ảnh ref làm tư thế)
Class: hero, tier M, {H}=60, canvas 176x140 @1x, role melee (tank), body biped (brawny), style: chunky
Ref tư thế: ref/style_board/hero_ref/hammer_knight_crest.png (lật quay phải; chỉ lấy tư thế đứng cầm búa, tỉ lệ, khung hình; không lấy giáp, mũ, mào, búa, màu)
{design}: a brawny compact jade guardian knight, about 3 heads tall, barrel chest, big round pauldrons, short thick legs; a closed bronze bucket helm with a T-shaped visor slit and two glowing amber eyes; signature: a tall crest of jade leaf plates fanning up from the helm; jade plate armour, bronze bracers and belt with a round buckle, dark blue under-cloth, jade tabard; a warhammer with a round drum-shaped bronze head ringed by jade bands on a long haft, held upright in the front (right) hand, butt on the ground
{idle}: đứng thẳng, búa dựng bên người (master_v01 là idle)
COLOUR PLAN: jade #1f503c / #2f8a68 / #6cc49c / #bfead4; warm bronze #e0a870 #a8703c #6a4226; accent gold #e3b341 / #9a7418; outline #2a1418
Prompt đầy đủ: source/design/prompts/master_p01.txt

Chốt 2026-12-18 (user: "Lưu vào repo"): master_v01 = vòng 2, seed 7. Model flux-2-klein-4b (Cloudflare, miễn phí); nền đổi sang magenta thuần, bỏ bóng dưới chân bằng script.
Còn chưa ổn: nhìn thẳng trước mặt (prompt xin xoay 3/4 sang phải), giáp ngực có dáng cơ bắp.

## Asset manifest
| Asset | Từ | Loại | Trạng thái | Ghi chú |
|---|---|---|---|---|
| master (= idle) | fal-image (flux-2-klein-4b) | ảnh tĩnh | ✅ v01 (user chốt 2026-12-18) | nhìn thẳng, chưa xoay 3/4 |
| icon | fal-image | ảnh tĩnh | ❌ | |
| run_side | video-sprite | loop | ❌ | |
| attack_side | video-sprite | one-shot | ❌ | đập búa |
| death_side | video-sprite | one-shot | ❌ | |
| pose_respawn | fal-image | ảnh tĩnh | ❌ | |
| respawn_side | video-sprite | one-shot | ❌ | |
| fx_respawn | fx-layers | hiệu ứng | ❌ | |
| fx_levelup | fx-layers | hiệu ứng | ❌ | |
| levelup_side | video-sprite | one-shot | ❌ | |
| package | export | gói | ❌ | |
Kỹ năng: chưa chọn.
