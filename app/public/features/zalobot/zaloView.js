import { apiReq, dict } from "./zaloI18n.js";
import { attachRealtimeLogColorizer, createZaloCard, ensureCss, paintEye } from "./zaloViewDom.js";

const LS_COLLAPSED = "zalobot_collapsed";
const LS_GUIDE = "zalobot_guide_open";
const POLL_MS = 10000;

export function initZaloView() {
  if (document.getElementById("zalobot-card")) return;
  const sessionsCard = document.querySelector("#cli-main-pane > main#main-content.container #cli-sessions-card");
  if (!sessionsCard?.parentNode) return;
  ensureCss();
  attachRealtimeLogColorizer();

  let state = {
    enabled: false, botToken: "", chatId: "", botName: "", status: "unconfigured",
    events: { approval: true, continueFail: true, await: true, done: true },
    commands: { shot: "/chup", status: "/status", help: "/help" }
  };
  let collapsed = localStorage.getItem(LS_COLLAPSED) === "1";
  let guideOpen = localStorage.getItem(LS_GUIDE) === "1";
  let detectTimer = null;

  const card = createZaloCard();
  sessionsCard.parentNode.insertBefore(card, sessionsCard);

  const $ = (id) => card.querySelector("#" + id);
  const badge = $("zb-badge"), badgeText = $("zb-badge-text"), enabledEl = $("zb-enabled");
  const bodyEl = $("zb-body"), collapseBtn = $("zb-collapse-btn"), guideEl = $("zb-guide");
  const tokEl = $("zb-token"), toggleTokBtn = $("zb-toggle-tok"), verifyBtn = $("zb-verify-btn");
  const tokHint = $("zb-token-hint"), chatEl = $("zb-chat-id"), toggleChatBtn = $("zb-toggle-chat");
  const detectBtn = $("zb-detect-btn"), chatHint = $("zb-chat-hint"), actionMsg = $("zb-action-msg");
  const evApproval = $("zb-ev-approval"), evContinue = $("zb-ev-continue"), evAwait = $("zb-ev-await"), evDone = $("zb-ev-done");
  const cmdShot = $("zb-cmd-shot"), cmdStatus = $("zb-cmd-status"), cmdHelp = $("zb-cmd-help");
  guideEl.open = guideOpen;

  const setHint = (node, text, kind = "") => { node.textContent = text || ""; node.className = "zb-hint" + (kind ? " is-" + kind : ""); };
  const isRouteMissing = (err) => err?.status === 404 || err?.status === 405;
  const showErr = (node, err) => {
    const t = dict();
    if (isRouteMissing(err)) {
      state.status = "offline";
      renderBadge();
      setHint(node, t.needRestart, "err");
      if (node !== actionMsg) setHint(actionMsg, t.needRestart, "err");
      return;
    }
    setHint(node, t.errPrefix + (err?.message || "Error"), "err");
  };

  function renderBadge() {
    const t = dict(), st = state.status || "unconfigured";
    const cls = st === "listening" ? "badge-online" : ((st === "token_error" || st === "offline") ? "badge-error" : (st === "reconnecting" || st === "detecting" ? "badge-connecting" : "zb-badge-idle"));
    badge.className = "badge " + cls;
    badgeText.textContent = t.st[st] || st;
  }

  function applyLang() {
    const t = dict();
    card.querySelectorAll("[data-zb]").forEach((n) => { n.textContent = t[n.dataset.zb] || ""; });
    $("zb-switch-lbl").title = t.toggleAria;
    $("zb-cmds-lbl").title = t.cmdHint;
    enabledEl.setAttribute("aria-label", t.toggleAria);
    collapseBtn.textContent = collapsed ? t.expand : t.collapse;
    bodyEl.classList.toggle("hidden", collapsed);
    card.classList.toggle("is-collapsed", collapsed);
    tokEl.placeholder = t.tokenPlaceholder;
    tokEl.title = t.tokenPlaceholder;
    chatEl.placeholder = t.chatIdPlaceholder;
    chatEl.title = t.chatIdPlaceholder;
    paintEye(tokEl, toggleTokBtn, t);
    paintEye(chatEl, toggleChatBtn, t);
    renderBadge();
  }

  function applyState(data, syncInputs = false) {
    state = { ...state, ...data };
    enabledEl.checked = Boolean(state.enabled);
    if (syncInputs) {
      if (state.botToken !== undefined) tokEl.value = state.botToken || "";
      chatEl.value = state.chatId || "";
      evApproval.checked = state.events?.approval !== false;
      evContinue.checked = state.events?.continueFail !== false;
      evAwait.checked = state.events?.await !== false;
      evDone.checked = state.events?.done !== false;
      cmdShot.value = state.commands?.shot || "/chup";
      cmdStatus.value = state.commands?.status || "/status";
      cmdHelp.value = state.commands?.help || "/help";
      if (state.botName) setHint(tokHint, "Bot: " + state.botName, "ok");
    }
    applyLang();
  }

  const readCmds = () => ({ shot: cmdShot.value.trim() || "/chup", status: cmdStatus.value.trim() || "/status", help: cmdHelp.value.trim() || "/help" });
  const readPayload = (overrideEnabled) => ({
    enabled: overrideEnabled !== undefined ? overrideEnabled : enabledEl.checked,
    botToken: tokEl.value.trim(), chatId: chatEl.value.trim(),
    events: { approval: evApproval.checked, continueFail: evContinue.checked, await: evAwait.checked, done: evDone.checked },
    commands: readCmds()
  });

  const refresh = async (syncInputs = false) => {
    try {
      applyState(await apiReq("/api/zalobot/config"), syncInputs);
      const t = dict();
      if (state.extNeedsReload) {
        if (!actionMsg.textContent || actionMsg.textContent === t.needRestart || actionMsg.textContent === t.extNeedReload) setHint(actionMsg, t.extNeedReload, "err");
      } else if (actionMsg.textContent === t.needRestart || actionMsg.textContent === t.extNeedReload) {
        setHint(actionMsg, "");
      }
    } catch (err) {
      if (isRouteMissing(err)) { state.status = "offline"; renderBadge(); setHint(actionMsg, dict().needRestart, "err"); }
    }
  };

  collapseBtn.addEventListener("click", () => { collapsed = !collapsed; localStorage.setItem(LS_COLLAPSED, collapsed ? "1" : "0"); applyLang(); });
  guideEl.addEventListener("toggle", () => localStorage.setItem(LS_GUIDE, guideEl.open ? "1" : "0"));
  toggleTokBtn.addEventListener("click", () => { tokEl.type = tokEl.type === "password" ? "text" : "password"; paintEye(tokEl, toggleTokBtn, dict()); });
  toggleChatBtn.addEventListener("click", () => { chatEl.type = chatEl.type === "password" ? "text" : "password"; paintEye(chatEl, toggleChatBtn, dict()); });
  enabledEl.addEventListener("change", async () => {
    try { applyState(await apiReq("/api/zalobot/config", "POST", readPayload(enabledEl.checked)), true); }
    catch (err) { enabledEl.checked = Boolean(state.enabled); showErr(actionMsg, err); }
  });
  verifyBtn.addEventListener("click", async () => {
    verifyBtn.disabled = true; setHint(tokHint, "...");
    try { const r = await apiReq("/api/zalobot/verify", "POST", { botToken: tokEl.value.trim() }); state.botName = r.botName || state.botName; setHint(tokHint, "OK: " + (r.botName || "Bot"), "ok"); }
    catch (err) { showErr(tokHint, err); } finally { verifyBtn.disabled = false; }
  });
  detectBtn.addEventListener("click", async () => {
    if (detectTimer) return;
    let left = 30; detectBtn.disabled = true; const t = dict();
    const tick = () => { detectBtn.textContent = t.detecting.replace("{s}", String(Math.max(0, left))); };
    tick(); setHint(chatHint, ""); detectTimer = setInterval(() => { left -= 1; tick(); }, 1000);
    try {
      const r = await apiReq("/api/zalobot/detect-chat-id", "POST", { botToken: tokEl.value.trim() });
      chatEl.value = r.chatId || ""; setHint(chatHint, "OK: " + r.chatId + (r.fromName ? " (" + r.fromName + ")" : ""), "ok"); await refresh(false);
    } catch (err) { showErr(chatHint, err); }
    finally { clearInterval(detectTimer); detectTimer = null; detectBtn.disabled = false; detectBtn.textContent = dict().detect; }
  });
  $("zb-save-btn").addEventListener("click", async () => {
    try { applyState(await apiReq("/api/zalobot/config", "POST", readPayload()), true); setHint(actionMsg, dict().saved, "ok"); }
    catch (err) { showErr(actionMsg, err); }
  });
  $("zb-test-msg-btn").addEventListener("click", async () => {
    setHint(actionMsg, "...");
    try { await apiReq("/api/zalobot/test-message", "POST", { botToken: tokEl.value.trim(), chatId: chatEl.value.trim(), commands: readCmds() }); setHint(actionMsg, dict().sentMsg, "ok"); await refresh(false); }
    catch (err) { showErr(actionMsg, err); }
  });
  $("zb-test-shot-btn").addEventListener("click", async () => {
    setHint(actionMsg, "...");
    try {
      const r = await apiReq("/api/zalobot/test-screenshot", "POST", { botToken: tokEl.value.trim(), chatId: chatEl.value.trim() });
      const t = dict();
      setHint(actionMsg, t.sentShot.replace("{screens}", r.screens).replace("{w}", r.width).replace("{h}", r.height).replace("{kb}", Math.round((r.bytes || 0) / 1024)) + (r.looksBlack ? t.blackWarn : ""), r.looksBlack ? "" : "ok");
      await refresh(false);
    } catch (err) { showErr(actionMsg, err); }
  });

  applyState(state, true);
  window.addEventListener("agy-i18n-ready", applyLang);
  refresh(true);
  setInterval(() => { if (!document.hidden && !detectTimer) refresh(false); }, POLL_MS);
}
