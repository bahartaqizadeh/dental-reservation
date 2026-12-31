import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie, STAFF } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
import { wrap, bad, body, str } from "@/lib/api";
import { passError, DUMMY_HASH } from "@/lib/password";

const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export const POST = wrap(async (req) => {
  const b = await body(req);
  const phone = toLatin(str(b.phone, 20)), password = typeof b.password === "string" ? b.password.slice(0, 100) : "";
  if (!rateLimit(`staff:${ipOf(req)}`, 8) || !rateLimit(`staffp:${phone}`, 20)) return bad("تلاش‌های زیاد؛ ۱۵ دقیقه بعد دوباره امتحان کنید", 429);
  let u;
  if (b.mode === "signup") {
    const secret = process.env.ADMIN_SIGNUP_CODE || "";
    if (secret.length < 12) return bad("ثبت‌نام کارکنان غیرفعال است (ADMIN_SIGNUP_CODE تنظیم نشده)", 403);
    if (!same(str(b.code, 100), secret)) return bad("کد ثبت‌نام اشتباه است", 403);
    const name = str(b.name, 80), pe = passError(password);
    if (!name || !/^09\d{9}$/.test(phone)) return bad("نام و موبایل معتبر وارد کنید");
    if (pe) return bad(pe);
    await connectDB();
    if (await User.findOne({ phone })) return bad("این شماره قبلاً ثبت شده است؛ شماره‌ی دیگری وارد کنید", 409);
    u = await User.create({ name, phone, role: b.role === "doctor" ? "doctor" : "admin", passwordHash: await bcrypt.hash(password, 10) });
  } else {
    await connectDB();
    u = await User.findOne({ phone, isActive: true, role: { $in: STAFF } });
    const ok = await bcrypt.compare(password, u?.passwordHash || DUMMY_HASH);
    if (!u || !ok) return bad("شماره یا رمز اشتباه است", 401);
  }
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }), req);
  return res;
});
