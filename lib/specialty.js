import { toLatin } from "@/lib/fa";
const num = (v) => Number(toLatin(String(v ?? "")).replace(/[,،\s]/g, ""));
// partial=true برای ویرایش (فقط فیلدهای ارسال‌شده بررسی می‌شوند). خروجی: { d } یا { error }
export function cleanSpec(b = {}, partial = false) {
  const d = {};
  if (!partial || b.title !== undefined) {
    const t = String(b.title || "").trim();
    if (!t || t.length > 60) return { error: "عنوان خدمت الزامی است (حداکثر ۶۰ کاراکتر)" };
    d.title = t;
  }
  if (b.description !== undefined) {
    const x = String(b.description || "").trim();
    if (x.length > 300) return { error: "توضیح حداکثر ۳۰۰ کاراکتر باشد" };
    d.description = x;
  }
  if (!partial || b.visitFee !== undefined) {
    const f = num(b.visitFee);
    if (!Number.isFinite(f) || f < 0 || f > 1e9) return { error: "هزینه ویزیت نامعتبر است" };
    d.visitFee = Math.round(f);
  }
  if (!partial || b.durationMin !== undefined) {
    const m = num(b.durationMin);
    if (!Number.isInteger(m) || m < 5 || m > 480) return { error: "مدت ویزیت باید بین ۵ تا ۴۸۰ دقیقه باشد" };
    d.durationMin = m;
  }
  if (b.isActive !== undefined) d.isActive = !!b.isActive;
  return { d };
}
