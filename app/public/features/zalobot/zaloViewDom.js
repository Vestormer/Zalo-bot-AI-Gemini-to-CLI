import { el } from "./zaloI18n.js";

const CSS_ID = "zalobot-css";
const CSS_HREF = "/features/zalobot/zaloView.css";
const EYE_OPEN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 4.2A10.6 10.6 0 0 1 12 4c6.5 0 10 8 10 8a17.6 17.6 0 0 1-3.2 4.3"/><path d="M6.6 6.6A16.5 16.5 0 0 0 2 12s3.5 8 10 8a9.8 9.8 0 0 0 5.4-1.6"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

export function ensureCss() {
  if (document.getElementById(CSS_ID)) return;
  const link = document.createElement("link");
  link.id = CSS_ID; link.rel = "stylesheet"; link.href = CSS_HREF;
  document.head.appendChild(link);
}

export function attachRealtimeLogColorizer() {
  const box = document.getElementById("logs-container");
  if (!box || box.dataset.zbObserved === "1") return;
  box.dataset.zbObserved = "1";
  const paint = () => {
    const rows = box.children || [];
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row?.classList?.contains?.("log-row") || row.classList.contains("zb-rt-log")) continue;
      const typeEl = row.querySelector?.(".log-type");
      if (typeEl && typeEl.textContent?.trim() === "[zalobot]") row.classList.add("zb-rt-log");
    }
  };
  paint();
  if (typeof MutationObserver === "function") new MutationObserver(paint).observe(box, { childList: true });
}

export function paintEye(inputEl, btnEl, t) {
  const hidden = inputEl.type === "password";
  btnEl.innerHTML = hidden ? EYE_OPEN : EYE_OFF;
  btnEl.title = hidden ? t.show : t.hide;
  btnEl.setAttribute("aria-label", btnEl.title);
}

export function createZaloCard() {
  const card = el("section", "card zb-card");
  card.id = "zalobot-card";
  card.innerHTML = `<div class="zb-inner">
    <div class="zb-emblem-wrap" aria-hidden="true"><img class="zb-emblem" src="/features/zalobot/iconzalobot.png" alt="" decoding="async"></div>
    <div class="zb-head">
      <div class="zb-title-wrap">
        <h2 class="zb-title"><img class="zb-brand-logo" src="/features/zalobot/ZalobotAI.png" alt="Zalo Bot AI - Gemini to CLI" decoding="async"></h2>
        <span class="badge zb-badge-idle" id="zb-badge"><span class="status-dot"></span><span id="zb-badge-text"></span></span>
      </div>
      <div class="zb-head-actions">
        <label class="zb-switch" id="zb-switch-lbl"><input type="checkbox" id="zb-enabled"><span class="zb-slider"></span></label>
        <button type="button" class="btn btn-secondary btn-xs" id="zb-collapse-btn"></button>
      </div>
    </div>
    <div class="zb-body" id="zb-body">
      <details class="zb-guide-box" id="zb-guide">
        <summary data-zb="guideTitle"></summary>
        <ol><li data-zb="g1"></li><li data-zb="g2"></li><li data-zb="g3"></li></ol>
      </details>
      <div class="zb-grid">
        <div class="field">
          <span class="zb-label" data-zb="tokenLabel"></span>
          <div class="zb-input-row">
            <div class="zb-secret-wrap">
              <input type="password" class="input mono" id="zb-token" autocomplete="off" spellcheck="false">
              <button type="button" class="zb-eye-btn" id="zb-toggle-tok"></button>
            </div>
            <button type="button" class="btn btn-secondary btn-xs" id="zb-verify-btn" data-zb="verify"></button>
          </div>
          <div class="zb-hint" id="zb-token-hint"></div>
        </div>
        <div class="field">
          <span class="zb-label" data-zb="chatIdLabel"></span>
          <div class="zb-input-row">
            <div class="zb-secret-wrap">
              <input type="password" class="input mono" id="zb-chat-id" autocomplete="off" spellcheck="false">
              <button type="button" class="zb-eye-btn" id="zb-toggle-chat"></button>
            </div>
            <button type="button" class="btn btn-secondary btn-xs" id="zb-detect-btn" data-zb="detect"></button>
          </div>
          <div class="zb-hint" id="zb-chat-hint"></div>
        </div>
      </div>
      <div class="field">
        <span class="zb-label" data-zb="eventsLabel"></span>
        <div class="zb-events">
          <label class="zb-check"><input type="checkbox" id="zb-ev-approval"><span data-zb="evApproval"></span></label>
          <label class="zb-check"><input type="checkbox" id="zb-ev-continue"><span data-zb="evContinue"></span></label>
          <label class="zb-check"><input type="checkbox" id="zb-ev-await"><span data-zb="evAwait"></span></label>
          <label class="zb-check"><input type="checkbox" id="zb-ev-done"><span data-zb="evDone"></span></label>
        </div>
      </div>
      <div class="field">
        <span class="zb-label" id="zb-cmds-lbl" data-zb="cmdsLabel"></span>
        <div class="zb-cmds">
          <div class="zb-cmd-pill"><span class="zb-cmd-key">1</span><div class="zb-cmd-col"><span class="zb-cmd-cap" data-zb="cmdShot"></span><input type="text" class="zb-cmd-input mono" id="zb-cmd-shot" placeholder="/chup"></div></div>
          <div class="zb-cmd-pill"><span class="zb-cmd-key">2</span><div class="zb-cmd-col"><span class="zb-cmd-cap" data-zb="cmdStatus"></span><input type="text" class="zb-cmd-input mono" id="zb-cmd-status" placeholder="/status"></div></div>
          <div class="zb-cmd-pill"><span class="zb-cmd-key">?</span><div class="zb-cmd-col"><span class="zb-cmd-cap" data-zb="cmdHelp"></span><input type="text" class="zb-cmd-input mono" id="zb-cmd-help" placeholder="/help"></div></div>
        </div>
      </div>
      <div class="zb-actions">
        <button type="button" class="btn btn-primary btn-sm" id="zb-save-btn" data-zb="save"></button>
        <button type="button" class="btn btn-secondary btn-sm" id="zb-test-msg-btn" data-zb="testMsg"></button>
        <button type="button" class="btn btn-secondary btn-sm" id="zb-test-shot-btn" data-zb="testShot"></button>
        <span class="zb-hint" id="zb-action-msg"></span>
      </div>
    </div>
  </div>
  <div class="zb-credit"><img class="zb-credit-logo" src="/features/zalobot/author-logo-dark.png" alt="" width="18" height="18" decoding="async"><span data-zb="credit"></span></div>`;
  return card;
}
