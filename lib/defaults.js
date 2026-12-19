// مقادیر پیش‌فرض: اگر seed اجرا نشده باشد، سایت اولین بار خودش ساعات کاری و خدمات پایه را می‌سازد.
import Schedule from "../models/Schedule.js";
import Specialty from "../models/Specialty.js";
export const DEFAULT_SCHEDULE = {
  weekly: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day: d, isOpen: d < 5, ranges: [{ start: "09:00", end: "17:00" }] })), // شنبه تا چهارشنبه
  breaks: [{ start: "13:00", end: "14:00" }],
  slotMinutes: 30, cancelPolicyHours: 24, holidays: [],
};
export const DEFAULT_SERVICES = [
  ["ویزیت عمومی", 30], ["ایمپلنت", 60], ["ارتودنسی", 45], ["ترمیم و زیبایی", 45], ["جرم‌گیری", 30], ["مشاوره تخصصی", 30],
];
let done = false;
export async function ensureDefaults() {
  if (done) return;
  // upsert اتمیک: فقط یک درخواست «اولین ساخت» را انجام می‌دهد
  const before = await Schedule.findOneAndUpdate({}, { $setOnInsert: DEFAULT_SCHEDULE }, { upsert: true, new: false });
  if (!before && !(await Specialty.countDocuments()))
    await Specialty.insertMany(DEFAULT_SERVICES.map(([title, durationMin], i) => ({ title, durationMin, visitFee: 0, sortOrder: i + 1 })));
  done = true;
}
