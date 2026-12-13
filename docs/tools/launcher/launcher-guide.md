# Launcher: mở công cụ bằng một lệnh

`tools/launcher/launch.mjs`, gọi qua `package.json` ở gốc repo. Chỉ cần Node (không cài gói npm nào) và Python 3.10+.

## Dùng

```
npm start                 hiện menu, gõ 1 hoặc 2 rồi Enter (Enter trống = 1)
npm start -- hub          mở thẳng một công cụ: hub | studio
npm run hub               cùng việc đó (npm run studio)
npm start -- hub --no-browser   chạy server (hoặc kiểm tra nó đang chạy) mà không mở tab trình duyệt
```

Nếu PowerShell báo `npm.ps1 cannot be loaded because running scripts is disabled`, gõ `npm.cmd start`, hoặc cho phép script một lần: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

| Số | Công cụ | Cổng | Chạy |
|---|---|---|---|
| 1 | Asset Hub | 8766 | `tools/asset_hub/server.py`; Frame Tuner là một tab của Hub (Hub tự chạy `tools/frame_tuner/serve.py` ở 8767 khi mở tab) |
| 2 | Rig & Pose Studio | 8765 | `tools/studio/server.py` (mở `azure_blade` như khi chạy tay) |

Ctrl+C trong terminal để dừng server.

## Launcher làm gì

1. Nếu công cụ đang chạy (cổng trả lời), launcher chỉ mở lại trình duyệt rồi thoát.
2. Tìm Python: `%LOCALAPPDATA%\Programs\Python\Python31x\python.exe` trước, sau đó `python`, `python3`, `py`. Bản giả của Microsoft Store bị bỏ qua.
3. Hub và Studio cần numpy, scipy và Pillow. Nếu thiếu, launcher in ra lệnh `pip` để cài. Hub thiếu ffmpeg thì chỉ cảnh báo (tab Frame Tuner không tách được clip mới), công cụ vẫn mở.
4. Chạy server với `PYTHONUTF8=1`, rồi mở trình duyệt khi server đã trả lời.

## Thêm một công cụ

Thêm một mục vào `TOOLS` trong `launch.mjs`. Mỗi mục gồm tên, mô tả, cổng, đường dẫn để kiểm tra server đã chạy chưa, thư mục chạy, tham số và gói cần có. Sau đó thêm mục đó vào `ORDER` và bảng ở trên.
