// محدودسازی ساده در حافظه (برای چند سرور/Serverless از Redis استفاده کنید)
const hits = global._rl || (global._rl = new Map());
export function rateLimit(key, max = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length <= max;
}
export const ipOf = (req) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
