import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import User from "../models/User.js";
import Schedule from "../models/Schedule.js";
import Specialty from "../models/Specialty.js";
await mongoose.connect(process.env.MONGODB_URI);
const made = [];
const mk = async (name, phone, role, pass) => {
  const password = pass || crypto.randomBytes(6).toString("hex");
  const r = await User.updateOne({ phone }, { $setOnInsert: { name, phone, role, passwordHash: await bcrypt.hash(password, 10) } }, { upsert: true });
  if (r.upsertedCount) made.push(`${role} ${phone} رمز: ${password}`);
};
await mk("مدیر سیستم", process.env.SEED_ADMIN_PHONE || "09000000001", "admin", process.env.SEED_ADMIN_PASSWORD);
await mk("دکتر", process.env.SEED_DOCTOR_PHONE || "09000000002", "doctor", process.env.SEED_DOCTOR_PASSWORD);
if (!(await Schedule.findOne())) await Schedule.create({
  weekly: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day: d, isOpen: d < 5, ranges: [{ start: "09:00", end: "17:00" }] })),
  breaks: [{ start: "13:00", end: "14:00" }],
});
if (!(await Specialty.countDocuments())) await Specialty.insertMany([
  ["ویزیت عمومی", 30], ["ایمپلنت", 60], ["ارتودنسی", 45], ["ترمیم و زیبایی", 45], ["جرم‌گیری", 30], ["مشاوره تخصصی", 30],
].map(([title, durationMin]) => ({ title, durationMin, visitFee: 0 })));
console.log("seed done");
made.forEach((m) => console.log("  ", m));
if (made.length) console.log("رمزها را همین حالا ذخیره کنید؛ دوباره نمایش داده نمی‌شوند. هزینه ویزیت‌ها را از پنل/دیتابیس تنظیم کنید.");
process.exit(0);
