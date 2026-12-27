const TAB_SRC_TTL_MS = 90000;
const EV_TAB_TTL_MS = 21600000;

export function createTabsTracker() {
  const tabSources = new Map();
  const eventTabs = new Map();
  const diag = { lastSyncAt: 0, lastSyncTabs: 0, lastEvType: "", lastEvAt: 0, lastSkip: "" };

  function recordTabSync(sourceId, tabs) {
    const srcId = String(sourceId || "default").slice(0, 40);
    const list = tabs.slice(0, 60).map((t) => ({
      id: String(t?.id ?? ""),
      status: String(t?.status || "null").slice(0, 16)
    }));
    const now = Date.now();
    tabSources.set(srcId, { tabs: list, updatedAt: now });
    diag.lastSyncAt = now;
    diag.lastSyncTabs = list.length;
  }

  function recordEventTab(b) {
    const id = b?.tabId != null ? String(b.tabId) : "";
    if (!id) return;
    let st = null;
    if (b.type === "APPROVAL_EVENT" && (b.status === "MANUAL" || b.status === "FAILED")) st = "warn";
    else if (b.type === "CONTINUE_FAILED") st = "warn";
    else if (b.type === "WORKFLOW_STEP") {
      if (b.kind === "done") st = "done";
      else if (b.kind === "await") st = "await";
      else if (b.kind === "next") st = `${Math.max(0, Number(b.step) || 0)}/${Math.max(1, Number(b.total) || 1)}`;
    }
    if (!st) return;
    eventTabs.set(id, { id, status: st, updatedAt: Date.now() });
    if (eventTabs.size > 60) eventTabs.delete(eventTabs.keys().next().value);
  }

  function getMergedTabsState() {
    const now = Date.now(), merged = [];
    let hasSrc = false, latestAt = 0;
    for (const [k, src] of tabSources) {
      if (now - src.updatedAt > TAB_SRC_TTL_MS) { tabSources.delete(k); continue; }
      hasSrc = true;
      if (src.updatedAt > latestAt) latestAt = src.updatedAt;
      for (const t of src.tabs) {
        const ev = eventTabs.get(t.id);
        merged.push({ id: t.id, status: ev && ev.updatedAt > src.updatedAt ? ev.status : t.status });
      }
    }
    if (hasSrc) return { tabs: merged, updatedAt: latestAt };
    const fb = [...eventTabs.values()].filter((e) => now - e.updatedAt < EV_TAB_TTL_MS).map(({ id, status }) => ({ id, status }));
    return fb.length ? { tabs: fb, updatedAt: now } : { tabs: [], updatedAt: 0 };
  }

  const getDiag = () => ({ ...diag });
  const markEvent = (type, kind) => { diag.lastEvType = `${type}${kind ? ":" + kind : ""}`; diag.lastEvAt = Date.now(); };
  const markSkip = (reason = "") => { diag.lastSkip = reason; };
  const needsExtReload = (ext) => Boolean(ext?.connected && (!diag.lastSyncAt || Date.now() - diag.lastSyncAt > TAB_SRC_TTL_MS));

  return { recordTabSync, recordEventTab, getMergedTabsState, getDiag, markEvent, markSkip, needsExtReload };
}
