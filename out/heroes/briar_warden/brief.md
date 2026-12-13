# briar_warden (hero)
Ý tưởng (user): "toàn quyền, thử một nhân vật hoàn toàn mới" (phiên thử màn hình Nhân vật mới; ý tưởng chọn từ gợi ý của mô hình rẻ: "Hoa Gai - chiến binh khiên gai", đổi thành nam, tank thân thiện với thiên nhiên)
Class: hero, tier M, {H}=60, canvas 176x140 @1x, role melee (tank), body biped (brawny), style: chunky
Skills: shield_slam (Đập Khiên: nâng khiên qua đầu rồi đập xuống đất, vfx sóng gai), thorn_burst (Gai Trỗi: quỳ một gối cắm khiên xuống đất, gai trồi lên; vfx)
Tay cầm: khiên ở tay PHẢI (gần người xem, tín hiệu nhận dạng), chùy gai ở tay TRÁI buông xuống cạnh gối
{design}: a proud, stern, battle-hardened male forest warden, a shield-bearing tank, drawn as a chunky heroic cartoon character about 3 heads tall: a BIG head about one third of the whole figure, a massive barrel chest, huge round shoulders, ENORMOUS fists each almost as big as the face, thick forearms, short thick legs in big boots, a wide planted stance. Face of the fewest marks: a thick angular brow shape, two bold glowing eye shapes with no pupils, a small nose shape, a square jaw with a short beard as ONE solid shape, skin in two flat tones. He has TWO ARMS and TWO LEGS, the two arms the same length and the two legs the same length. His ONE signature feature is a huge round wooden tower shield wrapped in a thick thorny green vine, about as tall as his chest and as wide as his torso, strapped to his RIGHT forearm and held in front of his body with its lower rim resting just above the ground line, with ONE big gold boss in the centre and three big thorn spikes along the top rim. Costume, at most six bold shapes: a sleeveless emerald-green leather tunic, one huge round shoulder guard of layered leaf plates on the right shoulder, one chunky gold belt band, a bark-brown kilt skirt over green trousers, one chunky gold bracer on each forearm, big bark-brown boots. Weapon: a short thick spiked wooden club with a big round head, held in his LEFT hand hanging down at his side, the club head visible next to his knee. Head tilted about 8 degrees, one shoulder about 5 percent of the figure height lower than the other, the shield tilted about 8 degrees.
{idle}: neutral upright stance, shield held at rest in front of the body, club hanging down
COLOUR PLAN: green #1d4a35 / #2f8a5a / #6fc58a / #c4efc8; warm #d9996a #a96a43 #7a4a30 #55311f; gold #e3b341 / #9a7418; crimson gem #e0364f; outline #2a1a22
Preflight (ghi chú thiết kế): lint master clean; thân brawny ~3 đầu; vật cầm lớn nhất là khiên (ngực cao), chùy ngắn; khung 62% (vẽ ra ~85%, vẫn vừa); tông xanh lục 150° chưa nhân vật nào dùng.
Prompt: source/design/prompts/master_p01.txt, icon_p01.txt, pose_skill_*_p01.txt

## Asset manifest
| Asset | Từ | Loại | Trạng thái | Ghi chú |
|---|---|---|---|---|
| master (= idle) | fal-image | ảnh tĩnh | ⏳ v01 (tự chọn, chưa duyệt) | 8,5/10; khiên tròn quấn gai, chùy bên trái |
| icon | fal-image | ảnh tĩnh | ⏳ v01 | 8/10; có thêm khiên và chùy trong huy hiệu |
| projectile | fal-image | ảnh tĩnh | ⏭ | melee |
| run_side | video-sprite | loop | ⏳ t01 | 13 khung 15 fps, vòng lặp; h3-max-turbo 480P 4 s, 0,06 USD; thân 114 px@2x (lệch 5% so với 120, nằm trong ngưỡng) |
| attack_side | video-sprite | one-shot | ⏳ t01 | 10 khung, đánh chùy ngang; mô hình tự vẽ vệt trăng khuyết trắng ở khung 36-41, đã xóa tự động bằng scripts/sprite_prep/objects.py (6 khung); 0,06 USD |
| death_side | video-sprite | one-shot | ❌ | chưa làm (hết ngân sách thử) |
| pose_respawn | fal-image | ảnh tĩnh | ❌ | |
| respawn_side | video-sprite | one-shot | ❌ | |
| fx_respawn | fx-layers | hiệu ứng | ❌ | |
| fx_levelup | fx-layers | hiệu ứng | ❌ | |
| levelup_side | video-sprite | one-shot | ❌ | |
| pose_skill_shield_slam | fal-image | ảnh tĩnh | ⏳ v01 (tự chọn, chưa duyệt) | 8,5/10; khiên giơ cao qua đầu, mặt phẳng dọc |
| skill_shield_slam_side | video-sprite | one-shot | ⏳ t01 | 18 khung, kết thúc đúng pose_skill_shield_slam; 0,06 USD |
| fx_shield_slam | fx-layers | hiệu ứng | ⏳ | lib-fx impact/quake/slam, bảng màu nature (14 khung, 0 USD); chưa ghép lên clip |
| pose_skill_thorn_burst | fal-image | ảnh tĩnh | ⏳ v01 | 8/10; quỳ một gối, khiên cạnh chân phải (chưa cắm sâu xuống đất) |
| skill_thorn_burst_side | video-sprite | one-shot | ❌ | |
| fx_thorn_burst | fx-layers | hiệu ứng | ❌ | gai trồi từ đất |
| package | export | gói | ❌ | |
