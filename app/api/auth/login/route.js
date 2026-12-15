import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
export async function POST(req) {
  const b = await req.json();
  const phone = toLatin(b.phone || "").trim(), password = b.password || "";
  if (!rateLimit(`login:${ipOf(req)}:${phone}`, 8))
    return NextResponse.json({ error: "تلاش‌های زیاد؛ ۱۵ دقیقه بعد دوباره امتحان کنید" }, { status: 429 });
  await connectDB();
  const u = await User.findOne({ phone, isActive: true });
  if (!u || !(await bcrypt.compare(password, u.passwordHash)))
    return NextResponse.json({ error: "شماره یا رمز اشتباه است" }, { status: 401 });
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }));
  return res;
}
