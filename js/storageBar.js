import { getStatus, onStatus, connectFolder, reconnect } from "./storage.js";
import { snapshot, replaceAll } from "./bookmarkData.js";
import { showToast } from "./toast.js";

let bar;

function addButton(label, handler) {
  const b = document.createElement("button");
  b.textContent = label;
  b.addEventListener("click", handler);
  bar.appendChild(b);
}

async function choose() {
  try {
    replaceAll(await connectFolder(snapshot()));
  } catch (e) {
    if (e.name !== "AbortError")
      showToast("Could not connect folder: " + e.message);
  }
}

async function reconn() {
  try {
    replaceAll(await reconnect(snapshot()));
  } catch (e) {
    showToast("Could not reconnect: " + e.message);
  }
}

function render(status) {
  bar.textContent = "";
  bar.className = "storage-bar";

  const msg = document.createElement("span");
  msg.className = "msg";
  bar.appendChild(msg);

  switch (status.state) {
    case "ok":
      msg.textContent = "📁 Saved in folder: " + status.folderName;
      addButton("Change", choose);
      break;
    case "needs-permission":
      bar.classList.add("warn");
      msg.textContent = "⚠ Allow access to folder: " + status.folderName;
      addButton("Reconnect", reconn);
      break;
    case "error":
      bar.classList.add("warn");
      msg.textContent = "⚠ Folder save failed: " + status.message;
      addButton("Reconnect", reconn);
      break;
    case "unsupported":
      msg.textContent =
        "Saved in this browser only (folder saving not supported).";
      break;
    default:
      msg.textContent = "Saved in this browser only.";
      addButton("Choose PC folder", choose);
  }
}

export function initStorageBar() {
  bar = document.getElementById("storageBar");
  onStatus(render);
  render(getStatus());
}
