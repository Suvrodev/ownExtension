import * as fs from "./folderStore.js";

const KEY = "bookmarks_v1";
const listeners = new Set();

let handle = null;
let status = { state: "local", folderName: "", message: "" };
let queue = Promise.resolve();

const empty = () => ({ version: 1, updatedAt: 0, items: [] });
const isValid = (d) => d && Array.isArray(d.items);

// ---------- Status ----------
export const getStatus = () => status;
export const onStatus = (fn) => listeners.add(fn);

function setStatus(state, message = "") {
  status = { state, folderName: handle ? handle.name : "", message };
  listeners.forEach((fn) => fn(status));
}

// ---------- Browser storage (backup/cache) ----------
const hasChromeStorage = () =>
  typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

async function readLocal() {
  try {
    if (hasChromeStorage()) {
      const r = await chrome.storage.local.get(KEY);
      return r[KEY] || null;
    }
  } catch (e) {
    console.error("[storage] chrome.storage read failed:", e);
  }
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

async function writeLocal(data) {
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [KEY]: data });
      return;
    }
  } catch (e) {
    console.error("[storage] chrome.storage write failed:", e);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error("[storage] localStorage write failed:", e);
  }
}

// ---------- Sync with the PC folder ----------
// Newer copy wins. File missing/older => local copy is written to the file.
async function syncWithFile(localData) {
  try {
    const fileData = await fs.readFile(handle);
    if (
      isValid(fileData) &&
      (fileData.updatedAt || 0) >= (localData.updatedAt || 0)
    ) {
      await writeLocal(fileData);
      setStatus("ok");
      return fileData;
    }
    await fs.writeFile(handle, localData);
    setStatus("ok");
    return localData;
  } catch (e) {
    console.error("[storage] sync failed:", e);
    setStatus(
      e.name === "NotAllowedError" ? "needs-permission" : "error",
      e.message,
    );
    return localData;
  }
}

// ---------- Public API ----------
export async function loadData() {
  const local = await readLocal();
  const localData = isValid(local) ? local : empty();

  try {
    handle = await fs.getHandle();
  } catch {
    handle = null;
  }

  if (!handle) {
    setStatus(fs.isSupported() ? "local" : "unsupported");
    return localData;
  }
  if (!(await fs.hasPermission(handle, false))) {
    setStatus("needs-permission");
    return localData;
  }
  return syncWithFile(localData);
}

// Must be called from a click (browser needs a user gesture)
export async function connectFolder(localData) {
  const picked = await fs.pickFolder(); // throws AbortError if cancelled
  if (!(await fs.hasPermission(picked, true))) {
    throw new Error("Permission denied");
  }
  await fs.setHandle(picked);
  handle = picked;

  try {
    const fileData = await fs.readFile(handle);
    // Folder already has bookmarks -> use them
    if (isValid(fileData) && fileData.items.length) {
      await writeLocal(fileData);
      setStatus("ok");
      return fileData;
    }
    // Otherwise put current bookmarks into the folder
    await fs.writeFile(handle, localData);
    setStatus("ok");
    return localData;
  } catch (e) {
    setStatus("error", e.message);
    return localData;
  }
}

// Must be called from a click
export async function reconnect(localData) {
  if (!handle) handle = await fs.getHandle();
  if (!handle) return localData;
  if (!(await fs.hasPermission(handle, true))) {
    setStatus("needs-permission");
    return localData;
  }
  return syncWithFile(localData);
}

export function saveData(data) {
  queue = queue
    .then(async () => {
      await writeLocal(data);
      if (handle && status.state !== "needs-permission") {
        try {
          await fs.writeFile(handle, data);
          if (status.state !== "ok") setStatus("ok");
        } catch (e) {
          console.error("[storage] file write failed:", e);
          setStatus(
            e.name === "NotAllowedError" ? "needs-permission" : "error",
            e.message,
          );
        }
      }
    })
    .catch((e) => console.error("[storage] save failed:", e));
  return queue;
}
