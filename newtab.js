// ================= Clock =================
const dateEl = document.getElementById("date");
const clockEl = document.getElementById("clock");
const frame = document.getElementById("frame");
const loader = document.getElementById("loader");
const reloadBtn = document.getElementById("reloadBtn");

function update() {
  const now = new Date();
  dateEl.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  clockEl.textContent = now.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}
update();
setInterval(update, 1000);

frame.addEventListener("load", () => {
  frame.classList.add("ready");
  loader.classList.add("hide");
});

reloadBtn.addEventListener("click", () => {
  frame.classList.remove("ready");
  loader.classList.remove("hide");
  frame.src = "https://biddabari.com/job-circular";
});

// ================= Bookmarks =================
const STORE_KEY = "bookmarks_v1";
const COLORS = [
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
const FOLDER_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/></svg>';

const panel = document.getElementById("panel");
const listEl = document.getElementById("list");
const crumbsEl = document.getElementById("crumbs");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const typeTabs = document.getElementById("typeTabs");
const nameInput = document.getElementById("nameInput");
const urlInput = document.getElementById("urlInput");
const urlRow = document.getElementById("urlRow");
const colorRow = document.getElementById("colorRow");
const swatchesEl = document.getElementById("swatches");
const colorInput = document.getElementById("colorInput");

let items = []; // { id, type: "folder" | "link", parentId, name, url, color }
let currentId = null; // null = root
let editingId = null; // null = adding new
let modalType = "folder";
let pickedColor = COLORS[5];
let dragId = null;

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const getItem = (id) => items.find((i) => i.id === id);

async function load() {
  try {
    const r = await chrome.storage.local.get(STORE_KEY);
    items = r[STORE_KEY] || [];
  } catch (e) {
    console.error("Load failed:", e);
  }
  render();
}

function save() {
  return chrome.storage.local.set({ [STORE_KEY]: items });
}

// ---------- Helpers ----------
function normalizeUrl(u) {
  u = u.trim();
  if (!u) return "";
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : "https://" + u;
}

function hostOf(u) {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
}

function pathTo(id) {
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

function isDescendant(folderId, ancestorId) {
  // true if folderId is ancestorId or inside it
  let cur = folderId;
  while (cur) {
    if (cur === ancestorId) return true;
    const it = getItem(cur);
    cur = it ? it.parentId : null;
  }
  return false;
}

async function moveItem(id, targetFolderId) {
  const it = getItem(id);
  if (!it || it.parentId === targetFolderId) return;
  if (it.type === "folder" && isDescendant(targetFolderId, id)) return; // can't move into itself
  it.parentId = targetFolderId;
  await save();
  render();
}

async function removeItem(id) {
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
  items = items.filter((i) => !ids.has(i.id));
  await save();
  render();
}

// ---------- Render ----------
function renderCrumbs() {
  crumbsEl.textContent = "";
  const parts = [{ id: null, name: "Home" }, ...pathTo(currentId)];

  parts.forEach((p, idx) => {
    const c = document.createElement("span");
    c.className = "crumb" + (idx === parts.length - 1 ? " current" : "");
    c.textContent = p.name;
    c.addEventListener("click", () => {
      currentId = p.id;
      render();
    });
    c.addEventListener("dragover", (e) => {
      e.preventDefault();
      c.classList.add("drag-over");
    });
    c.addEventListener("dragleave", () => c.classList.remove("drag-over"));
    c.addEventListener("drop", (e) => {
      e.preventDefault();
      c.classList.remove("drag-over");
      if (dragId) moveItem(dragId, p.id);
    });
    crumbsEl.appendChild(c);
    if (idx < parts.length - 1) {
      const sep = document.createElement("span");
      sep.textContent = "›";
      crumbsEl.appendChild(sep);
    }
  });
}

function makeActionBtn(label, title, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    fn();
  });
  return b;
}

