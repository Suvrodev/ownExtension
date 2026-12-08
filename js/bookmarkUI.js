import {
  subscribe,
  getCurrentId,
  setCurrent,
  childrenOf,
  pathTo,
  moveItem,
  removeItem,
  restoreItems,
  rootLabel,
  DEFAULT_COLOR,
} from "./bookmarkData.js";
import { onStatus } from "./storage.js";
import { openModal } from "./bookmarkModal.js";
import { showToast } from "./toast.js";
import { hostOf } from "./utils.js";

const FOLDER_SVG =
  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/></svg>';

let panel, listEl, crumbsEl;
let dragId = null;

function renderCrumbs() {
  crumbsEl.textContent = "";
  const parts = [{ id: null, name: rootLabel() }, ...pathTo(getCurrentId())];

  parts.forEach((p, idx) => {
    const c = document.createElement("span");
    c.className = "crumb" + (idx === parts.length - 1 ? " current" : "");
    c.textContent = p.name;
    c.addEventListener("click", () => setCurrent(p.id));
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

function actionBtn(label, title, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    fn();
  });
  return b;
}

function buildItem(it) {
  const row = document.createElement("div");
  row.className = "item";
  row.draggable = true;

  // Icon
  const icon = document.createElement("div");
  icon.className = "icon";
  if (it.type === "folder") {
    icon.innerHTML = FOLDER_SVG;
    icon.style.color = it.color || DEFAULT_COLOR;
  } else {
    const img = document.createElement("img");
    img.src =
      "https://www.google.com/s2/favicons?domain=" +
      encodeURIComponent(hostOf(it.url)) +
      "&sz=64";
    img.alt = "";
    icon.appendChild(img);
  }

  // Name
  const name = document.createElement("div");
  name.className = "name";
  name.textContent = it.name;
  if (it.type === "link") {
    const sub = document.createElement("span");
    sub.className = "sub";
    sub.textContent = hostOf(it.url);
    name.appendChild(sub);
  }

  // Edit / Delete
  const acts = document.createElement("div");
  acts.className = "acts";
  acts.appendChild(actionBtn("✎", "Edit", () => openModal(it.id)));
  acts.appendChild(
    actionBtn("✕", "Delete", () => {
      const removed = removeItem(it.id); // removed instantly
      showToast(`Deleted "${it.name}"`, "Undo", () => restoreItems(removed));
    }),
  );

  row.append(icon, name, acts);

  // Open
  row.addEventListener("click", () => {
    if (it.type === "folder") setCurrent(it.id);
    else window.open(it.url, "_blank");
  });

  // Drag & drop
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
  renderCrumbs();
  listEl.textContent = "";

  const children = childrenOf(getCurrentId());
  if (!children.length) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent =
      "Nothing here yet. Click “+ Add” to create a folder or link.";
    listEl.appendChild(e);
    return;
  }
  children.forEach((it) => listEl.appendChild(buildItem(it)));
}

export function initBookmarkUI() {
  panel = document.getElementById("panel");
  listEl = document.getElementById("list");
  crumbsEl = document.getElementById("crumbs");

  document
    .getElementById("bmToggle")
    .addEventListener("click", () => panel.classList.toggle("open"));
  document
    .getElementById("closePanel")
    .addEventListener("click", () => panel.classList.remove("open"));
  document
    .getElementById("addBtn")
    .addEventListener("click", () => openModal());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !e.defaultPrevented)
      panel.classList.remove("open");
  });

  subscribe(render);
  onStatus(render); // root name changes when a folder is connected
  render();
}
