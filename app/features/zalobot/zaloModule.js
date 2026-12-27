import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { deleteWebhook, getMe, getUpdates, sendChatAction, sendMessage, sendPhoto } from "./zaloApi.js";
import {
  COOLDOWN_MS, DONE_DEDUPE_MS, buildExtEvent, createDedupe, formatHelpMenu, formatStatus,
  loadCfgFile, maskToken, matchCommand, normalizeCfg, saveCfgFile, scrubSecret
} from "./zaloStore.js";
import { createTabsTracker } from "./zaloTabs.js";

const CAPTURE_EXE = path.resolve(import.meta.dirname, "zaloCapture.exe");
const shouldSend = createDedupe();
const seenMsgIds = new Set();
const tabs = createTabsTracker();

let cfg = normalizeCfg({});
let hostCtx = { getState: () => ({}), addLog: () => {}, broadcast: () => {}, port: 50101 };
let captureFn = runCaptureExe, status = "unconfigured", statusReason = "", lastProgress = "Chưa có";
let loopAc = null, loopSeq = 0, detecting = false, detectAc = null;

const scrub = (s) => scrubSecret(s, cfg.botToken);
const pushLog = (kind, msg) => { try { hostCtx.addLog?.("zalobot", kind, scrub(msg).slice(0, 180)); } catch {} };
function publicState() {
  const ext = hostCtx.getState?.()?.ext || {};
  return {
    enabled: cfg.enabled, botToken: cfg.botToken, hasToken: Boolean(cfg.botToken),
    tokenMask: maskToken(cfg.botToken), chatId: cfg.chatId, botName: cfg.botName,
    events: { ...cfg.events }, commands: { ...cfg.commands },
    status, statusReason: scrub(statusReason), lastProgress,
    tabsCount: tabs.getMergedTabsState().tabs.length, extDiag: tabs.getDiag(), extNeedsReload: tabs.needsExtReload(ext)
  };
}

function runCaptureExe() {
  return new Promise((resolve, reject) => {
    execFile(CAPTURE_EXE, [],
      { timeout: 25000, windowsHide: true, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
        const last = String(stdout || "").trim().split(/\r?\n/).filter(Boolean).at(-1) || "";
        let meta = null;
        try { meta = last ? JSON.parse(last) : null; } catch {}
        if (meta?.ok && meta.path) return resolve(meta);
        reject(new Error(meta?.error || (stderr || err?.message || "Capture failed").slice(0, 160)));
      });
  });
}

async function captureAndSend(token, chatId) {
  await sendChatAction(token, chatId, "upload_photo");
  const meta = await captureFn();
  try {
    const buf = fs.readFileSync(meta.path);
    const cap = `${meta.screens || 1} màn hình · ${meta.width}x${meta.height} · ${Math.round(buf.length / 1024)} KB` +
      (meta.looksBlack ? " (Cảnh báo: màn hình có thể bị khóa/đen)" : "");
    await sendPhoto(token, chatId, buf, "screen.jpg", cap);
    return { screens: meta.screens || 1, width: meta.width, height: meta.height, bytes: buf.length, looksBlack: Boolean(meta.looksBlack) };
  } finally {
    try { if (meta?.path && fs.existsSync(meta.path)) fs.unlinkSync(meta.path); } catch {}
  }
}

async function handleOwnerCommand(u) {
  const action = matchCommand(u.text, cfg.commands);
  if (!action) return;
  try {
    if (action === "shot") {
      const r = await captureAndSend(cfg.botToken, cfg.chatId);
      pushLog("cmd:shot", `${r.screens} màn ${r.width}x${r.height} (${Math.round(r.bytes / 1024)} KB)`);
    } else if (action === "status") {
      await sendMessage(cfg.botToken, cfg.chatId, formatStatus(hostCtx.getState?.(), hostCtx.port, lastProgress, tabs.getMergedTabsState()));
      pushLog("cmd:status", "Đã gửi trạng thái");
    } else {
      await sendMessage(cfg.botToken, cfg.chatId, formatHelpMenu(cfg.commands));
      pushLog("cmd:menu", "Đã gửi bảng lệnh nhanh");
    }
  } catch (err) {
    if (err?.statusCode === 401) { status = "token_error"; statusReason = err.message; stopLoop(); }
    pushLog("cmd:" + action, err?.message || String(err));
  }
}

