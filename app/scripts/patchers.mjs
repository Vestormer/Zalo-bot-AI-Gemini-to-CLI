export const HOOK_RE = /^[ \t]*\/\/ \[ZALOBOT-HOOK:START\][\s\S]*?\/\/ \[ZALOBOT-HOOK:END\][ \t]*\r?\n?/gm;
const stripHooks = (src) => src.replace(HOOK_RE, "");

function insertAfter(src, anchor, block, fileLabel) {
  const idx = src.indexOf(anchor);
  if (idx < 0) throw new Error(`Không tìm thấy mỏ neo trong ${fileLabel}: ${anchor.slice(0, 50)}`);
  const eol = src.includes("\r\n") ? "\r\n" : "\n";
  const pos = idx + anchor.length;
  return src.slice(0, pos) + eol + block.replace(/\n/g, eol) + src.slice(pos);
}

function insertBefore(src, anchor, block, fileLabel) {
  const idx = src.indexOf(anchor);
  if (idx < 0) throw new Error(`Không tìm thấy mỏ neo trong ${fileLabel}: ${anchor.slice(0, 50)}`);
  const eol = src.includes("\r\n") ? "\r\n" : "\n";
  return src.slice(0, idx) + block.replace(/\n/g, eol) + eol + src.slice(idx);
}

export function patchServer(src) {
  let out = stripHooks(src);
  out = insertAfter(out, `import { broadcastState, createApiHandler } from "./core/apiRouter.js";`,
`// [ZALOBOT-HOOK:START]
import { getExtStatus, getState, setZaloBot } from "./core/apiRouter.js";
// [ZALOBOT-HOOK:END]`, "app/server.js");
  const eol = out.includes("\r\n") ? "\r\n" : "\n";
  out = insertAfter(out, `  loadOptional("./features/plugins/pluginRegistry.js", "plugins")${eol}]);`,
`// [ZALOBOT-HOOK:START]
const zaloBot = await loadOptional("./features/zalobot/zaloModule.js", "zalobot");
setZaloBot(zaloBot);
if (zaloBot?.initZaloBot) {
  try { zaloBot.initZaloBot({ getState: () => ({ ...getState(), ext: getExtStatus() }), addLog, broadcast, port: PORT }); }
  catch (err) { addLog("zalobot", "Zalo Bot init failed", err?.message || String(err)); }
}
// [ZALOBOT-HOOK:END]`, "app/server.js");
  return insertAfter(out, `  try { stopPluginsWatch(); } catch {}`,
`// [ZALOBOT-HOOK:START]
  try { zaloBot?.stopZaloBot?.(); } catch {}
// [ZALOBOT-HOOK:END]`, "app/server.js");
}

export function patchApiRouter(src) {
  let out = stripHooks(src);
  out = insertAfter(out, `const extTelemetry = { extSeenAt: 0, geminiSeenAt: 0, version: "" };`,
`// [ZALOBOT-HOOK:START]
let zaloRef = null;
export function setZaloBot(mod) { zaloRef = mod || null; }
export function getExtStatus() {
  const now = Date.now();
  const lastSeenMs = extTelemetry.extSeenAt ? Math.max(0, now - extTelemetry.extSeenAt) : null;
  const geminiLastSeenMs = extTelemetry.geminiSeenAt ? Math.max(0, now - extTelemetry.geminiSeenAt) : null;
  return { connected: lastSeenMs !== null && lastSeenMs < 70000, geminiActive: geminiLastSeenMs !== null && geminiLastSeenMs < 45000, version: extTelemetry.version };
}
// [ZALOBOT-HOOK:END]`, "app/core/apiRouter.js");
  out = insertBefore(out, `    if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed" });`,
`    // [ZALOBOT-HOOK:START]
    if (req.method === "OPTIONS" && (pathname === "/api/ext/event" || pathname.startsWith("/api/zalobot/"))) {
      res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Private-Network": "true" });
      return res.end();
    }
    if (req.method === "GET" && pathname.startsWith("/api/zalobot/")) {
      return zaloRef?.handleApi ? zaloRef.handleApi(req, res, pathname, null, sendJson) : sendJson(res, 404, { error: "Zalo Bot not installed" });
    }
    // [ZALOBOT-HOOK:END]`, "app/core/apiRouter.js");
  return insertBefore(out, `    if (pathname === "/api/shutdown") {`,
`    // [ZALOBOT-HOOK:START]
    if (pathname === "/api/ext/event") {
      res.setHeader("Access-Control-Allow-Origin", "*");
      if (!zaloRef?.handleExtEvent) return sendJson(res, 200, { ok: true, handled: false });
      return sendJson(res, 200, await zaloRef.handleExtEvent(body));
    }
    if (pathname.startsWith("/api/zalobot/")) {
      return zaloRef?.handleApi ? zaloRef.handleApi(req, res, pathname, body, sendJson) : sendJson(res, 404, { error: "Zalo Bot not installed" });
    }
    // [ZALOBOT-HOOK:END]`, "app/core/apiRouter.js");
}

