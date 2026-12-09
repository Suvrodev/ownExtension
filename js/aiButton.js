const AI_URLS = [
  "https://chatgpt.com/",
  "https://gemini.google.com/app",
  "https://claude.ai/new",
];

export function initAiButton() {
  document.getElementById("aiBtn").addEventListener("click", () => {
    AI_URLS.forEach((url, i) => {
      // chrome.tabs.create is not stopped by the popup blocker
      if (globalThis.chrome?.tabs) chrome.tabs.create({ url, active: i === 0 });
      else window.open(url, "_blank");
    });
  });
}
