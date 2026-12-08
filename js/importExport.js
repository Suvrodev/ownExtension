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

async function importBookmarks(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data?.items)) throw new Error("Eta bookmark file na");
    const ids = importItems(data.items);
    if (!ids.length) return showToast("Notun kono bookmark paoa jayni");
    showToast(`${ids.length} ti item import holo`, "Undo", () =>
      removeImported(ids),
    );
  } catch (e) {
    showToast("Import hoyni: " + e.message);
  }
}

export function initImportExport() {
  const input = document.getElementById("importFile");
  document
    .getElementById("exportBtn")
    .addEventListener("click", exportBookmarks);
  document
    .getElementById("importBtn")
    .addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    if (input.files[0]) await importBookmarks(input.files[0]);
    input.value = ""; // same file abar select kora jabe
  });
}