export function patchMainJs(src) {
  let out = stripHooks(src);
  return insertAfter(out, `  try { cyberMod?.initCyberBridge?.(); } catch (err) { console.warn("[main] initCyberBridge failed:", err?.message || err); }`,
`  // [ZALOBOT-HOOK:START]
  loadOptional("./features/zalobot/zaloView.js")
    .then((m) => m?.initZaloView?.())
    .catch((err) => console.warn("[main] initZaloView failed:", err?.message || err));
  // [ZALOBOT-HOOK:END]`, "app/public/main.js");
}

export function patchBackgroundJs(src) {
  let out = stripHooks(src);
  const eol = out.includes("\r\n") ? "\r\n" : "\n";
  out = insertAfter(out, `const postSfx = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(2000) }).catch(() => {});`,
`// [ZALOBOT-HOOK:START]
const postExtEvent = async (body) => {
  try {
    const r = await fetch(\`\${API_BASE}/ext/event\`, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
    if (!r.ok) { console.warn("[ZaloBot] /api/ext/event HTTP", r.status, body?.type); return false; }
    return true;
  } catch (e) { console.warn("[ZaloBot] /api/ext/event err:", e?.message || e, body?.type); return false; }
};
let zbSyncTimer = null, zbLastTabsSig = "", zbSrcId = "";
async function zbGetSrcId() {
  if (zbSrcId) return zbSrcId;
  try {
    const r = await chrome.storage.local.get("zbSrcId");
    if (r?.zbSrcId) return (zbSrcId = String(r.zbSrcId));
    zbSrcId = "ext_" + Math.random().toString(36).slice(2, 10);
    await chrome.storage.local.set({ zbSrcId });
  } catch { zbSrcId = zbSrcId || "ext_default"; }
  return zbSrcId;
}
const zbPickStatus = (st, id) => {
  const p = st?.pending?.[id], wf = st?.tabs?.[id]?.workflow;
  if (p?.status === "MANUAL" || p?.status === "FAILED" || wf?.phase === "failed") return "warn";
  if (wf?.phase === "done") return "done";
  if (wf?.phase === "awaiting") return "await";
  if (wf && Number(wf.total) > 0 && ["waiting", "sending", "retrying", "paused"].includes(wf.phase)) return \`\${Math.max(0, Number(wf.step) || 0)}/\${Number(wf.total)}\`;
  return "null";
};
async function zbPushTabs(stateHint = null, force = false) {
  try {
    const st = stateHint || (await loadData()).state;
    const list = (await chrome.tabs.query({})).filter((t) => t?.id != null && isGeminiUrl(t.url || t.pendingUrl || ""));
    list.sort((a, b) => (a.windowId - b.windowId) || (a.index - b.index));
    const tabs = list.map((t) => ({ id: t.id, status: zbPickStatus(st, t.id) }));
    const sig = JSON.stringify(tabs);
    if (!force && sig === zbLastTabsSig) return;
    const sourceId = await zbGetSrcId();
    if (await postExtEvent({ type: "TABS_SYNC", sourceId, tabs })) zbLastTabsSig = sig;
  } catch (e) { console.warn("[ZaloBot] zbPushTabs:", e?.message || e); }
}
const zbScheduleTabs = (stateHint = null, ms = 180) => {
  clearTimeout(zbSyncTimer);
  zbSyncTimer = setTimeout(() => { zbSyncTimer = null; zbPushTabs(stateHint, false); }, ms);
};
chrome.storage?.onChanged?.addListener?.((ch, area) => { if (area === "local" && ch[STATE_KEY]?.newValue) zbScheduleTabs(ch[STATE_KEY].newValue, 120); });
chrome.tabs?.onCreated?.addListener?.((tab) => { if (!tab?.url || isGeminiUrl(tab.url)) zbScheduleTabs(null, 250); });
chrome.tabs?.onRemoved?.addListener?.(() => zbScheduleTabs(null, 200));
chrome.tabs?.onMoved?.addListener?.(() => zbScheduleTabs(null, 200));
chrome.tabs?.onAttached?.addListener?.(() => zbScheduleTabs(null, 200));
chrome.tabs?.onDetached?.addListener?.(() => zbScheduleTabs(null, 200));
chrome.tabs?.onUpdated?.addListener?.((_, info, tab) => { if (info.url !== undefined || info.discarded !== undefined || (info.status === "complete" && isGeminiUrl(tab?.url))) zbScheduleTabs(null, 250); });
zbScheduleTabs(null, 500);
// [ZALOBOT-HOOK:END]`, "background.js");
  out = insertAfter(out, `  await queued(async () => { const { state } = await loadData(); if (state.serverOnline !== online) { state.serverOnline = online; await saveState(state); } });`,
`  // [ZALOBOT-HOOK:START]
  if (online) zbPushTabs(null, true);
  // [ZALOBOT-HOOK:END]`, "background.js");
  out = insertAfter(out, `pushLog(state, "FAILED", t("ext.bg_fail_log", { step, total, next: nextStep }), false); startAlertSfx(cfg, \`wf_\${tabId}\`); await saveState(state); updateBadge(cfg, state);`,
`    // [ZALOBOT-HOOK:START]
    postExtEvent({ type: "CONTINUE_FAILED", tabId, step, total, nextStep, reason: String(reason || "").slice(0, 160) });
    zbPushTabs(state, true);
    // [ZALOBOT-HOOK:END]`, "background.js");
  out = insertAfter(out, `if (changed) { pushLog(state, status, tool, danger); startAlertSfx(cfg, tabId); }`,
`        // [ZALOBOT-HOOK:START]
        if (changed) { postExtEvent({ type: "APPROVAL_EVENT", status, tool, danger, tabId, title: String(sender.tab.title || "Gemini").slice(0, 80) }); zbPushTabs(state, true); }
        // [ZALOBOT-HOOK:END]`, "background.js");
  const awaitAnchor = `if (wf?.phase === "sending") { enterAwaiting(cfg, state, tabId, wf.step, wf.total, t("ext.bg_await_banner", { step: wf.step, total: wf.total }), t("ext.bg_await_after_log", { step: wf.step, total: wf.total })); await saveState(state); updateBadge(cfg, state); }`;
  if (out.includes(awaitAnchor)) {
    out = insertAfter(out, awaitAnchor,
`      // [ZALOBOT-HOOK:START]
      if (wf?.phase === "sending") { postExtEvent({ type: "WORKFLOW_STEP", kind: "await", step: wf.step, total: wf.total, tabId }); zbPushTabs(state, true); }
      // [ZALOBOT-HOOK:END]`, "background.js");
  }
  const wfStart = out.indexOf(`if (msg?.type === "WORKFLOW_STEP" && tabId) {`);
  if (wfStart < 0) throw new Error("Không tìm thấy mỏ neo WORKFLOW_STEP trong background.js");
  const splitStr = `${eol}      await saveState(state); updateBadge(cfg, state); sendResponse({ ok: true });`;
  const insertPos = out.indexOf(splitStr, wfStart);
  if (insertPos < 0) throw new Error("Không tìm thấy điểm cuối WORKFLOW_STEP trong background.js");
  const wfHook = `${eol}      // [ZALOBOT-HOOK:START]${eol}      if (kind === "done" || kind === "await") postExtEvent({ type: "WORKFLOW_STEP", kind, step: doneStep, total: tot, tabId });${eol}      zbPushTabs(state, true);${eol}      // [ZALOBOT-HOOK:END]`;
  return out.slice(0, insertPos) + wfHook + out.slice(insertPos);
}
