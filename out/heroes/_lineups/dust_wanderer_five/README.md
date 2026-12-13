# dust_wanderer_five: 5 bản clone của dust_wanderer master_v02, 5 skill khác nhau
Phương pháp: `docs/scripts/lineup/lineup-heroes-from-masters.md` (ghép bằng code, 5x1, cao 0,24 ô, chân 0,70).
- `source/design/lineup_input.png`: 5 bản master_v02 (2560x1440).
- `source/video/skills_t01/`: clip 768P 4 s (0,12 USD) và `job.json`; prompt: `source/video/prompts/skills_five_p01.txt`.
- Con 1 bổ dọc, 2 chém chéo lên có bước lao, 3 nhảy đâm xuống, 4 đâm thẳng, 5 combo 2 đòn tự chọn. Chờ người dùng chọn con để tách khung.
- Lưu ý: hero 3 có vệt trắng-hồng cần xoá; hero 2-3 bắt đầu muộn.
- Lần 2 (`skills_t02`, prompt `skills_five_p02.txt`, 0,12 USD): theo mô tả người dùng: con 3 giữ nguyên; con 1 hất kiếm sau lưng, đập xuống, kiếm gần ngang đất; con 2 rê kiếm + bước + chém lên cao; con 4 lùi chân hạ gối, đâm hai tay; con 5 chém liên tiếp. Cả 5 bắt đầu cùng lúc (thêm câu "start at the very first moment" vào prompt).
- Chọn (2026-12-14): skill 3 từ `skills_t01`; skill 1 và 4 từ `skills_t02`. Đã tách mọi khung (107 khung/con, `lineup_split.py --step 1 --own-cell`) vào `.work/split_t01/s3`, `.work/split_t02/s1`, `.work/split_t02/s4` (git bỏ qua).
- Bản làm lại skill 2 và 5: `skills_t07` (một clip hai con, 480P 4 s, đầu vào `source/design/lineup_input_two.png`, prompt `skills_two_p06.txt`; người dùng duyệt 2026-12-14). Clip này đã được chép vào `out/heroes/dust_wanderer/source/video/skills_two_t07.mp4` (+ `.json`, prompt) làm video gốc của nhân vật; chưa tách khung. `skills_t01` (skill 3) và `skills_t02` (skill 1, 4) giữ lại vì là nguồn của các skill đã chọn. Các lần t03-t06 không duyệt đã xoá. Quy tắc viết prompt: `docs/scripts/lineup/lineup-heroes-skill-design.md`.
