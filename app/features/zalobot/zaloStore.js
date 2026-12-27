import fs from "node:fs";
import path from "node:path";

export const DATA_FILE = path.resolve(import.meta.dirname, "../../data/zalobot.json");
export const DEF_EVENTS = { approval: true, continueFail: true, await: true, done: true };
export const DEF_CMDS = { shot: "/chup", status: "/status", help: "/help" };
export const COOLDOWN_MS = 15000;
export const DONE_DEDUPE_MS = 2000;

export const maskToken = (t) => (!t ? "" : (t.length <= 10 ? "****" : t.slice(0, 4) + "..." + t.slice(-4)));

export function scrubSecret(s, token) {
  const txt = String(s || "");
  return token && token.length >= 6 ? txt.split(token).join("***") : txt;
}

const cleanCmd = (v, fallback) => {
  const s = String(v ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  return s || fallback;
};

export function normalizeCfg(raw) {
  const ev = raw?.events || {};
  const cm = raw?.commands || {};
  return {
    enabled: Boolean(raw?.enabled),
    botToken: String(raw?.botToken || "").trim(),
    chatId: String(raw?.chatId || "").trim(),
    botName: String(raw?.botName || "").trim(),
    events: {
      approval: ev.approval !== false,
      continueFail: ev.continueFail !== false,
      await: ev.await !== false,
      done: ev.done !== false
    },
    commands: {
      shot: cleanCmd(cm.shot, DEF_CMDS.shot),
      status: cleanCmd(cm.status, DEF_CMDS.status),
      help: cleanCmd(cm.help, DEF_CMDS.help)
    }
  };
}

export function loadCfgFile() {
  if (!fs.existsSync(DATA_FILE)) return { cfg: normalizeCfg({}), err: null };
  try {
    return { cfg: normalizeCfg(JSON.parse(fs.readFileSync(DATA_FILE, "utf8"))), err: null };
  } catch (err) {
    return { cfg: normalizeCfg({}), err: err?.message || String(err) };
  }
}

export function saveCfgFile(cfg) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

export function createDedupe() {
  const map = new Map();
  return (key, windowMs) => {
    const now = Date.now(), prev = map.get(key) || 0;
    if (now - prev < windowMs) return false;
    map.set(key, now);
    if (map.size > 80) {
      for (const [k, ts] of map) if (now - ts > 60000) map.delete(k);
    }
    return true;
  };
}

const splitAliases = (spec) => String(spec || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export function matchCommand(rawText, commands = DEF_CMDS) {
  const full = String(rawText || "").trim().toLowerCase();
  if (!full) return null;
  const first = full.split(/\s+/)[0];
  const hit = (spec, extras) => {
    const list = [...splitAliases(spec), ...extras];
    return list.some((a) => full === a || first === a);
  };
  if (hit(commands.shot, ["1", "/screen"])) return "shot";
  if (hit(commands.status, ["2"])) return "status";
  if (hit(commands.help, ["0", "?", "menu", "/start"])) return "help";
  return "menu";
}

export function formatHelpMenu(commands = DEF_CMDS) {
  const c = { ...DEF_CMDS, ...(commands || {}) };
  return [
    "BẢNG LỆNH ZALO BOT AI",
    "",
    `📸 1 | ${c.shot} — Chụp màn hình`,
    `📊 2 | ${c.status} — Trạng thái & tab`,
    `📋 ? | ${c.help} — Xem bảng lệnh`,
    "",
    "💡 Nhắn nhanh 1, 2 hoặc ?"
  ].join("\n");
}

const ITALIC_NULL = "\u{1D62F}\u{1D636}\u{1D62D}\u{1D62D}";
const TAB_ICON = { done: "✅", warn: "⚠️", await: "📝", null: ITALIC_NULL };
const visWidth = (s) => {
  let w = 0;
  for (const ch of String(s || "")) {
    const cp = ch.codePointAt(0);
    if (cp === 0xFE0F || cp === 0x200D) continue;
    w += (cp === 0x26A0 || cp === 0x2705 || cp === 0x2757 || (cp >= 0x1F300 && cp <= 0x1FAFF)) ? 2 : 1;
  }
  return w;
};
const padVis = (s, w) => s + " ".repeat(Math.max(0, w - visWidth(s)));

export function formatStatus(st = {}, _port = 50101, _lastProgress = "Chưa có", tabsState = null) {
  const ext = st.ext || {};
  const parts = [
    ["Server", true],
    ["Tunnel", Boolean(st.tunnelInfo?.running || st.tunnelUrl)],
    ["Extension", Boolean(ext.connected)]
  ];
  const on = parts.filter(([, ok]) => ok).map(([n]) => n);
  const off = parts.filter(([, ok]) => !ok).map(([n]) => n);
  const connLine = !off.length
    ? `${on.join(" & ")}: Online ✅`
    : (on.length ? `${on.join(" & ")}: Online ✅ | ${off.join(" & ")}: Offline ❗` : `${off.join(" & ")}: Offline ❗`);
  let tabs = [];
  if (ext.connected) {
    if (tabsState?.updatedAt > 0 && Array.isArray(tabsState.tabs)) tabs = tabsState.tabs;
    else if (ext.geminiActive) tabs = [{ id: "1", status: "null" }];
  }
  const tabLines = [];
  if (!tabs.length) tabLines.push("[ Chưa có tab nào ]");
  else {
    const rows = [];
    for (let i = 0; i < tabs.length; i += 2) {
      rows.push(tabs.slice(i, i + 2).map((t, j) => `Tab ${i + j + 1}: ${TAB_ICON[t.status] || t.status || ITALIC_NULL}`));
    }
    const w0 = Math.max(...rows.map((r) => visWidth(r[0])));
    const w1 = Math.max(0, ...rows.map((r) => (r[1] ? visWidth(r[1]) : 0)));
    for (const r of rows) {
      tabLines.push(r[1] ? `[ ${padVis(r[0], w0)} | ${padVis(r[1], w1)} ]` : `[ ${padVis(r[0], w1 ? w0 + 3 + w1 : w0)} ]`);
    }
  }
  return [
    "TRẠNG THÁI ANTIGRAVITY CLI CONTROL",
    `=> ${connLine}`,
    `=> Gemini tab: ${tabs.length} Đang mở`,
    "",
    ...tabLines,
    "",
    "✅ : Hoàn thành",
    "⚠️ : Lỗi allow / tiếp tục",
    "📝 : Chờ lệnh",
    `${ITALIC_NULL} : Mở - Chưa có trạng thái`
  ].join("\n");
}

export function buildExtEvent(body = {}) {
  const type = String(body.type || "");
  const step = Number(body.step || 0), total = Number(body.total || 0), tabId = String(body.tabId || "0");
  if (type === "APPROVAL_EVENT" && (body.status === "MANUAL" || body.status === "FAILED")) {
    const tool = String(body.tool || "MCP").slice(0, 40);
    return {
      evGroup: "approval", isDone: false, key: `AP|${body.status}|${tabId}|${tool}`,
      progress: `Chờ duyệt (${tool})`,
      text: body.status === "MANUAL"
        ? `[Zalo Bot] KHÔNG THỂ CHO PHÉP — Cần duyệt tay${body.danger ? " [NGUY HIỂM]" : ""}: ${tool}`
        : `[Zalo Bot] KHÔNG THỂ CHO PHÉP — Bấm Allow thất bại: ${tool}`
    };
  }
  if (type === "CONTINUE_FAILED") {
    return {
      evGroup: "continueFail", isDone: false, key: `CF|${tabId}|${step}/${total}`,
      progress: `Lỗi tiếp tục (${step}/${total})`,
      text: `[Zalo Bot] KHÔNG THỂ TIẾP TỤC (${step}/${total}): ${String(body.reason || "Gửi Continue thất bại").slice(0, 120)}`
    };
  }
  if (type === "WORKFLOW_STEP") {
    if (body.kind === "done") return { evGroup: "done", isDone: true, key: `DONE|${tabId}|${step}/${total}`, progress: `Hoàn thành ${step}/${total}`, text: `[Zalo Bot] HOÀN THÀNH ${step}/${total} (100%)` };
    if (body.kind === "await") return { evGroup: "await", isDone: false, key: `WAIT|${tabId}|${step}/${total}`, progress: `Chờ lệnh (${step}/${total})`, text: `[Zalo Bot] CHỜ LỆNH tại mốc ${step}/${total}` };
  }
  return null;
}
