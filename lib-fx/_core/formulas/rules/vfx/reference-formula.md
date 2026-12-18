# Công thức theo ảnh tham khảo (vòng 2, 2026-12-17)

Người dùng gửi 6 bảng VFX vẽ tay (rail gun, laser, chớp nòng và đạn, tia lửa / điện / khói / lửa / nổ, bụi và nước bước chân / rơi, bụi / đá / kim loại / nước).
Vòng 1 dựng lại chúng bằng công thức cũ (thân màu đặc, quầng chung `glow` của effect, tông ramp của palette) nên **không giống ảnh**. Vòng 2 đo lại từng ảnh và viết
một công thức riêng: `draw/fxkit/layers/refstyle.py` (kind `rf_*`). Ảnh không lưu trong repo (tranh của người khác).

Effect dùng công thức này đặt `glow=None` (mỗi kind tự vẽ quầng của nó) và màu cho trực tiếp bằng hex, không qua ramp.

## 1. Ba loại vật liệu

| Vật liệu | Có ở ảnh | Cách vẽ |
|---|---|---|
| **NĂNG LƯỢNG** (tia, đạn laser, va chạm, tia lửa, lõi nổ) | rail, laser, sparks, explosion | thân **trắng**; viền màu **mỏng và sắc** 1.2-2.5 px @2x; quầng mềm **rộng** (sigma 9-24 px, thường 2 lớp: hẹp đậm + rộng nhạt). Viền và quầng có thể khác màu (rail: sợi xanh dương, quầng tím). Lửa thêm một dải vàng giữa trắng và cam. Nét mảnh, thon hai đầu, nhiều khoảng trống |
| **KHÓI / BỤI / NƯỚC** | bước chân, bụi rơi, dải khói đạn, khói nổ | 2-3 tông **phẳng**, không viền, không quầng. Bụi: khối vòm xám giữa `#a4a5a0` phía sau, múi kem `#dfe9d2` phía trước, móc cuộn tông `#aebaa2`, **đáy phẳng**, vài cục tròn rời. Dải khói: một dải xám `#adadab` gồ ghề, mép dưới tối `#8f8f8d`, vài sợi nhọn ngả về sau. Khói nổ: nâu sẫm `#4c4038` / `#695746`, nhiều múi. Nước: lưỡi dày nhọn xòe ra ngoài, xanh `#86d6f6`, lõi tối `#5fb0d6`, giọt bầu dục |
| **ĐÁ** | va chạm rail / laser, bụi đá | mảnh góc cạnh hai tông xám (tối `#686868`, sáng `#acacaa` lệch lên trái), vẽ **trên** khối trắng để không bị quầng nuốt; văng thành vòng, nảy, nhỏ dần |

## 2. Màu đo trên ảnh

| Ảnh | Viền / sợi | Quầng | Khác |
|---|---|---|---|
| Rail hàng 1 | xanh dương `#1a8cff` | tím `#b070ff` | cầu ở nòng hồng `#ff70e8` |
| Rail hàng 2 | xanh lá `#10e060` | xanh lá | sợi vòng rộng trước nòng |
| Rail hàng 3 | cam `#ff9a10` | hồng `#ff80d0` | sợi dạng lưỡi thẳng |
| Laser hàng 1 | đuôi vạch lime `#8ee02a` | đầu cá hồi `#ff9070` | |
| Laser hàng 2 | xanh ngọc `#22d8f2` (tia nước) | xanh nhạt `#8ab8ff` | |
| Laser hàng 3 | chấm xanh ngọc `#24c8f0` | tím `#c080ff` | |
| Chớp nòng | cam `#f87c0c`, vàng `#fdcb3c`, lỗ kem `#fff6dc` | khói cam mềm | |
| Nổ | lõi trắng, dải vàng `#ffd23c`, viền cam `#f0880c` | `#ffae2a` | khói nâu sẫm, giọt lửa văng có chấm khói |

## 3. Nhịp

- Tia: bắn tới trong 2 khung, giữ vài khung, **co từ phía nòng** (sợi tính trên cả tia rồi cắt, không co dồn lại).
- Va chạm: khối trắng nở nhanh rồi nhỏ, gai dài sống ngắn, đá văng ra theo `1 - e^(-6t)`, nảy, nhỏ dần muộn.
- Dải khói đạn: mọc sau đạn trong lúc bay, rồi bị cắt thành từng khúc từ phía nòng, khúc bốc lên và mỏng đi.
- Bụi: nở nhanh (`out_cubic`), đứng yên, rồi các múi nhỏ dần theo thứ tự khác nhau và tách thành cục rời.
- Nước: lưỡi bắn lên, rồi chìm và mỏng từ ngọn; giọt bay theo cung rồi rơi.
- Lửa nổ co nhanh, khói ở lại lâu hơn và bốc lên.

