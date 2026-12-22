import {
  getConfig,
  saveConfig,
  getLast,
  backupNow,
  BACKUP_HOUR,
} from "./githubBackup.js";
import { showToast } from "./toast.js";

let modal, repoInput, tokenInput, pathInput, statusEl, backupBtn;

async function runBackup() {
  backupBtn.disabled = true;
  showToast("GitHub-e upload hocche...");
  try {
    const r = await backupNow();
    showToast((r.ok ? "✓ " : "⚠ ") + r.message);
  } finally {
    backupBtn.disabled = false;
  }
}

async function openModal() {
  const cfg = await getConfig();
  repoInput.value = cfg ? cfg.repo : "";
  tokenInput.value = cfg ? cfg.token : "";
  pathInput.value = cfg ? cfg.path : "bookmarks.json";

  const last = await getLast();
  const hour12 = ((BACKUP_HOUR + 11) % 12) + 1;
  const ampm = BACKUP_HOUR >= 12 ? "PM" : "AM";
  statusEl.className = "gh-status" + (last && !last.ok ? " err" : "");
  statusEl.textContent =
    `Roj ${hour12}:00 ${ampm}-e auto backup hobe (Chrome khola thakle). ` +
    (last
      ? `Last: ${last.ok ? "✓" : "⚠"} ${new Date(last.at).toLocaleString("en-US", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })} - ${last.message}`
      : "");

  modal.classList.remove("hidden");
  (cfg ? tokenInput : repoInput).focus();
}

function closeModal() {
  modal.classList.add("hidden");
}

async function save() {
  const repo = repoInput.value.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "");
  const token = tokenInput.value.trim();
  const path = pathInput.value.trim().replace(/^\/+/, "") || "bookmarks.json";

  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return repoInput.focus();
  if (!token) return tokenInput.focus();

  await saveConfig({ repo, token, path });
  closeModal();
  runBackup(); // test right away
}

export function initGithubUI() {
  modal = document.getElementById("ghModal");
  repoInput = document.getElementById("ghRepo");
  tokenInput = document.getElementById("ghToken");
  pathInput = document.getElementById("ghPath");
  statusEl = document.getElementById("ghStatus");
  backupBtn = document.getElementById("githubBtn");

  backupBtn.addEventListener("click", async () => {
    if (await getConfig()) runBackup();
    else openModal();
  });
  document.getElementById("githubSettingsBtn").addEventListener("click", openModal);
  document.getElementById("ghCancel").addEventListener("click", closeModal);
  document.getElementById("ghSave").addEventListener("click", save);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  [repoInput, tokenInput, pathInput].forEach((inp) =>
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save();
    }),
  );
  // capture phase: runs first, so the bookmarks panel does not close too
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        e.preventDefault();
        closeModal();
      }
    },
    true,
  );
}
