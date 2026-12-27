# Zalo Bot Add-on — Antigravity CLI Control Cyberpunk

Tác giả: **Vestormer** · Plug-and-play · `0` thư viện npm ngoài · Không cần quyền Admin · GPU `< 10%`.

## 1. Tính năng
- **Báo tin chữ thời gian thực** (gói Basic miễn phí `3.000` tin/tháng, không tự gửi ảnh):
  - **Không thể cho phép:** cần duyệt tay lệnh nhạy cảm (`MANUAL`) hoặc bấm `Allow` thất bại (`FAILED`).
  - **Không thể tiếp tục:** gửi `Continue` thất bại.
  - **Chờ lệnh:** `WORKFLOW_STEP` loại `await`.
  - **Hoàn thành (ưu tiên cao nhất):** `WORKFLOW_STEP` loại `done` (`100%`).
- **Điều khiển từ xa 24/7 qua long-polling** (không cần Webhook / Tunnel công khai):
  - `1` (tùy chỉnh được) — chụp toàn bộ đa màn hình ra JPEG nhẹ, gửi thẳng qua Zalo rồi xóa ngay tệp tạm.
  - `2` (tùy chỉnh được) — trạng thái server CLI Control, Tunnel, Extension / Gemini và tiến độ đa tab.
  - `?` (tùy chỉnh được) — xem bảng lệnh nhanh.
  - Chỉ phản hồi đúng `chat_id` chủ máy đã cấu hình; bỏ qua hoàn toàn người lạ.

## 2. Tạo bot trên Zalo
1. Mở Zalo → tìm OA **Zalo Bot Manager** → tạo bot mới (tên bắt đầu bằng `Bot ...`).
2. Sao chép **Bot Token**.
3. Sau khi cài Add-on, dán Token vào thẻ **Zalo Bot** (trên bảng **Phiên hội thoại CLI**), bấm **Kiểm tra Token**, nhấn **Bắt Chat ID tự động** và chat 1 câu bất kỳ trong Zalo Bot → **Lưu cài đặt**.

## 3. Cài đặt & Gỡ bỏ
- **Cài đặt:** chạy `Zalo bot AI  Gemini to CLI.exe` (mặc định trỏ vào `%LOCALAPPDATA%\AntigravityCLIControl`). Hoặc chạy dòng lệnh: `node app/scripts/install.mjs --target "<duong-dan>" --yes`.
  - Tự sao lưu các tệp Host vào `Backup/zalobot-install-...` trước khi chèn móc nối idempotent.
  - Giữ nguyên `app/data/zalobot.json` nếu đã tồn tại.
- **Kích hoạt:** khởi động lại Antigravity CLI Control và nhấn Reload Extension trong `opera://extensions` (hoặc `chrome://extensions`).
- **Gỡ bỏ:** bấm **Gỡ cài đặt** trên giao diện cài đặt (hoặc chạy `node app/scripts/uninstall.mjs` với `--keep-data` / `--delete-data`).

## 4. Lưu ý bảo mật & hạn mức
- Toàn bộ API `/api/ext/event` và `/api/zalobot/*` chạy nội bộ sau `isLocalOnly`, không lộ ra Cloudflare Tunnel.
- Ảnh chụp tạm luôn được xóa trong khối `finally` ngay sau khi gửi hoặc lỗi.
