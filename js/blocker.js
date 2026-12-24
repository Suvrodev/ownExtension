// "Block" button: websites added here can be blocked / unblocked with one click.
// Unblocking keeps the website in the list (green), blocking turns it red.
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

const isProtected = (h) =>
  PROTECTED.some((p) => h === p || h.endsWith("." + p));

// Saved list: [{ site, blocked }]. Older versions saved plain strings (= blocked).
export function normalizeList(raw) {
  return (Array.isArray(raw) ? raw : [])
    .map((x) =>
      typeof x === "string"
        ? { site: x, blocked: true }
        : { site: x && x.site, blocked: !!(x && x.blocked) },
    )
    .filter((x) => x.site);
}

// Chrome rules only for the sites that are currently blocked
export function buildRules(list) {
  return list
    .filter((x) => x.blocked)
    .map((x, i) => ({
      id: i + 1,
      priority: 1,
      action: { type: "block" },
      condition: {
        urlFilter: `||${x.site}^`,
        resourceTypes: ["main_frame", "sub_frame"],
      },
    }));
}

async function getList() {
  return normalizeList((await chrome.storage.local.get(KEY))[KEY]);
}

async function syncRules(list) {
  const dnr = chrome.declarativeNetRequest;
  const old = await dnr.getDynamicRules();
  await dnr.updateDynamicRules({
    removeRuleIds: old.map((r) => r.id),
    addRules: buildRules(list),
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
    const blockedCount = list.filter((x) => x.blocked).length;
    count.textContent = blockedCount || "";
    listEl.textContent = "";
    if (!list.length) {
      const e = document.createElement("div");
      e.className = "block-empty";
      e.textContent = "Kono website add kora nei.";
      listEl.appendChild(e);
      return;
    }
    list.forEach((item) => {
      const row = document.createElement("div");
      row.className = "block-row";

      const dot = document.createElement("span");
      dot.className = "block-dot " + (item.blocked ? "on" : "off");
      dot.title = item.blocked ? "Blocked" : "Unblocked";

      const name = document.createElement("span");
      name.className = "block-site";
      name.textContent = item.site;

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className =
        "block-toggle " + (item.blocked ? "do-unblock" : "do-block");
      toggle.textContent = item.blocked ? "Unblock" : "Block";
      toggle.addEventListener("click", () =>
        setBlocked(item.site, !item.blocked),
      );

      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-ghost block-del";
      del.title = "List theke muche felo";
      del.textContent = "✕";
      del.addEventListener("click", () => remove(item.site));

      row.append(dot, name, toggle, del);
      listEl.appendChild(row);
    });
  }

  async function save(next, message) {
    try {
      await applyList(next);
      list = next;
      render();
      if (message) showToast(message);
      return true;
    } catch (e) {
      showToast("Hoyni: " + e.message);
      return false;
    }
  }

  async function add() {
    const site = normalizeSite(input.value);
    if (!site) {
      showToast("Website-er naam thik na (jemon facebook.com)");
      return input.focus();
    }
    if (isProtected(site))
      return showToast(site + " block kora jabe na, eta tomar new tab-er page");

    const existing = list.find((x) => x.site === site);
    if (existing) {
      input.value = "";
      if (existing.blocked)
        return showToast(site + " age theke block kora ache");
      return setBlocked(site, true);
    }
    if (
      await save([...list, { site, blocked: true }], site + " block kora holo")
    )
      input.value = "";
  }

  // Block / Unblock: the website stays in the list either way
  const setBlocked = (site, blocked) =>
    save(
      list.map((x) => (x.site === site ? { ...x, blocked } : x)),
      site + (blocked ? " block kora holo" : " unblock kora holo"),
    );

  // only the small ✕ button removes a website from the list
  const remove = (site) =>
    save(
      list.filter((x) => x.site !== site),
      site + " list theke muche fela holo",
    );

  document.getElementById("blockBtn").addEventListener("click", open);
  document.getElementById("blockClose").addEventListener("click", close);
  document.getElementById("blockAdd").addEventListener("click", add);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") add();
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
