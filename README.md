# Zalo Bot AI — Gemini to CLI

**🇺🇸 English** | [🇻🇳 Tiếng Việt](./README.vi.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Version: v1.0.0](https://img.shields.io/badge/Version-v1.0.0-00E5FF.svg)
![Requires: Antigravity CLI Control](https://img.shields.io/badge/Requires-Antigravity%20CLI%20Control-7C3AED.svg)
![Platform: Windows](https://img.shields.io/badge/Platform-Windows-0078D6.svg)

<p align="center">
  <img src="./assets/banner.png" width="760" alt="Zalo Bot AI — Gemini to CLI" />
</p>

A companion **Zalo Bot add-on** designed exclusively for **Antigravity CLI Control** — delivering instant workflow notifications, desktop screenshot capture, and remote status monitoring right in Zalo.

> [!IMPORTANT]
> **Paired Project Required:** This repository works **together with and strictly requires [Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** to be installed and running first. It cannot operate standalone without Antigravity CLI Control.

---

## ✨ Key Features

- **Instant Zalo Status Notifications:** Automatically alerts you on Zalo when your Chatbot ↔ CLI workflow pauses at `Awaiting Command`, requires manual approval, encounters an error, or reaches `100% Completed`.
- **Direct Desktop Screenshot Capture:** Includes the lightweight `zaloCapture.exe` capture utility to snap and send your computer screen directly to Zalo for visual monitoring.
- **Remote Status Monitoring:** Quickly check the live state of your local **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** bridge and active AI sessions from anywhere.
- **Lightweight Windows Launcher:** Ships with `Zalo bot AI  Gemini to CLI.exe` for seamless integration with the Antigravity CLI Control plugin ecosystem.

---

## 💻 System Requirements

- **OS:** Windows 10 / 11 (64-bit)
- **Required Host App:** **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** installed and running locally
- **Messaging:** Zalo Bot configuration

---

## 🚀 Quick Start (Windows)

1. Install and run **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** first.
2. Clone this repository:
   ```powershell
   git clone https://github.com/Vestormer/Zalo-bot-AI-Gemini-to-CLI.git
   ```
3. Launch **`Zalo bot AI  Gemini to CLI.exe`** and configure your Zalo Bot connection in the control panel.

---

## 🔒 Security & Privacy

- **Local Bridge Sync:** Communicates strictly with your local `Antigravity-CLI-Control` instance.
- **Zero Secret Tracking:** Runtime data (`data/`, `app/data/`), config files (`*config*.json`), cookies, sessions, `.env*`, keys, and `Backup/` are excluded via `.gitignore`.

---

## ☕ Support the Author

If this free open-source tool saves you time or helps your daily workflow, you can support the author by starring ⭐ the repository or buying me a coffee:

<details>
<summary><strong>☕ Buy Me a Coffee (Vietnam Bank / VietQR)</strong></summary>

<p align="center">
  <br />
  <img src="./assets/qr-donate.jpg" width="240" alt="Support Vestormer via VietQR" />
  <br />
  <sub>Scan with any Vietnamese banking app (VietQR). Every coffee helps keep these tools free &amp; actively maintained — thank you! ❤️</sub>
</p>

</details>

---

## 📜 Credits & License

- **License:** [MIT License](./LICENSE) — `Copyright (c) 2026 Vestormer`
- **Architecture:** Companion Zalo Bot plugin built exclusively for **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** on Windows.
- **Disclaimer & Trademarks:** Independent community open-source project; not affiliated with, endorsed by, or sponsored by Google, Antigravity, or Zalo. Provided **"AS IS"** under the MIT License. *Google, Gemini, Antigravity, Zalo, and Windows are trademarks of their respective owners.*

<p align="center">
  <img src="./assets/logo.png" width="96" alt="Vestormer Logo" />
  <br />
  <sub>Built with passion by Vestormer · MIT License</sub>
</p>