function renderItem(it) {
  const row = document.createElement("div");
  row.className = "item";
  row.draggable = true;

  const icon = document.createElement("div");
  icon.className = "icon";
  if (it.type === "folder") {
    icon.innerHTML = FOLDER_SVG;
    icon.style.color = it.color || COLORS[5];
  } else {
    const img = document.createElement("img");
    img.src =
      "https://www.google.com/s2/favicons?domain=" +
      encodeURIComponent(hostOf(it.url)) +
      "&sz=64";
    img.alt = "";
    icon.appendChild(img);
  }

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = it.name;
  if (it.type === "link") {
    const sub = document.createElement("span");
    sub.className = "sub";
    sub.textContent = hostOf(it.url);
    name.appendChild(sub);
  }

  const acts = document.createElement("div");
  acts.className = "acts";
  acts.appendChild(makeActionBtn("✎", "Edit", () => openModal(it.id)));
  acts.appendChild(
    makeActionBtn("✕", "Delete", () => {
      const msg =
        it.type === "folder"
          ? `Delete folder "${it.name}" and everything inside it?`
          : `Delete "${it.name}"?`;
      if (confirm(msg)) removeItem(it.id);
    }),
  );

  row.append(icon, name, acts);

  row.addEventListener("click", () => {
    if (it.type === "folder") {
      currentId = it.id;
      render();
    } else {
      window.open(it.url, "_blank");
    }
  });

  // Drag and drop
  row.addEventListener("dragstart", (e) => {
    dragId = it.id;
    row.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", it.id);
  });
  row.addEventListener("dragend", () => {
    dragId = null;
    row.classList.remove("dragging");
  });
  if (it.type === "folder") {
    row.addEventListener("dragover", (e) => {
      if (dragId && dragId !== it.id) {
        e.preventDefault();
        row.classList.add("drag-over");
      }
    });
    row.addEventListener("dragleave", () => row.classList.remove("drag-over"));
    row.addEventListener("drop", (e) => {
      e.preventDefault();
      row.classList.remove("drag-over");
      if (dragId && dragId !== it.id) moveItem(dragId, it.id);
    });
  }

  return row;
}

function render() {
  // If current folder was deleted, go to root
  if (currentId && !getItem(currentId)) currentId = null;

  renderCrumbs();
  listEl.textContent = "";

  const children = items
    .filter((i) => i.parentId === currentId)
    .sort((a, b) => (a.type === b.type ? 0 : a.type === "folder" ? -1 : 1));

  if (!children.length) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent =
      "Nothing here yet. Click “+ Add” to create a folder or link.";
    listEl.appendChild(e);
    return;
  }
  children.forEach((it) => listEl.appendChild(renderItem(it)));
}

// ---------- Modal ----------
function buildSwatches() {
  swatchesEl.textContent = "";
  COLORS.forEach((c) => {
    const s = document.createElement("button");
    s.type = "button";
    s.className =
      "swatch" +
      (c.toLowerCase() === pickedColor.toLowerCase() ? " active" : "");
    s.style.background = c;
    s.addEventListener("click", () => setColor(c));
    swatchesEl.appendChild(s);
  });
}

function setColor(c) {
  pickedColor = c;
  colorInput.value = c;
  buildSwatches();
}

function setModalType(type) {
  modalType = type;
  typeTabs.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.type === type);
  });
  urlRow.classList.toggle("hidden", type !== "link");
  colorRow.classList.toggle("hidden", type !== "folder");
}

function openModal(id = null) {
  editingId = id;
  const it = id ? getItem(id) : null;

  modalTitle.textContent = it
    ? "Edit " + it.type
    : "Add to " + (currentId ? getItem(currentId).name : "Home");
  typeTabs.classList.toggle("hidden", !!it); // type can't change while editing

  setModalType(it ? it.type : "folder");
  nameInput.value = it ? it.name : "";
  urlInput.value = it && it.type === "link" ? it.url : "";
  setColor(it && it.type === "folder" ? it.color || COLORS[5] : COLORS[5]);

  modal.classList.remove("hidden");
  nameInput.focus();
}

function closeModal() {
  modal.classList.add("hidden");
  editingId = null;
}

async function submitModal() {
  const name = nameInput.value.trim();
  const url = normalizeUrl(urlInput.value);

  if (!name) {
    nameInput.focus();
    return;
  }
  if (modalType === "link" && !url) {
    urlInput.focus();
    return;
  }

  if (editingId) {
    const it = getItem(editingId);
    it.name = name;
    if (it.type === "link") it.url = url;
    else it.color = pickedColor;
  } else {
    items.push({
      id: uid(),
      type: modalType,
      parentId: currentId,
      name,
      url: modalType === "link" ? url : "",
      color: modalType === "folder" ? pickedColor : "",
    });
  }

  await save();
  closeModal();
  render();
}

// ---------- Events ----------
document
  .getElementById("bmToggle")
  .addEventListener("click", () => panel.classList.toggle("open"));
document
  .getElementById("closePanel")
  .addEventListener("click", () => panel.classList.remove("open"));
document.getElementById("addBtn").addEventListener("click", () => openModal());
document.getElementById("cancelBtn").addEventListener("click", closeModal);
document.getElementById("saveBtn").addEventListener("click", submitModal);

typeTabs
  .querySelectorAll(".tab")
  .forEach((t) =>
    t.addEventListener("click", () => setModalType(t.dataset.type)),
  );
colorInput.addEventListener("input", (e) => setColor(e.target.value));

modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
[nameInput, urlInput].forEach((inp) =>
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitModal();
  }),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!modal.classList.contains("hidden")) closeModal();
    else panel.classList.remove("open");
  }
});

load();
