import { loadData, saveData, getStatus } from "./storage.js";
import { uid } from "./utils.js";

export const COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];
export const DEFAULT_COLOR = COLORS[5];

let items = [];
let updatedAt = 0; // changes only when bookmarks change
let currentId = null; // null = root
const listeners = new Set();

export const subscribe = (fn) => listeners.add(fn);
const emit = () => listeners.forEach((fn) => fn());

export const snapshot = () => ({
  version: 1,
  updatedAt,
  items: items.map((i) => ({ ...i })),
});

// UI updates first, saving happens in the background
const persist = () => {
  updatedAt = Date.now();
  saveData(snapshot());
};

// Root name = name of the connected PC folder
export const rootLabel = () => getStatus().folderName || "Bookmarks";

// ---------- Load ----------
function fixCurrent() {
  if (currentId && !getItem(currentId)) currentId = null;
}

export async function init() {
  const data = await loadData();
  items = data.items;
  updatedAt = data.updatedAt || 0;
  fixCurrent();
  emit();
}

export function replaceAll(data) {
  items = data.items;
  updatedAt = data.updatedAt || 0;
  fixCurrent();
  emit();
}

// ---------- Read ----------
export const getItem = (id) => items.find((i) => i.id === id) || null;
export const getCurrentId = () => currentId;

export function setCurrent(id) {
  currentId = id;
  emit();
}

export function childrenOf(parentId) {
  return items
    .filter((i) => i.parentId === parentId)
    .sort((a, b) => (a.type === b.type ? 0 : a.type === "folder" ? -1 : 1));
}

export function pathTo(id) {
  const path = [];
  let cur = id;
  while (cur) {
    const it = getItem(cur);
    if (!it) break;
    path.unshift(it);
    cur = it.parentId;
  }
  return path;
}

// true if folderId is ancestorId itself or is inside it
function isInside(folderId, ancestorId) {
  let cur = folderId;
  while (cur) {
    if (cur === ancestorId) return true;
    const it = getItem(cur);
    cur = it ? it.parentId : null;
  }
  return false;
}

// ---------- Write ----------
export function addItem({ type, name, url = "", color = "" }) {
  items.push({ id: uid(), type, parentId: currentId, name, url, color });
  persist();
  emit();
}

export function updateItem(id, patch) {
  const it = getItem(id);
  if (!it) return;
  Object.assign(it, patch);
  persist();
  emit();
}

export function moveItem(id, targetFolderId) {
  const it = getItem(id);
  if (!it || it.parentId === targetFolderId) return;
  if (it.type === "folder" && isInside(targetFolderId, id)) return; // folder can't go into itself
  it.parentId = targetFolderId;
  persist();
  emit();
}

// Returns the removed items so the UI can offer Undo
export function removeItem(id) {
  const target = getItem(id);
  if (!target) return [];

  const ids = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const it of items) {
      if (!ids.has(it.id) && ids.has(it.parentId)) {
        ids.add(it.id);
        changed = true;
      }
    }
  }

  if (currentId && ids.has(currentId)) currentId = target.parentId;

  const removed = items.filter((i) => ids.has(i.id));
  items = items.filter((i) => !ids.has(i.id));
  persist();
  emit();
  return removed;
}

export function restoreItems(removed) {
  const ids = new Set(removed.map((r) => r.id));
  removed.forEach((r) => {
    if (r.parentId && !ids.has(r.parentId) && !getItem(r.parentId))
      r.parentId = null;
  });
  items.push(...removed);
  persist();
  emit();
}

// ---------- Import ----------
// Merges with current bookmarks; existing ones are never overwritten
export function importItems(list) {
  const seen = new Set(items.map((i) => i.id));
  const added = [];
  for (const r of list) {
    if (!r || typeof r.id !== "string" || !r.id || seen.has(r.id)) continue;
    if (r.type !== "folder" && r.type !== "link") continue;
    const url = r.type === "link" ? String(r.url || "") : "";
    if (r.type === "link" && !/^(https?|ftp|file|chrome):/i.test(url)) continue;
    seen.add(r.id);
    added.push({
      id: r.id,
      type: r.type,
      parentId: r.parentId || null,
      name: String(r.name || url || "Untitled"),
      url,
      color: String(r.color || ""),
    });
  }
  if (!added.length) return [];
  items.push(...added);

  // Missing parent or a parent loop => move to root
  for (const it of added) {
    const visited = new Set([it.id]);
    let p = it.parentId;
    while (p) {
      const parent = getItem(p);
      if (!parent || parent.type !== "folder" || visited.has(p)) {
        it.parentId = null;
        break;
      }
      visited.add(p);
      p = parent.parentId;
    }
  }
  persist();
  emit();
  return added.map((i) => i.id);
}

export function removeImported(ids) {
  const set = new Set(ids);
  items = items.filter((i) => !set.has(i.id));
  // anything added or moved into an imported folder goes to root
  items.forEach((i) => {
    if (set.has(i.parentId)) i.parentId = null;
  });
  fixCurrent();
  persist();
  emit();
}
