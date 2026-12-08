import { snapshot, importItems, removeImported } from "./bookmarkData.js";
import { showToast } from "./toast.js";

function exportBookmarks() {
  const data = snapshot();
  if (!data.items.length) return showToast("Export korar moto bookmark nei");

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importBookmarks(files) {
  const ids = [];
  const failed = [];
  for (const file of files) {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data?.items)) throw new Error("not bookmarks");
      ids.push(...importItems(data.items));
    } catch {
      failed.push(file.name);
    }
  }
  let msg = ids.length
    ? `${ids.length} ti item import holo`
    : "Notun kono bookmark import hoyni";
  if (failed.length) msg += `. Pora jayni: ${failed.join(", ")}`;
  if (ids.length) showToast(msg, "Undo", () => removeImported(ids));
  else showToast(msg);
}

// Drag a file from the PC and drop it on the bookmarks panel
function initFileDrop() {
  const panel = document.getElementById("panel");
  const hasFiles = (e) => e.dataTransfer.types.includes("Files");
  const mark = (on) => panel.classList.toggle("file-over", on);

  // Stops Chrome from opening the file if it is dropped on the page
  document.addEventListener("dragover", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    const inside = panel.contains(e.target);
    e.dataTransfer.dropEffect = inside ? "copy" : "none";
    mark(inside);
  });
  document.addEventListener("dragleave", (e) => {
    if (!panel.contains(e.relatedTarget)) mark(false);
  });
  document.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    mark(false);
    if (panel.contains(e.target)) importBookmarks([...e.dataTransfer.files]);
  });
}

export function initImportExport() {
  const input = document.getElementById("importFile");
  document
    .getElementById("exportBtn")
    .addEventListener("click", exportBookmarks);
  document
    .getElementById("importBtn")
    .addEventListener("click", () => input.click());
  initFileDrop();
  input.addEventListener("change", async () => {
    if (input.files.length) await importBookmarks([...input.files]);
    input.value = ""; // same file abar select kora jabe
  });
}
