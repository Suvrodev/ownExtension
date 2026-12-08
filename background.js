// Whenever a biddabari.com page loads inside any iframe, inject content.js into that exact frame
chrome.webNavigation.onCompleted.addListener(
  (details) => {
    if (details.frameId === 0) return; // only iframes, not top-level tabs

    chrome.scripting
      .executeScript({
        target: { tabId: details.tabId, frameIds: [details.frameId] },
        files: ["content.js"],
      })
      .then(() => console.log("[bg] injected into frame", details.frameId))
      .catch((e) => console.error("[bg] inject failed:", e));
  },
  { url: [{ hostSuffix: "biddabari.com" }] },
);