## 4. Kind

| Kind | Ảnh | Vai trò |
|---|---|---|
| `rf_beam` | rail gun (`style` wave / blade / loop) | primary |
| `rf_hit` | va chạm rail / laser (`style` rail / laser) | core |
| `rf_ray` | tia laser thẳng + sét quanh (vòng 3) | primary |
| `rf_bolt` | đạn laser (`style` lines / spray / dots / needle / ray) | primary |
| `rf_sparks` | tia lửa hàn | particles |
| `rf_explode` | vụ nổ | primary / core |
| `rf_muzzle` | chớp nòng (`smoke` > 0: quạt khói xám của súng phóng) | flash |
| `rf_trail` | dải khói của đạn ném (`fade` cut / flow) | smoke |
| `rf_shell` | đạn ném (`style` canister / boulder) | core |
| `rf_dust` | bụi bước chân / bụi rơi (`tone` light / dark / warm) | smoke / primary |
| `rf_splash` | nước bước chân / rơi | primary |

## 5. Đã áp vào

`force/beam` (`rail`, `rail_venom`, `rail_ember`, `laser`, `laser_rose`, `laser_ice`), `melee/polearm` (`lance`, `flame`, `needle`),
`ranged/siege` (`shell`, `mortar`, `catapult` và bản vệt liền `shell_flow`, `mortar_flow`, `catapult_flow`), `life/dash` (`dash`, `blaze`, `slide` = lướt nước, `shadow`).
Các kind vòng 1 (`railbeam`, `sparkhit`, `muzzleflash`, `smoketrail`, `fireball`, `celdust`, `plasma` trong `layers/blast.py`) vẫn còn nhưng không effect nào dùng nữa.

## 6. Cách kiểm

Đặt từng effect cạnh đúng ô của ảnh tham khảo, trên nền xám gần nền ảnh, chọn vài khung (bắn, chạm, tan). So: tỉ lệ trắng / viền / quầng, độ mảnh nét,
khoảng trống, tông phẳng của khói, hướng các sợi ngả. Xem cả `preview_game.gif` (cỡ trong game).

## 7. Vòng 3 (góp ý của Vinh, 2026-12-17)

- **Laser là tia sáng, không phải chùm sét.** Ảnh gốc vẽ MỘT tia rất thẳng đại diện cho laser, rồi thêm sét chạy quanh tia để tăng uy lực.
  Vòng 2 (`rf_beam`) trông như bó sợi sét. Nay dùng `rf_ray`: thân thẳng bề rộng đều, nhọn ở đầu; sét gãy khúc (`bolt_pts`) nằm hai bên tia,
  đổi hình mỗi 2 khung. Đạn laser ngắn dùng `rf_bolt style="ray"`: vệt thẳng dài, đầu to nhất, 2 sét mảnh quanh. `rf_beam` giữ lại, không effect nào dùng.
- **Đâm thương** (`melee/polearm` lance / flame / needle): làm lại cùng cách, tia mảnh thẳng + sét nhỏ, va chạm nhỏ, bỏ bụi ở tay.
- **Vệt đạn ném phải liền và mờ dần theo chiều bay.** Bay trái sang phải thì phần gần nòng mờ trước, mờ đều về phía đạn, không cắt khúc.
  Vật nặng (đá) cần vệt liền mạch, ít sợi. `rf_trail fade="flow"`: độ mờ theo từng điểm `op = 1 - (P - u)/flow`, vẽ thành mặt nạ alpha rồi làm mịn.
  Ba bản mới `shell_flow`, `mortar_flow`, `catapult_flow` giữ nguyên hiệu ứng khi chạm đất của bản gốc; bản cũ giữ để so 6 bản.
- **Lướt** (`life/dash`) được đánh giá ổn nhất: giữ nguyên.
- **Sau vòng 3:** công thành và 3 đạn laser được duyệt. Súng ray còn dày: tia rail nay mỏng và dẹt (`width` 6, viền 1.4, quầng 5), sét quanh mảnh hơn (`bolt_w` 1.3, quầng sét 2.5). Tham số mới của `rf_ray`: `core_rim`, `bolt_halo`, `halo2_k`.
