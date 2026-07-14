const BASE = `${process.env.REACT_APP_API_URL || "http://localhost:4000/api"}`;

export function getToken() { return localStorage.getItem("ca_token"); }
export function setToken(t) { localStorage.setItem("ca_token", t); }
export function clearToken() { localStorage.removeItem("ca_token"); localStorage.removeItem("ca_user"); }
export function getUser() { try { return JSON.parse(localStorage.getItem("ca_user") || "null"); } catch { return null; } }
export function setUser(u) { localStorage.setItem("ca_user", JSON.stringify(u)); }

export async function apiFetch(path, opts = {}) {
  const token = getToken();
  const headers = { ...(opts.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (opts.body && !(opts.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { ...opts, headers });
  if (res.status === 401) { clearToken(); window.location.href = "/login"; throw new Error("Unauthorized"); }
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || "Request failed"); }
  return res.json();
}

export function buildFormData(obj, fileKey, file) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") fd.append(k, v); });
  if (file && fileKey) fd.append(fileKey, file);
  return fd;
}

export function imgUrl(p) {
  if (!p) return null;
  if (p.startsWith("http")) return p;
  const baseUrl = (process.env.REACT_APP_API_URL || "http://localhost:4000/api").replace(/\/api\/?$/, "");
  return baseUrl + p;
}

// Currency config — LKR first
export const CURRENCIES = {
  LKR: { symbol: "Rs", code: "LKR", name: "Sri Lankan Rupee" },
  INR: { symbol: "₹", code: "INR", name: "Indian Rupee" },
  USD: { symbol: "$", code: "USD", name: "US Dollar" },
  GBP: { symbol: "£", code: "GBP", name: "British Pound" },
  AED: { symbol: "د.إ", code: "AED", name: "UAE Dirham" },
};

export function formatPts(amount, currency = "LKR") {
  if (!amount && amount !== 0) return `${CURRENCIES[currency]?.symbol || "Rs"} 0`;
  const sym = CURRENCIES[currency]?.symbol || "Rs";
  if (currency === "LKR") {
    // LKR: show full number with commas — e.g. Rs 1,000,000
    if (amount >= 1000000) return `${sym} ${(amount / 1000000).toFixed(2)}M`;
   // if (amount >= 1000)    return `${sym} ${amount.toLocaleString("en-US")}`;
    return `${sym} ${amount}`;
  }
  if (currency === "INR") {
    if (amount >= 10000000) return `${sym}${(amount / 10000000).toFixed(2)} Cr`;
   // if (amount >= 100000)   return `${sym}${(amount / 100000).toFixed(1)} L`;
   // if (amount >= 1000)     return `${sym}${(amount / 1000).toFixed(0)} K`;
    return `${sym}${amount}`;
  }
  // USD, GBP, AED
  if (amount >= 1000000) return `${sym}${(amount / 1000000).toFixed(2)}M`;
  //if (amount >= 1000)    return `${sym}${(amount / 1000).toFixed(1)}K`;
  return `${sym}${amount.toLocaleString()}`;
}
