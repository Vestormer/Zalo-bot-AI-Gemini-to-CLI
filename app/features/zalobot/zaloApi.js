const API_HOST = ["bot-api", "zaloplatforms", "com"].join(".");
const MAX_TEXT = 2000;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

function maskSecret(msg, token) {
  const s = String(msg || "Unknown error");
  return token && token.length >= 4 ? s.split(token).join("***") : s;
}

function makeApiError(msg, statusCode, token) {
  const err = new Error(maskSecret(msg, token));
  err.statusCode = Number(statusCode) || 500;
  return err;
}

function apiUrl(token, method) {
  return ["https:", "", API_HOST, "bot" + encodeURIComponent(token).replace(/%3A/gi, ":"), method].join("/");
}

async function callJson(token, method, payload, { timeoutMs = 15000, signal } = {}) {
  const tok = String(token || "").trim();
  if (!tok) throw makeApiError("Missing bot token", 401, tok);
  const sig = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
  let res;
  try {
    res = await fetch(apiUrl(tok, method), {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload || {}),
      signal: sig
    });
  } catch (err) {
    if (err?.name === "AbortError" || err?.name === "TimeoutError") {
      throw makeApiError("Request timeout", 408, tok);
    }
    throw makeApiError(err?.message || "Network error", 0, tok);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
  if (res.status === 408 || data?.error_code === 408) throw makeApiError("Idle timeout", 408, tok);
  if (!res.ok || data?.ok === false) {
    const code = Number(data?.error_code) || res.status || 500;
    const desc = data?.description || data?.message || ("HTTP " + res.status);
    throw makeApiError(desc, code, tok);
  }
  return data;
}

export async function getMe(token, opts) {
  const data = await callJson(token, "getMe", {}, opts);
  return data.result || data;
}

export async function deleteWebhook(token, opts) {
  return callJson(token, "deleteWebhook", {}, opts);
}

export function normalizeUpdates(result) {
  const list = Array.isArray(result) ? result : (result && typeof result === "object" ? [result] : []);
  const out = [];
  for (const item of list) {
    const m = item?.message && typeof item.message === "object" ? item.message : item;
    if (!m || typeof m !== "object") continue;
    const chatId = m.chat?.id ?? m.from?.id ?? "";
    if (chatId === "" || chatId === null || chatId === undefined) continue;
    out.push({
      chatId: String(chatId),
      text: String(m.text || "").trim(),
      messageId: String(m.message_id ?? item?.update_id ?? ""),
      date: Number(m.date || 0),
      fromName: String(m.from?.display_name || m.from?.name || m.chat?.title || m.chat?.username || "")
    });
  }
  return out;
}

export async function getUpdates(token, { timeout = 30, signal } = {}) {
  try {
    const data = await callJson(token, "getUpdates", { timeout: String(timeout) }, {
      timeoutMs: (Number(timeout) + 8) * 1000,
      signal
    });
    return normalizeUpdates(data.result);
  } catch (err) {
    if (err?.statusCode === 408) return [];
    throw err;
  }
}

export async function sendMessage(token, chatId, text, opts) {
  const body = String(text || "").slice(0, MAX_TEXT);
  if (!body) return null;
  const data = await callJson(token, "sendMessage", { chat_id: String(chatId), text: body }, opts);
  return data.result || data;
}

export async function sendChatAction(token, chatId, action = "upload_photo", opts) {
  return callJson(token, "sendChatAction", { chat_id: String(chatId), action }, { timeoutMs: 8000, ...opts }).catch(() => null);
}

export async function sendPhoto(token, chatId, buffer, filename = "screen.jpg", caption = "", { timeoutMs = 45000, signal } = {}) {
  const tok = String(token || "").trim();
  if (!tok) throw makeApiError("Missing bot token", 401, tok);
  if (!buffer || !buffer.length) throw makeApiError("Empty photo buffer", 400, tok);
  if (buffer.length > MAX_PHOTO_BYTES) throw makeApiError("Photo exceeds 10 MB limit", 413, tok);
  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) form.append("caption", String(caption).slice(0, 200));
  form.append("photo", new Blob([buffer], { type: "image/jpeg" }), filename);
  const sig = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
  let res;
  try {
    res = await fetch(apiUrl(tok, "sendPhoto"), { method: "POST", body: form, signal: sig });
  } catch (err) {
    throw makeApiError(err?.message || "Upload failed", err?.name === "TimeoutError" ? 408 : 0, tok);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
  if (!res.ok || data?.ok === false) {
    const code = Number(data?.error_code) || res.status || 500;
    const desc = data?.description || data?.message || ("HTTP " + res.status);
    throw makeApiError(desc, code, tok);
  }
  return data.result || data;
}
