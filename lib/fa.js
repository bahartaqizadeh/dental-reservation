// ابزار فارسی/شمسی؛ سمت کلاینت و سرور
export const toLatin = (s = "") => String(s).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
export const toFa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
export const money = (n) => toFa(Number(n || 0).toLocaleString("en-US")) + " تومان";
export const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const jf = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "Asia/Tehran" });
export function toJ(d) {
  const p = Object.fromEntries(jf.formatToParts(d).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
  return { y: p.year, m: p.month, d: p.day };
}
function monthStart(y, m) {
  let d = new Date(Date.UTC(y + 621, 2, 21 + Math.round((m - 1) * 30.5), 9));
  const t = y * 12 + m, D = 864e5;
  for (let i = 0; i < 24; i++) {
    const j = toJ(d), o = j.y * 12 + j.m;
    if (o === t && j.d === 1) return d;
    if (o === t) d = new Date(d.getTime() - (j.d - 1) * D);
    else if (o < t) d = new Date(d.getTime() + ((31 - j.d) + (t - o - 1) * 30 + 1) * D);
    else d = new Date(d.getTime() - (j.d + (o - t - 1) * 30) * D);
  }
  return d;
}
export function monthGrid(y, m) {
  const s = monthStart(y, m), nx = monthStart(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1);
  const n = Math.round((nx - s) / 864e5);
  return {
    first: (s.getUTCDay() + 1) % 7, // 0 = شنبه
    days: Array.from({ length: n }, (_, i) => ({ jd: i + 1, g: new Date(s.getTime() + i * 864e5).toISOString().slice(0, 10) })),
  };
}
export const todayStr = () => new Date(Date.now() + 3.5 * 3600e3).toISOString().slice(0, 10);
const dF = new Intl.DateTimeFormat("fa-IR", { dateStyle: "long", timeZone: "Asia/Tehran" });
const tF = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Tehran" });
export const fmtDate = (x) => dF.format(new Date(x));
export const fmtTime = (x) => tF.format(new Date(x));
export const fmtDT = (x) => `${fmtDate(x)}، ${fmtTime(x)}`;
export const STATUS = {
  pending: ["در انتظار تأیید", "#fff1d6", "#7a4b00"], confirmed: ["تأیید شده", "#e1ecff", "#1e4fa8"],
  rejected: ["ردشده", "#fde3e0", "#8a1c12"], cancelled: ["لغو شده", "#eef2f7", "#5a6b86"],
  attended: ["مراجعه کرد", "#d9f5e5", "#14562f"], no_show: ["غیبت", "#fde3e0", "#8a1c12"],
};
