// Handles the PC folder: pick it, remember it, read/write bookmarks.json
const DB_NAME = "bookmark-store";
const STORE = "handles";
const KEY = "dir";
const FILE_NAME = "bookmarks.json";

export const isSupported = () => "showDirectoryPicker" in window;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const getHandle = () => idb("readonly", (s) => s.get(KEY));
export const setHandle = (handle) =>
  idb("readwrite", (s) => s.put(handle, KEY));

export function pickFolder() {
  return window.showDirectoryPicker({ id: "bookmarks", mode: "readwrite" });
}

export async function hasPermission(handle, request = false) {
  const opts = { mode: "readwrite" };
  if ((await handle.queryPermission(opts)) === "granted") return true;
  if (request && (await handle.requestPermission(opts)) === "granted")
    return true;
  return false;
}

export async function readFile(handle) {
  try {
    const fh = await handle.getFileHandle(FILE_NAME);
    const file = await fh.getFile();
    const text = await file.text();
    try {
      return JSON.parse(text);
    } catch {
      // keep a copy of the broken file before it gets overwritten
      if (text.trim()) {
        const bak = await handle.getFileHandle(
          `bookmarks.broken-${Date.now()}.json`,
          { create: true },
        );
        const w = await bak.createWritable();
        await w.write(text);
        await w.close();
      }
      return null;
    }
  } catch (e) {
    if (e.name === "NotFoundError") return null;
    throw e;
  }
}

export async function writeFile(handle, data) {
  const fh = await handle.getFileHandle(FILE_NAME, { create: true });
  const writable = await fh.createWritable();
  await writable.write(JSON.stringify(data, null, 2));
  await writable.close();
}
