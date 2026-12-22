const SEARCH_KEY = "nx_recent_searches";
const VIEW_KEY = "nx_recent_views";

function pushUnique(key: string, value: string, max = 10) {
  if (typeof window === "undefined" || !value.trim()) return;
  try {
    const raw = window.localStorage.getItem(key);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = [value, ...list.filter((item) => item !== value)].slice(0, max);
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {}
}

export function trackSearch(query: string) {
  const clean = query.trim().toLowerCase();
  if (clean.length < 2) return;
  pushUnique(SEARCH_KEY, clean, 8);
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "SEARCH", query: clean }),
  }).catch(() => {});
}

export function trackProductView(productId: string) {
  if (!productId) return;
  pushUnique(VIEW_KEY, productId, 12);
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "VIEW_PRODUCT", productId }),
  }).catch(() => {});
}

export function getLocalTrackingParams(): string {
  if (typeof window === "undefined") return "";
  try {
    const q: string[] = JSON.parse(window.localStorage.getItem(SEARCH_KEY) ?? "[]");
    const viewed: string[] = JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? "[]");
    const params = new URLSearchParams();
    if (q.length) params.set("q", q.join(","));
    if (viewed.length) params.set("viewed", viewed.join(","));
    return params.toString();
  } catch {
    return "";
  }
}
