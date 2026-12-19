import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
import { wrap, bad, body, str } from "@/lib/api";
import { passError, newRecoveryCode, normCode, DUMMY_HASH } from "@/lib/password";

// بازیابی رمز بدون پیامک: شماره + «کد بازیابی» که هنگام ثبت‌نام نمایش داده شد
export const POST = wrap(async (req) => {
  const b = await body(req);
  const phone = toLatin(str(b.phone, 20)), code = normCode(toLatin(str(b.code, 30))), password = typeof b.password === "string" ? b.password : "";
  if (!rateLimit(`reset:${ipOf(req)}`, 10) || !rateLimit(`resetp:${phone}`, 5)) return bad("تلاش‌های زیاد؛ ۱۵ دقیقه بعد دوباره امتحان کنید", 429);
  if (!/^09\d{9}$/.test(phone) || code.length !== 8) return bad("شماره یا کد بازیابی نامعتبر است");
  const pe = passError(password); if (pe) return bad(pe);
  await connectDB();
  const u = await User.findOne({ phone, isActive: true });
  const ok = await bcrypt.compare(code, u?.recoveryHash || DUMMY_HASH);
  if (!u || !u.recoveryHash || !ok) return bad("شماره یا کد بازیابی اشتباه است. اگر کد را ندارید، به مطب مراجعه کنید تا رمز شما را بازنشانی کنند.", 401);
  const rc = newRecoveryCode(); // کد یک‌بارمصرف است؛ کد جدید صادر می‌شود
  u.passwordHash = await bcrypt.hash(password, 10); u.recoveryHash = rc.hash; await u.save();
  const res = NextResponse.json({ ok: true, role: u.role, recoveryCode: rc.plain });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }), req);
  return res;
});
