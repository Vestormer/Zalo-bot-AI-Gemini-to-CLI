# Zalo Bot AI — Gemini to CLI

[🇺🇸 English](./README.md) | **🇻🇳 Tiếng Việt**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Version: v1.0.0](https://img.shields.io/badge/Version-v1.0.0-00E5FF.svg)
![Requires: Antigravity CLI Control](https://img.shields.io/badge/Requires-Antigravity%20CLI%20Control-7C3AED.svg)
![Platform: Windows](https://img.shields.io/badge/Platform-Windows-0078D6.svg)

<p align="center">
  <img src="./assets/banner.png" width="760" alt="Zalo Bot AI — Gemini to CLI" />
</p>

**Tiện ích Zalo Bot mở rộng** thiết kế dành riêng cho **Antigravity CLI Control** — hỗ trợ gửi thông báo trạng thái tức thì, chụp màn hình máy tính và kiểm tra tình trạng hoạt động từ xa ngay trên Zalo.

> [!IMPORTANT]
> **Dự án đi chung (Bắt buộc):** Mã nguồn này **dùng chung và chỉ hoạt động khi cài cùng [Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)**. Hãy cài đặt và khởi chạy `Antigravity-CLI-Control` trước khi sử dụng Zalo Bot này.

---

## ✨ Tính Năng Nổi Bật

- **Thông báo trạng thái tức thì qua Zalo:** Tự động gửi cảnh báo về Zalo khi tiến trình Chatbot ↔ CLI chuyển sang `Chờ lệnh`, cần duyệt thủ công, gặp sự cố hoặc `Hoàn thành 100%`.
- **Chụp màn hình trực tiếp:** Tích hợp sẵn tiện ích `zaloCapture.exe` giúp chụp và gửi ảnh màn hình máy tính về Zalo để theo dõi trực quan.
- **Kiểm tra trạng thái từ xa:** Theo dõi nhanh tình trạng cầu nối cục bộ **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** và các phiên AI đang chạy ngay cả khi không ngồi trước máy.
- **Khởi chạy gọn nhẹ trên Windows:** Đóng gói kèm `Zalo bot AI  Gemini to CLI.exe`, tích hợp mượt với hệ sinh thái plugin của Antigravity CLI Control.

---

## 💻 Yêu Cầu Hệ Thống

- **Hệ điều hành:** Windows 10 / 11 (64-bit)
- **Ứng dụng nền bắt buộc:** **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** đã cài đặt và đang chạy cục bộ
- **Kết nối:** Cấu hình Zalo Bot

---

## 🚀 Bắt Đầu Nhanh (Windows)

1. Cài đặt và khởi chạy trước **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)**.
2. Tải mã nguồn về máy:
   ```powershell
   git clone https://github.com/Vestormer/Zalo-bot-AI-Gemini-to-CLI.git
   ```
3. Mở **`Zalo bot AI  Gemini to CLI.exe`** và cấu hình kết nối Zalo Bot trên giao diện quản trị.

---

## 🔒 Bảo Mật & Quyền Riêng Tư

- **Đồng bộ cầu nối cục bộ:** Giao tiếp trực tiếp với phiên `Antigravity-CLI-Control` trên máy của bạn.
- **Không theo dõi tệp nhạy cảm:** Dữ liệu runtime (`data/`, `app/data/`), cấu hình (`*config*.json`), cookie, phiên đăng nhập, `.env*`, khóa và `Backup/` đều được loại trừ qua `.gitignore`.

---

## ☕ Ủng Hộ Tác Giả

Nếu phần mềm mã nguồn mở miễn phí này giúp ích cho công việc hằng ngày của bạn, hãy tặng dự án một ngôi sao ⭐ hoặc mời tác giả một ly cà phê để tiếp thêm động lực duy trì và cập nhật nhé:

<details>
<summary><strong>☕ Mời tác giả ly cà phê (Quét mã VietQR)</strong></summary>

<p align="center">
  <br />
  <img src="./assets/qr-donate.jpg" width="240" alt="Ủng hộ Vestormer qua VietQR" />
  <br />
  <sub>Quét bằng ứng dụng ngân hàng bất kỳ (VietQR). Mọi sự ủng hộ dù nhỏ đều là nguồn động lực rất lớn — cảm ơn bạn thật nhiều! ❤️</sub>
</p>

</details>

---

## 📜 Ghi Nhận & Bản Quyền

- **Bản quyền:** [MIT License](./LICENSE) — `Copyright (c) 2026 Vestormer`
- **Kiến trúc:** Plugin Zalo Bot đồng hành xây dựng riêng cho **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** trên Windows.
- **Tuyên bố miễn trừ & Thương hiệu:** Dự án mã nguồn mở cộng đồng độc lập, không trực thuộc, không liên kết và không được bảo trợ bởi Google, Antigravity hoặc Zalo. Được cung cấp theo nguyên trạng (**"AS IS"**) dưới giấy phép MIT. *Google, Gemini, Antigravity, Zalo và Windows là thương hiệu thuộc chủ sở hữu tương ứng.*

<p align="center">
  <img src="./assets/logo.png" width="96" alt="Vestormer Logo" />
  <br />
  <sub>Built with passion by Vestormer · MIT License</sub>
</p>
