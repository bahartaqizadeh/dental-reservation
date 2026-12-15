import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
export async function POST(req) {
  const b = await req.json();
  const name = (b.name || "").trim(), phone = toLatin(b.phone || "").trim(), password = b.password || "";
  if (!rateLimit(`reg:${ipOf(req)}`, 5, 60 * 60 * 1000))
    return NextResponse.json({ error: "تعداد ثبت‌نام بیش از حد مجاز است" }, { status: 429 });
  if (!name || !/^09\d{9}$/.test(phone) || password.length < 6)
    return NextResponse.json({ error: "اطلاعات نامعتبر است (موبایل ۱۱ رقمی، رمز حداقل ۶ کاراکتر)" }, { status: 400 });
  await connectDB();
  if (await User.findOne({ phone })) return NextResponse.json({ error: "این شماره قبلاً ثبت شده" }, { status: 409 });
  const u = await User.create({ name, phone, passwordHash: await bcrypt.hash(password, 10) }); // نقش همیشه patient
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }));
  return res;
}
