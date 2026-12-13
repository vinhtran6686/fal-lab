# Redesign Board

Trang web (artifact của Claude, mở được trên điện thoại) để xem mọi phiên bản của từng pose nhân vật, so sánh, chọn bản chính và gửi yêu cầu vẽ lại cho Claude. `index.html` là bản đang đăng; ảnh thu nhỏ (`img/*.webp`), `poses.json` (danh sách pose) và `suggest.json` (gợi ý prompt) được làm tay trong phiên Claude khi đăng (chưa có script dựng trong repo), không lưu trong git. Gợi ý: `python scripts/llm_assist.py suggest ...`. Sản phẩm, luồng, chi phí, kế hoạch: `docs/tools/redesign_board/redesign-board-product.md`.
