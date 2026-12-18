# sky_huntress (hero)
Ý tưởng (user): "áp dụng fal-image skill tạo thêm 1 nhân vật chuẩn chỉnh", rồi "dựa vào ảnh ref pick ra 1 ảnh rồi tạo lại trên đó" (thử model flux-2-klein-4b trên Cloudflare Workers AI)
Class: hero, tier M, {H}=60, canvas 176x140 @1x, role ranged, body biped (slender), style: chunky
Ref tư thế: ref/style_board/hero_ref/hooded_archer_white.png (chỉ lấy tư thế, tỉ lệ, khung hình; không lấy trang phục, màu, mặt)
{design}: a slender female wind ranger archer, compact (about 3.2 heads asked, about 4.5 heads drawn), glowing pale-cyan eyes with no pupils, long chestnut braid; signature: a big sapphire hooded short cape flowing behind; fitted leather bodice and belt with two pouches, short flared tunic, knee boots; a smooth recurved longbow of warm brown wood, held in the outstretched left hand, arrow nocked and aimed right
{idle}: chưa có (master hiện là tư thế giương cung)
COLOUR PLAN: sapphire #1f4766 / #2f74a6 / #6fa9d4 / #b9dcf2; warm #e2a77c #b87a52 #7a4b2e; accent gold #e3b341 / #9a7418; outline #2a1418
Prompt đầy đủ: source/design/prompts/master_p01.txt

Chốt 2026-12-18 (user: "Đẹp đó"): master_v01 = tư thế giương cung, nhìn 3/4 sang phải. Model flux-2-klein-4b (Cloudflare, miễn phí), seed 22; nền đã đổi sang magenta thuần và bỏ bóng đổ dưới chân bằng script.
Lưu ý: master này KHÔNG phải tư thế đứng nghỉ. Nếu cần idle đứng thẳng thì vẽ thêm master_v02 từ master_v01.

## Asset manifest
| Asset | Từ | Loại | Trạng thái | Ghi chú |
|---|---|---|---|---|
| master | fal-image (flux-2-klein-4b) | ảnh tĩnh | ✅ v01 (user chốt 2026-12-18) | tư thế giương cung, không phải idle |
| idle (đứng thẳng) | fal-image | ảnh tĩnh | ❌ | vẽ từ master_v01 nếu cần |
| icon | fal-image | ảnh tĩnh | ❌ | |
| projectile | fal-image | ảnh tĩnh | ❌ | mũi tên |
| projectile_fly, projectile_hit | fx-layers | hiệu ứng | ❌ | |
| run_side | video-sprite | loop | ❌ | |
| shoot_side | video-sprite | one-shot | ❌ | |
| death_side | video-sprite | one-shot | ❌ | |
| pose_respawn | fal-image | ảnh tĩnh | ❌ | |
| respawn_side | video-sprite | one-shot | ❌ | |
| fx_respawn | fx-layers | hiệu ứng | ❌ | |
| fx_levelup | fx-layers | hiệu ứng | ❌ | |
| levelup_side | video-sprite | one-shot | ❌ | |
| package | export | gói | ❌ | |
Kỹ năng: chưa chọn.
