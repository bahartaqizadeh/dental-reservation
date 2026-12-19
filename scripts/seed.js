// اجرا: npm run seed   (روی Node 18.18+ کار می‌کند؛ نیازی به --env-file نیست)
import fs from "node:fs";
import crypto from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Schedule from "../models/Schedule.js";
import Specialty from "../models/Specialty.js";
import { DEFAULT_SCHEDULE, DEFAULT_SERVICES } from "../lib/defaults.js";

for (const f of [".env.local", ".env"]) { // بارگذاری ساده‌ی env بدون وابستگی
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
if (!process.env.MONGODB_URI) { console.error("خطا: MONGODB_URI در .env.local تنظیم نشده است."); process.exit(1); }
await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
const made = [];
const mk = async (name, phone, role, pass) => {
  const password = pass || crypto.randomBytes(6).toString("hex");
  const r = await User.updateOne({ phone }, { $setOnInsert: { name, phone, role, passwordHash: await bcrypt.hash(password, 10) } }, { upsert: true });
  if (r.upsertedCount) made.push(`${role} ${phone} رمز: ${password}`);
};
await mk("مدیر سیستم", process.env.SEED_ADMIN_PHONE || "09000000001", "admin", process.env.SEED_ADMIN_PASSWORD);
await mk("دکتر", process.env.SEED_DOCTOR_PHONE || "09000000002", "doctor", process.env.SEED_DOCTOR_PASSWORD);
if (!(await Schedule.findOne())) await Schedule.create(DEFAULT_SCHEDULE);
if (!(await Specialty.countDocuments())) await Specialty.insertMany(DEFAULT_SERVICES.map(([title, durationMin], i) => ({ title, durationMin, visitFee: 0, sortOrder: i + 1 })));
console.log("seed done");
made.forEach((m) => console.log("  ", m));
if (made.length) console.log("رمزها را همین حالا ذخیره کنید؛ دوباره نمایش داده نمی‌شوند. هزینه ویزیت‌ها را از پنل تنظیم کنید.");
await mongoose.disconnect();
