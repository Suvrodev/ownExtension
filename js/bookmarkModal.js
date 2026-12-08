import {
  COLORS,
  DEFAULT_COLOR,
  addItem,
  updateItem,
  getItem,
  getCurrentId,
  rootLabel,
} from "./bookmarkData.js";
import { normalizeUrl, hostOf } from "./utils.js";

let modal,
  modalTitle,
  typeTabs,
  nameInput,
  urlInput,
  urlRow,
  colorRow,
  swatchesEl,
  colorInput;
let editingId = null;
let modalType = "folder";
let pickedColor = DEFAULT_COLOR;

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

function setType(type) {
  modalType = type;
  typeTabs.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.type === type);
  });
  urlRow.classList.toggle("hidden", type !== "link");
  colorRow.classList.toggle("hidden", type !== "folder");
}

export function openModal(id = null) {
  editingId = id;
  const it = id ? getItem(id) : null;

  if (it) {
    modalTitle.textContent = "Edit " + it.type;
  } else {
    const cur = getItem(getCurrentId());
    modalTitle.textContent = "Add to " + (cur ? cur.name : rootLabel());
  }
  typeTabs.classList.toggle("hidden", !!it); // type can't change while editing

  setType(it ? it.type : "folder");
  nameInput.value = it ? it.name : "";
  urlInput.value = it && it.type === "link" ? it.url : "";
  setColor(it && it.type === "folder" && it.color ? it.color : DEFAULT_COLOR);

  modal.classList.remove("hidden");
  nameInput.focus();
}

export function closeModal() {
  modal.classList.add("hidden");
  editingId = null;
}

function submit() {
  let name = nameInput.value.trim();
  const url = normalizeUrl(urlInput.value);

  if (modalType === "link") {
    if (!url) {
      urlInput.focus();
      return;
    }
    if (!name) name = hostOf(url) || url;
  } else if (!name) {
    nameInput.focus();
    return;
  }

  if (editingId) {
    const it = getItem(editingId);
    if (it) {
      updateItem(
        editingId,
        it.type === "link" ? { name, url } : { name, color: pickedColor },
      );
    }
  } else {
    addItem({
      type: modalType,
      name,
      url: modalType === "link" ? url : "",
      color: modalType === "folder" ? pickedColor : "",
    });
  }

  closeModal(); // closes right away; saving happens in the background
}

export function initModal() {
  modal = document.getElementById("modal");
  modalTitle = document.getElementById("modalTitle");
  typeTabs = document.getElementById("typeTabs");
  nameInput = document.getElementById("nameInput");
  urlInput = document.getElementById("urlInput");
  urlRow = document.getElementById("urlRow");
  colorRow = document.getElementById("colorRow");
  swatchesEl = document.getElementById("swatches");
  colorInput = document.getElementById("colorInput");

  document.getElementById("cancelBtn").addEventListener("click", closeModal);
  document.getElementById("saveBtn").addEventListener("click", submit);
  typeTabs
    .querySelectorAll(".tab")
    .forEach((t) => t.addEventListener("click", () => setType(t.dataset.type)));
  colorInput.addEventListener("input", (e) => setColor(e.target.value));

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  [nameInput, urlInput].forEach((inp) =>
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      e.preventDefault(); // tells the panel not to close too
      closeModal();
    }
  });
}