const sleepAbort = (ms, signal) => new Promise((resolve) => {
  if (signal.aborted) return resolve();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => { clearTimeout(t); resolve(); }, { once: true });
});

function stopLoop() { loopSeq += 1; try { loopAc?.abort(); } catch {} loopAc = null; }
function syncLoop() {
  stopLoop();
  if (!cfg.botToken || !cfg.chatId) { status = "unconfigured"; statusReason = ""; return; }
  if (!cfg.enabled) { status = "disabled"; statusReason = ""; return; }
  if (detecting) return;
  const seq = loopSeq, ac = new AbortController();
  loopAc = ac; status = "listening"; statusReason = "";
  (async () => {
    try { await deleteWebhook(cfg.botToken, { signal: ac.signal }); }
    catch (err) { if (err?.statusCode === 401) { status = "token_error"; statusReason = err.message; pushLog("poll", "Token lỗi 401"); return; } }
    let backoff = 3000;
    while (seq === loopSeq && !ac.signal.aborted && !detecting) {
      try {
        const t0 = Date.now(), updates = await getUpdates(cfg.botToken, { timeout: 30, signal: ac.signal });
        if (seq !== loopSeq || ac.signal.aborted) break;
        if (!updates.length && Date.now() - t0 < 500) await sleepAbort(250, ac.signal);
        status = "listening"; statusReason = ""; backoff = 3000;
        for (const u of updates) {
          if (u.messageId && seenMsgIds.has(u.messageId)) continue;
          if (u.messageId) { seenMsgIds.add(u.messageId); if (seenMsgIds.size > 120) seenMsgIds.delete(seenMsgIds.values().next().value); }
          if (String(u.chatId) === String(cfg.chatId)) await handleOwnerCommand(u);
        }
      } catch (err) {
        if (seq !== loopSeq || ac.signal.aborted || detecting) break;
        if (err?.statusCode === 401) { status = "token_error"; statusReason = err.message; pushLog("poll", "Token không hợp lệ (401)"); break; }
        status = "reconnecting"; statusReason = err?.message || "Mất kết nối";
        pushLog("poll", `Thử lại sau ${Math.round(backoff / 1000)}s (${err?.statusCode || "net"})`);
        await sleepAbort(backoff, ac.signal);
        backoff = Math.min(60000, backoff * 2);
      }
    }
  })();
}

export function initZaloBot(ctx = {}) {
  hostCtx = { ...hostCtx, ...ctx };
  if (typeof ctx.captureFn === "function") captureFn = ctx.captureFn;
  const loaded = loadCfgFile(); cfg = loaded.cfg;
  if (loaded.err) pushLog("cfg", "Không đọc được cấu hình: " + loaded.err);
  status = !cfg.botToken || !cfg.chatId ? "unconfigured" : (!cfg.enabled ? "disabled" : status);
  syncLoop();
}

export function stopZaloBot() { stopLoop(); try { detectAc?.abort(); } catch {} }

export async function handleExtEvent(body = {}) {
  if (body?.type === "TABS_SYNC" && Array.isArray(body.tabs)) {
    tabs.recordTabSync(body.sourceId, body.tabs);
    return { ok: true, handled: true, silent: true };
  }
  tabs.recordEventTab(body);
  const ev = buildExtEvent(body);
  if (!ev) return { ok: true, handled: false };
  tabs.markEvent(body.type, body.kind);
  lastProgress = ev.progress;
  if (!cfg.enabled || !cfg.botToken || !cfg.chatId) { tabs.markSkip("inactive"); return { ok: true, handled: false, reason: "inactive" }; }
  if (!cfg.events[ev.evGroup]) { tabs.markSkip("filtered"); return { ok: true, handled: false, reason: "filtered" }; }
  if (!shouldSend(ev.key, ev.isDone ? DONE_DEDUPE_MS : COOLDOWN_MS)) { tabs.markSkip("dedupe"); return { ok: true, handled: false, reason: "dedupe" }; }
  try {
    await sendMessage(cfg.botToken, cfg.chatId, ev.text);
    tabs.markSkip("");
    pushLog("ev:" + ev.evGroup, ev.text.replace("[Zalo Bot] ", ""));
    return { ok: true, handled: true };
  } catch (err) {
    if (err?.statusCode === 401) { status = "token_error"; statusReason = err.message; stopLoop(); }
    pushLog("ev:" + ev.evGroup, err?.message || String(err));
    return { ok: false, handled: false, error: scrub(err?.message || "Send failed") };
  }
}

