import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Schedule from "../models/Schedule.js";
await mongoose.connect(process.env.MONGODB_URI);
const mk = async (name, phone, role, pass) =>
  User.updateOne({ phone }, { $setOnInsert: { name, phone, role, passwordHash: await bcrypt.hash(pass, 10) } }, { upsert: true });
await mk("مدیر سیستم", "09000000001", "admin", "admin123");
await mk("دکتر", "09000000002", "doctor", "doctor123");
if (!(await Schedule.findOne())) await Schedule.create({
  weekly: [0,1,2,3,4,5,6].map(d => ({ day: d, isOpen: d < 5, ranges: [{ start: "09:00", end: "17:00" }] })),
  breaks: [{ start: "13:00", end: "14:00" }],
});
console.log("seed done — رمزها را حتماً عوض کنید"); process.exit(0);
