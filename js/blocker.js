// "Block" button: websites added here cannot be opened until they are unblocked.
// Uses Chrome's declarativeNetRequest dynamic rules (no extra permission needed).
import { showToast } from "./toast.js";

const KEY = "blocked_sites_v1";
const PROTECTED = ["biddabari.com"]; // the new tab page itself, can't be blocked

// "https://www.Facebook.com/abc" -> "facebook.com" ("" if it is not a website)
export function normalizeSite(input) {
  let s = (input || "").trim().toLowerCase();
  if (!s) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(s)) s = "https://" + s;
  let host;
  try {
    host = new URL(s).hostname;
  } catch {
    return "";
  }
  host = host.replace(/^www\./, "");
  return /^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(host) ? host : "";
}

const isProtected = (h) => PROTECTED.some((p) => h === p || h.endsWith("." + p));

async function getList() {
  return (await chrome.storage.local.get(KEY))[KEY] || [];
}

// Makes Chrome's blocking rules match the list (also covers subdomains)
async function syncRules(list) {
  const dnr = chrome.declarativeNetRequest;
  const old = await dnr.getDynamicRules();
  await dnr.updateDynamicRules({
    removeRuleIds: old.map((r) => r.id),
    addRules: list.map((site, i) => ({
      id: i + 1,
      priority: 1,
      action: { type: "block" },
      condition: {
        urlFilter: `||${site}^`,
        resourceTypes: ["main_frame", "sub_frame"],
      },
    })),
  });
}

async function applyList(list) {
  await syncRules(list); // if this fails, the list is not saved
  await chrome.storage.local.set({ [KEY]: list });
}

export function initBlocker() {
  const modal = document.getElementById("blockModal");
  const input = document.getElementById("blockInput");
  const listEl = document.getElementById("blockList");
  const count = document.getElementById("blockCount");
  let list = [];

  const open = () => {
    modal.classList.remove("hidden");
    input.focus();
  };
  const close = () => modal.classList.add("hidden");

  function render() {
    count.textContent = list.length ? list.length : "";
    listEl.textContent = "";
    if (!list.length) {
      const e = document.createElement("div");
      e.className = "block-empty";
      e.textContent = "Kono website block kora nei.";
      listEl.appendChild(e);
      return;
    }
    list.forEach((site) => {
      const row = document.createElement("div");
      row.className = "block-row";
      const name = document.createElement("span");
      name.className = "block-site";
      name.textContent = site;
      const btn = document.createElement("button");
      btn.className = "btn-ghost";
      btn.type = "button";
      btn.textContent = "Unblock";
      btn.addEventListener("click", () => unblock(site));
      row.append(name, btn);
      listEl.appendChild(row);
    });
  }

  async function block() {
    const site = normalizeSite(input.value);
    if (!site) {
      showToast("Website-er naam thik na (jemon facebook.com)");
      return input.focus();
    }
    if (isProtected(site))
      return showToast(site + " block kora jabe na, eta tomar new tab-er page");
    if (list.includes(site)) return showToast(site + " age theke block kora ache");
    try {
      await applyList([...list, site]);
      list = [...list, site];
      input.value = "";
      render();
      showToast(site + " block kora holo");
    } catch (e) {
      showToast("Block hoyni: " + e.message);
    }
  }

  async function unblock(site) {
    try {
      const next = list.filter((s) => s !== site);
      await applyList(next);
      list = next;
      render();
      showToast(site + " unblock kora holo");
    } catch (e) {
      showToast("Unblock hoyni: " + e.message);
    }
  }

  document.getElementById("blockBtn").addEventListener("click", open);
  document.getElementById("blockClose").addEventListener("click", close);
  document.getElementById("blockAdd").addEventListener("click", block);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") block();
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  // capture phase: runs first, so the bookmarks panel does not close too
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        e.preventDefault();
        close();
      }
    },
    true,
  );

  // load saved list and make sure Chrome's rules match it
  getList().then(async (saved) => {
    list = saved;
    render();
    try {
      await syncRules(list);
    } catch (e) {
      console.error("[blocker] sync failed:", e);
    }
  });
}
