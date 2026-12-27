const I18N = {
  vi: {
    kicker: "CÀI ĐẶT ZALO BOT AI",
    title: "Zalo Bot",
    sub: "Nhận cảnh báo tức thì và điều khiển Antigravity CLI Control từ xa qua Zalo.",
    toggleAria: "Bật hoặc tắt Zalo Bot", expand: "Mở rộng", collapse: "Thu gọn",
    guideTitle: "Hướng dẫn nhanh 3 bước (Zalo Bot Manager)",
    g1: "Mở Zalo, tìm OA Zalo Bot Manager và tạo bot mới (tên bắt đầu bằng Bot ...).",
    g2: "Dán Bot Token vào ô bên dưới, bấm Kiểm tra Token rồi lưu lại.",
    g3: 'Nhấn "Bắt Chat ID tự động" và chat 1 câu bất kỳ trong Zalo Bot.',
    tokenLabel: "Bot Token", tokenPlaceholder: "Dán token từ Zalo Bot Manager...",
    show: "Hiện giá trị", hide: "Ẩn giá trị", verify: "Kiểm tra Token",
    chatIdLabel: "Chat ID chủ máy",
    chatIdPlaceholder: 'Nhấn "Bắt Chat ID tự động" và chat 1 câu bất kỳ trong Zalo Bot',
    detect: "Bắt Chat ID tự động", detecting: "Đang chờ tin... ({s}s)",
    eventsLabel: "Sự kiện thông báo",
    evApproval: "Không cho phép được (Duyệt tay / Lặp lỗi Allow)",
    evContinue: "Không tiếp tục được",
    evAwait: "Chờ lệnh", evDone: "Hoàn thành 100%",
    cmdsLabel: "Lệnh điều khiển từ Zalo (tự tùy chỉnh, nhiều từ khóa cách nhau bằng dấu phẩy)",
    cmdShot: "Chụp đa màn hình", cmdStatus: "Kiểm tra trạng thái", cmdHelp: "Hiện bảng lệnh",
    cmdHint: "Nhắn số 1, 2, lệnh tự đặt hoặc bất kỳ chữ gì bên Zalo để bot tự gửi Bảng lệnh nhanh.",
    save: "Lưu cài đặt", testMsg: "Gửi tin thử & bảng lệnh", testShot: "Chụp đa màn hình thử",
    saved: "Đã lưu cài đặt Zalo Bot.", sentMsg: "Đã gửi tin thử kèm bảng lệnh qua Zalo.",
    sentShot: "Đã chụp và gửi ảnh ({screens} màn · {w}x{h} · {kb} KB).",
    blackWarn: " Cảnh báo: ảnh có thể bị đen (màn hình khóa/sleep).", errPrefix: "Lỗi: ",
    needRestart: "Chưa nạp API Zalo Bot — hãy khởi động lại Antigravity CLI Control rồi tải lại trang.",
    extNeedReload: "Extension chưa nạp bản mới — mở opera://extensions (hoặc chrome://extensions) bấm Reload tiện ích Auto Click Confirm.",
    credit: "Phát triển bởi Vestormer",
    st: { listening: "Đang lắng nghe", unconfigured: "Chưa cấu hình", disabled: "Đã tắt", token_error: "Lỗi Token", reconnecting: "Đang kết nối lại", detecting: "Đang bắt Chat ID", offline: "Cần khởi động lại" }
  },
  en: {
    kicker: "ZALO BOT AI SETTINGS",
    title: "Zalo Bot",
    sub: "Receive instant alerts and control Antigravity CLI Control remotely via Zalo.",
    toggleAria: "Toggle Zalo Bot", expand: "Expand", collapse: "Collapse",
    guideTitle: "Quick 3-step setup (Zalo Bot Manager)",
    g1: "Open Zalo, find Zalo Bot Manager OA and create a bot (starts with Bot ...).",
    g2: "Paste the Bot Token below, click Verify Token, then save.",
    g3: 'Click "Auto-detect Chat ID" and send any message in Zalo Bot.',
    tokenLabel: "Bot Token", tokenPlaceholder: "Paste token from Zalo Bot Manager...",
    show: "Show value", hide: "Hide value", verify: "Verify Token",
    chatIdLabel: "Owner Chat ID",
    chatIdPlaceholder: 'Click "Auto-detect Chat ID" and send any message in Zalo Bot',
    detect: "Auto-detect Chat ID", detecting: "Waiting... ({s}s)",
    eventsLabel: "Notification events",
    evApproval: "Approval blocked (Manual / Allow failed)",
    evContinue: "Continue failed",
    evAwait: "Awaiting command", evDone: "Completed 100%",
    cmdsLabel: "Zalo remote commands (customizable, separate aliases with commas)",
    cmdShot: "Multi-screen capture", cmdStatus: "Check status", cmdHelp: "Show command menu",
    cmdHint: "Send 1, 2, your custom command, or any text on Zalo to receive the Quick Command Menu.",
    save: "Save settings", testMsg: "Send test & menu", testShot: "Test multi-screen shot",
    saved: "Zalo Bot settings saved.", sentMsg: "Test message & command menu sent.",
    sentShot: "Screenshot sent ({screens} screen · {w}x{h} · {kb} KB).",
    blackWarn: " Warning: frame looks black (locked/sleeping).", errPrefix: "Error: ",
    needRestart: "Zalo Bot API not loaded — restart Antigravity CLI Control and reload.",
    extNeedReload: "Extension still running old worker — open opera://extensions (or chrome://extensions) and click Reload on Auto Click Confirm.",
    credit: "Developed by Vestormer",
    st: { listening: "Listening", unconfigured: "Not configured", disabled: "Disabled", token_error: "Token error", reconnecting: "Reconnecting", detecting: "Detecting Chat ID", offline: "Restart required" }
  }
};

export const dict = () => (/^en\b/i.test(document.documentElement.lang || "") ? I18N.en : I18N.vi);

export async function apiReq(path, method = "GET", body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    const err = new Error(data?.error || ("HTTP " + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

export function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