async function detectChatId(token) {
  if (detecting) throw new Error("Đang chạy bắt Chat ID");
  detecting = true; const prevStatus = status; status = "detecting"; stopLoop();
  const ac = new AbortController(); detectAc = ac; const deadline = Date.now() + 30000;
  try {
    await sleepAbort(150, ac.signal);
    try { await deleteWebhook(token, { signal: ac.signal }); } catch (err) { if (err?.statusCode === 401) throw err; }
    while (Date.now() < deadline && !ac.signal.aborted) {
      const rem = Math.max(2, Math.min(10, Math.ceil((deadline - Date.now()) / 1000)));
      const msg = (await getUpdates(token, { timeout: rem, signal: ac.signal })).find((u) => u.chatId);
      if (msg) { pushLog("detect", `Bắt được Chat ID ${msg.chatId}`); return { chatId: msg.chatId, fromName: msg.fromName, text: msg.text.slice(0, 60) }; }
    }
    throw new Error("Hết 30s chưa thấy tin nhắn nào gửi tới bot");
  } finally { detectAc = null; detecting = false; status = prevStatus; syncLoop(); }
}

export async function handleApi(req, res, pathname, body, sendJson) {
  const b = body || {};
  try {
    if (req.method === "GET" && pathname === "/api/zalobot/config") return sendJson(res, 200, { ok: true, ...publicState() });
    if (req.method === "POST" && pathname === "/api/zalobot/config") {
      const hasTok = Object.prototype.hasOwnProperty.call(b, "botToken");
      const nextTok = b.clearToken === true ? "" : (hasTok ? String(b.botToken || "").trim() : cfg.botToken);
      cfg = normalizeCfg({
        enabled: b.enabled ?? cfg.enabled, botToken: nextTok, chatId: b.chatId ?? cfg.chatId,
        botName: nextTok !== cfg.botToken ? "" : cfg.botName,
        events: { ...cfg.events, ...(b.events || {}) }, commands: { ...cfg.commands, ...(b.commands || {}) }
      });
      saveCfgFile(cfg); if (!detecting) syncLoop(); pushLog("cfg", "Đã lưu cấu hình");
      return sendJson(res, 200, { ok: true, ...publicState() });
    }
    if (req.method === "POST" && pathname === "/api/zalobot/verify") {
      const tok = String(b.botToken || "").trim() || cfg.botToken, me = await getMe(tok);
      const botName = String(me?.display_name || me?.account_name || me?.username || me?.name || "Zalo Bot");
      if (!b.botToken || tok === cfg.botToken) { cfg.botName = botName; saveCfgFile(cfg); }
      pushLog("verify", "OK: " + botName);
      return sendJson(res, 200, { ok: true, botName });
    }
    if (req.method === "POST" && pathname === "/api/zalobot/detect-chat-id") {
      const tok = String(b.botToken || "").trim() || cfg.botToken;
      if (!tok) return sendJson(res, 400, { ok: false, error: "Chưa có Bot Token" });
      return sendJson(res, 200, { ok: true, ...(await detectChatId(tok)) });
    }
    if (req.method === "POST" && (pathname === "/api/zalobot/test-message" || pathname === "/api/zalobot/test-screenshot")) {
      const tok = String(b.botToken || "").trim() || cfg.botToken, cid = String(b.chatId || "").trim() || cfg.chatId;
      if (!tok || !cid) return sendJson(res, 400, { ok: false, error: "Thiếu Bot Token hoặc Chat ID" });
      if (pathname.endsWith("test-message")) {
        await sendMessage(tok, cid, "[Zalo Bot] Kết nối Antigravity CLI Control thành công!\n\n" + formatHelpMenu(b.commands || cfg.commands));
        pushLog("test:msg", "Đã gửi tin thử kèm bảng lệnh");
        return sendJson(res, 200, { ok: true });
      }
      const r = await captureAndSend(tok, cid);
      pushLog("test:shot", `${r.screens} màn ${r.width}x${r.height}`);
      return sendJson(res, 200, { ok: true, ...r });
    }
    return sendJson(res, 404, { ok: false, error: "Not found" });
  } catch (err) {
    const code = Number(err?.statusCode) || 500, msg = scrub(err?.message || "Internal error");
    pushLog("api", msg);
    return sendJson(res, code >= 400 && code < 600 ? code : 500, { ok: false, error: msg });
  }
}
