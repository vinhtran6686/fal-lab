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
