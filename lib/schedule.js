// اعتبارسنجی و منطق ساعات کاری (بدون وابستگی به دیتابیس)
const OFFSET = 3.5 * 3600e3; // ایران: UTC+03:30
const clinicStr = (d) => new Date(new Date(d).getTime() + OFFSET).toISOString().slice(0, 10);
const atTime = (date, hm) => new Date(`${date}T${hm}:00+03:30`);
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const toMin = (hm) => +hm.slice(0, 2) * 60 + +hm.slice(3);
const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const okRange = (r) => HM.test(r?.start || "") && HM.test(r?.end || "") && toMin(r.start) < toMin(r.end);
const overlaps = (list) => {
  const a = [...list].sort((x, y) => toMin(x.start) - toMin(y.start));
  return a.some((r, i) => i > 0 && toMin(r.start) < toMin(a[i - 1].end));
};
const clean = (arr) => arr.map((r) => ({ start: r.start, end: r.end }));

// خروجی: { doc } یا { error }
export function cleanSchedule(b) {
  if (!b || !Array.isArray(b.weekly) || b.weekly.length !== 7) return { error: "برنامه هفتگی باید ۷ روز داشته باشد" };
  const seen = new Set(), weekly = [];
  for (const w of b.weekly) {
    if (!Number.isInteger(w?.day) || w.day < 0 || w.day > 6 || seen.has(w.day)) return { error: "روز هفته نامعتبر است" };
    seen.add(w.day);
    const ranges = Array.isArray(w.ranges) ? clean(w.ranges.map((r) => r || {})) : [];
    if (ranges.length > 4 || !ranges.every(okRange)) return { error: `ساعت کاری ${DAYS[w.day]} نامعتبر است (شروع باید قبل از پایان باشد)` };
    if (overlaps(ranges)) return { error: `بازه‌های ${DAYS[w.day]} با هم همپوشانی دارند` };
    if (w.isOpen && !ranges.length) return { error: `برای ${DAYS[w.day]} حداقل یک بازه کاری تعیین کنید` };
    weekly.push({ day: w.day, isOpen: !!w.isOpen, ranges });
  }
  weekly.sort((a, c) => a.day - c.day);
  const breaks = Array.isArray(b.breaks) ? clean(b.breaks.map((r) => r || {})) : [];
  if (breaks.length > 6 || !breaks.every(okRange)) return { error: "ساعت استراحت نامعتبر است" };
  if (overlaps(breaks)) return { error: "بازه‌های استراحت با هم همپوشانی دارند" };
  const hol = [...new Set((Array.isArray(b.holidays) ? b.holidays : []).map(String))];
  if (hol.length > 500) return { error: "تعداد روزهای تعطیل بیش از حد است" };
  for (const h of hol) {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(h) ? atTime(h, "00:00") : null;
    if (!d || isNaN(d) || clinicStr(d) !== h) return { error: `تاریخ تعطیلی نامعتبر است: ${h}` };
  }
  hol.sort();
  return {
    doc: {
      weekly, breaks,
      slotMinutes: Math.min(120, Math.max(10, Math.round(+b.slotMinutes) || 30)),
      cancelPolicyHours: Math.min(720, Math.max(0, Math.round(+b.cancelPolicyHours) || 0)),
      holidays: hol.map((h) => atTime(h, "00:00")),
    },
  };
}

// آیا بازه‌ی [start,end) کاملاً داخل ساعات کاری است؟ (روز باز، غیرتعطیل، داخل یک بازه، بدون برخورد با استراحت)
export function fitsSchedule(sch, start, end) {
  const ds = clinicStr(start);
  if ((sch.holidays || []).some((h) => clinicStr(h) === ds)) return false;
  const day = (atTime(ds, "12:00").getUTCDay() + 1) % 7; // 0 = شنبه
  const w = (sch.weekly || []).find((x) => x.day === day);
  if (!w?.isOpen) return false;
  const loc = new Date(new Date(start).getTime() + OFFSET);
  const s = loc.getUTCHours() * 60 + loc.getUTCMinutes();
  const e = s + Math.round((new Date(end) - new Date(start)) / 60000);
  if (e > 1440) return false;
  if (!(w.ranges || []).some((r) => toMin(r.start) <= s && e <= toMin(r.end))) return false;
  return !(sch.breaks || []).some((r) => s < toMin(r.end) && e > toMin(r.start));
}
