// GitHub backup: used by the new tab page (buttons) and by backupWorker.js (daily alarm)
export const BACKUP_HOUR = 22; // 22 = 10:00 PM, change here for another time

const DATA_KEY = "bookmarks_v1";
const CFG_KEY = "github_config";
const LAST_KEY = "github_last";
const LAST_OK_KEY = "github_last_ok";

const store = chrome.storage.local;

// ---------- Settings ----------
export async function getConfig() {
  const cfg = (await store.get(CFG_KEY))[CFG_KEY];
  return cfg && cfg.repo && cfg.token ? cfg : null;
}
export const saveConfig = (cfg) => store.set({ [CFG_KEY]: cfg });
export async function getLast() {
  return (await store.get(LAST_KEY))[LAST_KEY] || null;
}
export async function getLastOk() {
  return (await store.get(LAST_OK_KEY))[LAST_OK_KEY] || 0;
}

// ---------- Schedule helpers ----------
// Most recent daily backup time that has already passed
export function lastSlotTime(now = new Date()) {
  const d = new Date(now);
  d.setHours(BACKUP_HOUR, 0, 0, 0);
  if (d > now) d.setDate(d.getDate() - 1);
  return d.getTime();
}
export function nextSlotTime(now = new Date()) {
  const d = new Date(lastSlotTime(now));
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

// ---------- Helpers ----------
function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function fromBase64(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
const encodePath = (p) => p.split("/").map(encodeURIComponent).join("/");

async function apiError(res) {
  const map = {
    401: "Token bhul ba expire hoye geche",
    403: "Token-er permission nei (Contents: Read and write lagbe) ba limit shesh",
    404: "Repo paoa jayni, ba token ei repo-te access pay na",
    409: "Conflict hoyeche, abar chesta koro",
    422: "GitHub file ta nite parlo na (path ta check koro)",
  };
  const err = new Error(map[res.status] || `GitHub error ${res.status}`);
  err.retry = res.status >= 500;
  return err;
}

async function record(ok, message, retry = false) {
  await store.set({ [LAST_KEY]: { at: Date.now(), ok, message } });
  if (ok) await store.set({ [LAST_OK_KEY]: Date.now() });
  return { ok, message, retry };
}

// ---------- Backup ----------
async function doBackup() {
  const cfg = await getConfig();
  if (!cfg) return { ok: false, message: "GitHub setup kora hoyni" };

  try {
    const data = (await store.get(DATA_KEY))[DATA_KEY];
    if (!data || !Array.isArray(data.items) || !data.items.length) {
      // never overwrite a good backup with an empty list
      return record(false, "Bookmark nei, tai backup skip kora holo");
    }

    const text = JSON.stringify(data, null, 2);
    const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodePath(cfg.path || "bookmarks.json")}`;
    const headers = {
      Authorization: `Bearer ${cfg.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };

    let sha;
    const get = await fetch(url, { headers, cache: "no-store" });
    if (get.status === 200) {
      const file = await get.json();
      sha = file.sha;
      if (file.content && fromBase64(file.content) === text)
        return record(true, "Kono poriborton nei, notun upload lagbe na");
    } else if (get.status !== 404) {
      throw await apiError(get);
    }

    const put = await fetch(url, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Bookmarks backup ${new Date().toISOString()}`,
        content: toBase64(text),
        ...(sha && { sha }),
      }),
    });
    if (!put.ok) throw await apiError(put);
    return record(true, "GitHub-e upload hoyeche");
  } catch (e) {
    if (e instanceof TypeError)
      return record(false, "Internet connection check koro", true);
    return record(false, e.message, e.retry);
  }
}

let running = null; // same time-e duita backup chalbe na
export function backupNow() {
  if (!running) running = doBackup().finally(() => (running = null));
  return running;
}
