import mongoose from "mongoose";
// تنظیمات مطب (یک سند واحد چون فقط یک پزشک داریم)
const Range = { start: String, end: String };   // "09:00"
const S = new mongoose.Schema({
  weekly: [{ day: { type: Number, min: 0, max: 6 }, // 0=شنبه ... 6=جمعه
             isOpen: Boolean, ranges: [Range] }],
  breaks: [Range],                                  // استراحت روزانه
  slotMinutes: { type: Number, default: 30 },
  holidays: [Date],
  cancelPolicyHours: { type: Number, default: 24 }, // حداقل ساعت قبل برای لغو/تغییر
}, { timestamps: true });
export default mongoose.models.Schedule || mongoose.model("Schedule", S);
