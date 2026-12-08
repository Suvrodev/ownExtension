export function normalizeUrl(u) {
  u = (u || "").trim();
  if (!u) return "";
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : "https://" + u;
}

export function hostOf(u) {
  try {
    return new URL(u).hostname;
  } catch {
    return "";
  }
}

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
