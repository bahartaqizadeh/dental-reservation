import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { toLatin } from "@/lib/fa";
import { wrap, bad, body, str } from "@/lib/api";
import { passError } from "@/lib/password";
import User from "@/models/User";
export const dynamic = "force-dynamic";
const ROLES = ["doctor", "secretary", "admin"];
export const GET = wrap(async () => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  await connectDB();
  return NextResponse.json(await User.find({ role: { $in: ROLES } }).select("name phone role isActive").lean());
});
export const POST = wrap(async (req) => {
  const { s, err } = await requireUser(DOCTOR); if (err) return err;
  const b = await body(req), phone = toLatin(str(b.phone, 20)), name = str(b.name, 80);
  if (!ROLES.includes(b.role) || (b.role === "admin" && s.role !== "admin")) return bad("نقش مجاز نیست", 403);
  if (!name || !/^09\d{9}$/.test(phone)) return bad("نام و موبایل معتبر وارد کنید");
  const pe = passError(b.password); if (pe) return bad(pe);
  await connectDB();
  if (await User.findOne({ phone })) return bad("این شماره قبلاً ثبت شده", 409);
  await User.create({ name, phone, role: b.role, passwordHash: await bcrypt.hash(b.password, 10) });
  return NextResponse.json({ ok: true });
});
export const PATCH = wrap(async (req) => { // فعال/غیرفعال کردن کاربر (از همان لحظه دسترسی قطع می‌شود)
  const { s, err } = await requireUser(DOCTOR); if (err) return err;
  const b = await body(req);
  if (!isValidObjectId(b.id) || b.id === s.id) return bad("نامعتبر");
  await connectDB();
  const t = await User.findOne({ _id: b.id, role: { $in: ROLES } }).select("role");
  if (!t) return bad("کاربر پیدا نشد", 404);
  if (t.role === "admin" && s.role !== "admin") return bad("فقط مدیر می‌تواند حساب مدیر را تغییر دهد", 403);
  await User.updateOne({ _id: b.id }, { isActive: !!b.isActive });
  return NextResponse.json({ ok: true });
});
