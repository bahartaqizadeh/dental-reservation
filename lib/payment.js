// درگاه زرین‌پال (v4). بدون ZARINPAL_MERCHANT_ID فقط در حالت توسعه/PAYMENT_MOCK=1 یک درگاه آزمایشی داخلی فعال است.
import { randomBytes } from "crypto";
const MID = () => process.env.ZARINPAL_MERCHANT_ID;
const sandbox = () => process.env.ZARINPAL_SANDBOX === "1";
const API = () => (sandbox() ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://payment.zarinpal.com/pg/v4/payment");
const PAY = () => (sandbox() ? "https://sandbox.zarinpal.com/pg/StartPay/" : "https://payment.zarinpal.com/pg/StartPay/");
export const isMock = () => !MID() && (process.env.PAYMENT_MOCK === "1" || process.env.NODE_ENV !== "production");
export const payEnabled = () => !!MID() || isMock();

export function siteUrl(req) {
  const e = process.env.NEXT_PUBLIC_SITE_URL;
  if (e) return e.replace(/\/$/, "");
  const h = req.headers, proto = h.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  return `${proto}://${h.get("x-forwarded-host") || h.get("host")}`;
}
async function zp(path, payload) {
  const r = await fetch(`${API()}/${path}.json`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
  return r.json().catch(() => ({}));
}
// مبلغ‌ها به تومان‌اند
export async function startPayment({ amount, description, callback, mobile }) {
  if (!MID()) {
    if (!isMock()) throw new Error("PAYMENT_NOT_CONFIGURED");
    const a = "MOCK" + randomBytes(8).toString("hex");
    return { authority: a, url: `/pay/mock?authority=${a}&amount=${amount}` };
  }
  const j = await zp("request", { merchant_id: MID(), amount, currency: "IRT", description, callback_url: callback, metadata: mobile ? { mobile } : undefined });
  if (j?.data?.code !== 100 || !j.data.authority) throw new Error("GATEWAY:" + (j?.errors?.message || j?.data?.code || "unknown"));
  return { authority: j.data.authority, url: PAY() + j.data.authority };
}
export async function verifyPayment({ authority, amount }) {
  if (authority.startsWith("MOCK")) return isMock() ? { ok: true, refId: "MOCK-" + authority.slice(4, 12) } : { ok: false };
  const j = await zp("verify", { merchant_id: MID(), amount, authority });
  const c = j?.data?.code; // ۱۰۰ = موفق، ۱۰۱ = قبلاً تأیید شده
  return c === 100 || c === 101 ? { ok: true, refId: String(j.data.ref_id) } : { ok: false };
}
