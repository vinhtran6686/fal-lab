# briar_warden history
| Ngày | Still | Model | Chi phí | Điểm | Ghi chú |
|---|---|---|---|---|---|
| 2026-12-13 | master_v01 | gpt-image-2 low | ~0,0153 USD | 8,5 | prompt master_p01; một lần vẽ |
| 2026-12-13 | icon_v01 | gpt-image-2 low | ~0,0146 USD | 8 | --ref master_v01; prompt icon_p01 |
| 2026-12-13 | pose_skill_shield_slam_v01 | gpt-image-2 low | ~0,0157 USD | 8,5 | --ref master_v01; prompt p01 |
| 2026-12-13 | pose_skill_thorn_burst_v01 | gpt-image-2 low | ~0,0156 USD | 8 | --ref master_v01; prompt p01 |
| 2026-12-13 | run_side t01 | h3-max-turbo 480P 4 s | ~0,06 USD | 8 | từ master; kept, đưa vào bảng 13 khung |
| 2026-12-13 | attack_side t01 | h3-max-turbo 480P 4 s | ~0,06 USD | 7,5 | gate extra fail vì vệt trăng khuyết do mô hình vẽ; accept --window 0:106 rồi xóa vật thể tự động; xem lại 6 khung |
| 2026-12-13 | skill_shield_slam t01 | h3-max-turbo 480P 4 s | ~0,06 USD | 8,5 | endStill = pose_skill_shield_slam_v01; kept |
| 2026-12-13 | fx_shield_slam | lib-fx impact/quake/slam | 0 | - | palette nature |
