// Runs only inside the iframe, not in a normal biddabari.com tab
if (window !== window.top) {
  // ====== Ekhane number/color change koro ======
  const FONT_REDUCE = 8; // font size koto px kombe
  const MIN_FONT = 9; // er cheye choto hobe na
  const PADDING_REDUCE = 4; // protiti side er padding koto px kombe
  const BG_COLOR = "#eef2f7"; // page ar white section er notun bg color
  // ============================================

  const SKIP = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "LINK",
    "META",
    "HEAD",
    "TITLE",
    "BR",
    "IMG",
    "VIDEO",
    "IFRAME",
  ]);
  const done = new WeakSet();
  const SIDES = ["Top", "Right", "Bottom", "Left"];

  function isLightOpaque(color) {
    const m = color.match(/rgba?\(([^)]+)\)/);
    if (!m) return false;
    const [r, g, b, a = 1] = m[1].split(",").map((s) => parseFloat(s));
    return a > 0.9 && r >= 235 && g >= 235 && b >= 235;
  }

  function process(root) {
    if (!root || root.nodeType !== 1) return;

    const list = [root, ...root.querySelectorAll("*")].filter(
      (el) =>
        !done.has(el) && !SKIP.has(el.tagName) && !(el instanceof SVGElement),
    );

    // Age shob original value pori, tarpor likhi (double reduce hobe na)
    const data = list.map((el) => {
      const cs = getComputedStyle(el);
      return {
        font: parseFloat(cs.fontSize),
        pad: SIDES.map((s) => parseFloat(cs["padding" + s]) || 0),
        bg: cs.backgroundColor,
        bgImg: cs.backgroundImage,
      };
    });

    list.forEach((el, i) => {
      done.add(el);
      const d = data[i];

      // Font size
      const f = Math.max(d.font - FONT_REDUCE, MIN_FONT);
      el.style.setProperty("font-size", f + "px", "important");

      // Padding
      SIDES.forEach((s, k) => {
        if (d.pad[k] > 0) {
          const p = Math.max(d.pad[k] - PADDING_REDUCE, 0);
          el.style.setProperty(
            "padding-" + s.toLowerCase(),
            p + "px",
            "important",
          );
        }
      });

      // Background (shudhu white/light section, colored button/banner thik thakbe)
      if (d.bgImg === "none" && isLightOpaque(d.bg)) {
        el.style.setProperty("background-color", BG_COLOR, "important");
      }
    });
  }

  function run() {
    document.documentElement.style.setProperty(
      "background-color",
      BG_COLOR,
      "important",
    );
    if (document.body)
      document.body.style.setProperty(
        "background-color",
        BG_COLOR,
        "important",
      );
    process(document.documentElement);
  }

  console.log("[page-tweak] running inside iframe");
  run();
  setTimeout(run, 1000);
  setTimeout(run, 3000);

  // Notun content ashle (scroll, lazy load, menu)
  let pending = [];
  let timer = null;
  new MutationObserver((mutations) => {
    for (const m of mutations) m.addedNodes.forEach((n) => pending.push(n));
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending.forEach(process);
      pending = [];
    }, 100);
  }).observe(document.documentElement, { childList: true, subtree: true });
}
