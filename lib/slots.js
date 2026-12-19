import Schedule from "@/models/Schedule";
import Specialty from "@/models/Specialty";
import Appointment from "@/models/Appointment";
import { ensureDefaults } from "@/lib/defaults";
const OFFSET = 3.5 * 3600e3; // ایران: UTC+03:30 (بدون ساعت تابستانی)
export const clinicStr = (d) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
export const at = (date, hm) => new Date(`${date}T${hm}:00+03:30`);
const mins = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
export const ACTIVE = ["pending", "confirmed"];

// staff=true (نوبت دستی/حضوری): بدون فاصله‌ی ۳۰ دقیقه‌ای؛ فقط نوبتی که تمام شده قابل ثبت نیست
export async function getSlots(dateStr, specialtyId, { staff = false } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || "") || isNaN(at(dateStr, "00:00"))) return [];
  await ensureDefaults();
  const [sch, sp] = await Promise.all([Schedule.findOne().lean(), Specialty.findById(specialtyId).lean()]);
  if (!sch || !sp || !sp.isActive) return [];
  if ((sch.holidays || []).some((h) => clinicStr(h) === dateStr)) return [];
  const day = (at(dateStr, "12:00").getUTCDay() + 1) % 7; // 0 = شنبه
  const w = (sch.weekly || []).find((x) => x.day === day);
  if (!w?.isOpen) return [];
  const dur = sp.durationMin || 30, step = sch.slotMinutes || 30;
  const d0 = at(dateStr, "00:00"), d1 = new Date(d0.getTime() + 864e5);
  const booked = await Appointment.find({ start: { $lt: d1 }, end: { $gt: d0 }, status: { $in: ACTIVE } }).select("start end").lean();
  const out = [], now = Date.now();
  for (const r of w.ranges)
    for (let t = mins(r.start); t + dur <= mins(r.end); t += step) {
      if ((sch.breaks || []).some((b) => t < mins(b.end) && t + dur > mins(b.start))) continue;
      const hm = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
      const start = at(dateStr, hm), end = new Date(start.getTime() + dur * 60000);
      const taken = booked.some((a) => a.start < end && a.end > start);
      const ok = staff ? end.getTime() > now : start.getTime() > now + 30 * 60000;
      out.push({ start: start.toISOString(), label: hm, available: !taken && ok });
    }
  return out;
}
