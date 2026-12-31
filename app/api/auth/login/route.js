import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
import { wrap, bad, body, str } from "@/lib/api";
import { DUMMY_HASH } from "@/lib/password";

export const POST = wrap(async (req) => {
  const b = await body(req);
  const phone = toLatin(str(b.phone, 20)), password = typeof b.password === "string" ? b.password.slice(0, 100) : "";
  if (!rateLimit(`login:${ipOf(req)}:${phone}`, 8) || !rateLimit(`loginp:${phone}`, 20))
    return bad("تلاش‌های زیاد؛ ۱۵ دقیقه بعد دوباره امتحان کنید", 429);
  await connectDB();
  const u = await User.findOne({ phone, isActive: true });
  const ok = await bcrypt.compare(password, u?.passwordHash || DUMMY_HASH); // همیشه یک مقایسه انجام می‌شود
  if (u && ok && u.role !== "patient") return bad("کارکنان کلینیک از صفحه‌ی ورود مدیریت وارد شوند", 403);
  if (!u || !ok) return bad("شماره یا رمز اشتباه است", 401);
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }), req);
  return res;
});
