# Phòng thử VFX nguyên tố: công thức sét (Sét tái tạo và Sét 2, đã duyệt)

User duyệt "Sét tái tạo" và "Sét 2" ngày 2026-12-18 (vòng 13). Doc này gom công thức để làm lại hoặc dùng lại. Code: `tools/element_vfx_lab/vfx_elements.js`, khối `BURST 2` ("Sét tái tạo", dữ liệu `vfx_burst2_data.js`) và khối `LIGHTNING 2` ("Sét 2"). Lịch sử góp ý từng lần: `element-vfx-lab-guide.md` mục 2.9 và 2.13. Cấu hình lớp: §3 của guide.

## 1. "Sét tái tạo": sét đi kèm lửa

1. Tách từ cùng ảnh tham khảo của lửa (`ref/vfx/fire-smoke-burst/reference.gif`) bằng bộ tái tạo vector (`rebuild_burst2.py`): tia nhỏ báo trước, chớp chữ V, tia bay chéo, hai tia cong hai bên chân lửa và vòng sét sát đất.
2. Sét giữ mũi nhọn: làm mượt nhẹ hơn lửa và không làm mượt theo thời gian, vì mỗi tia chỉ sống một hai hình.
3. Màu: lõi trắng kem `#fff6dc`, viền cam `#ff9a3c`; quầng là hình sét làm nhòe hai tầng (`#ff8a2a` gần 9 px, `#ff4a12` xa 26 px), cộng sáng.
4. Nhịp: 25 hình mỗi giây, chớp chữ V ở hình 22 (khung va chạm), tia cong hai bên ở hình 25 đến 29.

## 2. "Sét 2": tia từ trời xuống

1. **Cách vẽ lấy từ "Sét tái tạo"**: mỗi hình là một khối phẳng, phần lớn là lõi trắng xanh `#f2fcff`, viền xanh `#5fc4ff` mảnh; mép rách mềm (mỗi bên bị đẩy ra vào theo nhiễu, lõi có nhiễu riêng); quầng là chính hình làm nhòe hai tầng (`#7fd8ff` gần 9 px, `#2a6cff` xa 26 px), cộng sáng. Không làm tối nền.
2. **Hình tia**: gấp khúc từ trời xuống chân mục tiêu qua 7 đến 9 nút; mỗi khúc cong lượn (bezier bậc hai) hoặc thẳng có một chỗ gãy nhỏ, thỉnh thoảng lùi ngược một đoạn ngắn. Lắc ngang tối đa 30 px, đỉnh lệch khỏi mục tiêu tối đa 35 px. To nhất trên trời, nhỏ dần thành mũi nhọn ở chân; độ dày theo nhiễu chậm, 2 đến 3 chỗ thắt như dải xoắn; mép có 6 đến 10 khía hoặc gai nhọn. Hình tham khảo: `ref/vfx/lightning/shape-ref-fork.png`, `shape-ref-jagged.png`, `shape-ref-ribbon.png`; bộ tia vector `ref/vfx/lightning/bolt-sheet.png`.
3. **Phần kèm**: 3 đến 5 nhánh rẽ thõng xuống (không chĩa lên trời), gần nửa chẻ đôi; 2 đến 3 móc cong nhỏ; đôi khi một sợi mảnh tách ra rồi nhập lại; 2 đến 3 nhánh con vẩy ngang gần đất; 2 đến 4 mảnh sét rời cạnh tia. Mỗi phần nhớ điểm nó mọc trên tia: hiện khi tia đi qua, rút khi tia rút qua.
4. **Chạm đất không có chớp toé**: chỉ có mảnh sét nhỏ văng ra từ chân và đất nứt.
5. **Vết nứt**: hàm `crackPoly` chung với Đất 2 và 3, đổi màu: lòng `#0d1530`, thành xa `#264a80`, môi `#93ccff`, lòng sáng `#f2fdff` rồi `#5cc6ff` rồi `#2650d8`; điện dư nháy dọc rãnh.
6. **Nhịp**: tia hiện từ trên xuống trong 0,03 s, sáng 0,1 s (nháy theo 25 hình mỗi giây), rồi tắt liền một mạch trong 0,2 s: phần dưới rút trước, phần trên mất sau, đầu cụt luôn nhọn. Đánh lại một lần, hình mới, yếu hơn, sau khi tia đầu đã tắt hẳn.

## 3. Lỗi đã sửa và quy tắc rút ra

| Lỗi | Cách sửa |
|---|---|
| Làm tối nền khi đánh | Bỏ, sét chỉ cộng sáng |
| Dải ba tông góc vát, chớp sao, vòng elip tím | Bỏ, dùng cách vẽ của "Sét tái tạo" |
| Chớp toé ở chân thừa | Bỏ, chỉ giữ mảnh văng và đất nứt |
| Tia vỡ thành mảnh trôi ra khi tắt | Tắt liền một mạch từ dưới lên |
| Tia đơn điệu | Nút, khúc cong hoặc gãy, chỗ thắt, khía, nhánh thõng xuống |
| Tia lắc quá nhiều | Lắc ngang tối đa 30 px, đỉnh lệch tối đa 35 px |

Quy tắc: khi user khen cách vẽ của một hiệu ứng, giữ nguyên cách vẽ (khối, viền, mép, quầng, cách vỡ) và chỉ thay hình và màu.
