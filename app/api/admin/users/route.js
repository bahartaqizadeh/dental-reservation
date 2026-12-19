import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { toLatin } from "@/lib/fa";
import User from "@/models/User";
const ROLES = ["doctor", "secretary", "admin"];
export async function GET() {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  await connectDB();
  return NextResponse.json(await User.find({ role: { $in: ROLES } }).select("name phone role isActive").lean());
}
export async function POST(req) {
  const { s, err } = await requireUser(DOCTOR); if (err) return err;
  const b = await req.json(), phone = toLatin(b.phone || "").trim();
  if (!ROLES.includes(b.role) || (b.role === "admin" && s.role !== "admin"))
    return NextResponse.json({ error: "نقش مجاز نیست" }, { status: 403 });
  if (!(b.name || "").trim() || !/^09\d{9}$/.test(phone) || (b.password || "").length < 8)
    return NextResponse.json({ error: "اطلاعات نامعتبر (رمز حداقل ۸ کاراکتر)" }, { status: 400 });
  await connectDB();
  if (await User.findOne({ phone })) return NextResponse.json({ error: "این شماره قبلاً ثبت شده" }, { status: 409 });
  await User.create({ name: b.name.trim(), phone, role: b.role, passwordHash: await bcrypt.hash(b.password, 10) });
  return NextResponse.json({ ok: true });
}
export async function PATCH(req) { // فعال/غیرفعال کردن کاربر
  const { s, err } = await requireUser(DOCTOR); if (err) return err;
  const b = await req.json();
  if (!isValidObjectId(b.id) || b.id === s.id) return NextResponse.json({ error: "نامعتبر" }, { status: 400 });
  await connectDB();
  const t = await User.findOne({ _id: b.id, role: { $in: ROLES } }).select("role");
  if (!t) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
  if (t.role === "admin" && s.role !== "admin") return NextResponse.json({ error: "فقط مدیر می‌تواند حساب مدیر را تغییر دهد" }, { status: 403 });
  await User.updateOne({ _id: b.id }, { isActive: !!b.isActive });
  return NextResponse.json({ ok: true });
}
