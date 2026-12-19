# Góc nhìn top-down (kiểu Kingdom Rush) cho hiệu ứng

Camera cao, nhìn xuống; mặt đất là một mặt phẳng bị ép (y ≈ 0.4–0.5 so với x).

1. **Hiệu ứng nằm trên sàn** (vòng, dấu ấn, vết cào, vũng, vệt chém quét) vẽ trên mặt phẳng ép:
   `Layer(..., plane=("ground", 0.4))`. Tham số kind KHÔNG được đặt tên `plane` (trùng kwarg của Layer) — dùng `squash`.
2. **Vật bay** cần **bóng dưới đất** chạy thẳng a→b (`groundshadow`) còn vật bay theo cung (`bend`).
3. **Báo trước**: vòng dấu ấn ở đích (`runecircle`) trước khi nổ; va chạm = vòng phẳng + bụi + mảnh.
4. **Lướt**: bùng khởi động, vệt dài nằm trên sàn (`lines`, length=0 = cả đoạn a→b), bụi thấp, vòng khựng cuối.
5. **Chém**: dải quét trên elip sàn (`groundslash`: quét nửa, ngược tay, xoay 360, lốc 720, quạt) + chém dọc/hất lên trong mặt phẳng màn hình.
6. Nhịp: chuẩn bị ngắn, đỉnh 1–2 frame, đuôi tan nhanh; vệt smear quá dài gây rối ở top-down.

Kind mới: `groundslash lance lines groundshadow pool jaws bubble` (`layers/topdown.py`), `runecircle sx` (cổng dựng đứng).

Nguồn tham khảo: SlashFX tutorials (jasontomlee.itch.io), freegamesprites.com (game-feel juice), Slynyrd Pixelblog 56 (top-down attack animation), aztez.com (anatomy of an attack), gdquest (juicy attack), 80.lv (stylized 2D effects, projectile trails).

## Vòng ảnh tham khảo (2026-12-17)

Người dùng gửi 6 bảng VFX vẽ tay (rail gun, laser, chớp nòng và đạn, tia lửa / điện / khói / lửa / nổ, bụi bước chân và bụi rơi, bụi / đá / kim loại nóng chảy / nước). Ảnh không lưu trong repo; các điểm học được, đã thành kind trong `layers/blast.py`:

| Từ ảnh | Luật | Kind |
|---|---|---|
| Rail gun | lõi trắng dày, viền màu mỏng, màu nằm chủ yếu ở quầng; mũi giáo ở đầu tới; 2-4 đường điện gấp khúc ôm thân, vòng rộng ra ngay trước nòng, vẽ lại mỗi 2 khung | `railbeam` |
| Va chạm rail / laser | khối trắng có cung xoáy quanh, vài gai RẤT dài và mảnh (có chấm ở đầu), tia điện ngắn, mảnh đá xám văng trên sàn | `sparkhit` |
| Chớp nòng | ngôi sao lửa răng cưa (mũi trước dài nhất), lỗ trắng méo gần gốc, viền tối, vài gạch bay trước | `muzzleflash` |
| Đạn ném nổ | MỘT dải khói xám dài trải theo cả cung bay: mảnh ở đầu đạn, phồng dần phía sau, mép trên gồ ghề có sợi ngả về sau, dải tối bên dưới | `smoketrail` |
| Vụ nổ | lõi trắng vàng có đường xoáy, khối khói nâu sẫm phồng và bốc lên phía sau, cục lửa văng có đuôi sao chổi và chấm khói | `fireball` |
| Bụi bước chân / bụi rơi | khối tối xám phía sau + múi kem sáng phía trước, móc cuộn trong múi, bóng tròn nhỏ bật lên; đáy phẳng; `depth` > 0 xếp các cụm thành vòng quanh điểm rơi (nhìn từ trên) | `celdust` |
| Laser | đầu hình trứng trắng viền màu, đuôi rách thành tia nước và gạch | `plasma` |

Đã áp vào: `force/beam` (`rail`, `rail_venom`, `rail_ember`, `laser`, `laser_rose`), `melee/polearm` (`lance`, `flame`, `needle`), `ranged/siege` (`shell`, `mortar`, `catapult`), `life/dash` (cả 4).

**Vòng 2 (cùng ngày):** người dùng chê vòng 1 không giống ảnh vì vẫn dùng công thức cũ. Đã đo lại từng ảnh và viết công thức riêng
[reference-formula.md](reference-formula.md) (kind `rf_*` trong `layers/refstyle.py`): năng lượng = thân trắng + viền màu mảnh sắc + quầng rộng mềm; khói / bụi / nước
= tông phẳng không viền; đá = mảnh hai tông xám. Bốn họ trên đã làm lại hoàn toàn bằng các kind này (`glow=None`); bảng trên giữ lại để biết vòng 1 đã thử gì.

**Vòng 3:** laser vẽ lại thành một tia thẳng có sét chạy quanh (`rf_ray`, `rf_bolt style="ray"`), đâm thương làm lại cùng cách;
công thành thêm 3 bản vệt liền mờ dần theo chiều bay (`*_flow`, `rf_trail fade="flow"`), giữ nguyên hiệu ứng khi chạm đất. Chi tiết: reference-formula.md §7.
