import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, ipOf } from "@/lib/rateLimit";
import { toLatin } from "@/lib/fa";
import { wrap, bad, body, str } from "@/lib/api";
import { passError, newRecoveryCode } from "@/lib/password";

export const POST = wrap(async (req) => {
  const b = await body(req);
  const name = str(b.name, 80), phone = toLatin(str(b.phone, 20)), password = typeof b.password === "string" ? b.password : "";
  if (!rateLimit(`reg:${ipOf(req)}`, 10, 60 * 60 * 1000)) return bad("تعداد ثبت‌نام بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید", 429);
  if (!name) return bad("نام و نام خانوادگی را وارد کنید");
  if (!/^09\d{9}$/.test(phone)) return bad("موبایل باید ۱۱ رقم و با ۰۹ شروع شود");
  const pe = passError(password); if (pe) return bad(pe);
  await connectDB();
  if (await User.findOne({ phone })) return bad("این شماره قبلاً ثبت شده است؛ وارد شوید یا رمز را بازیابی کنید", 409);
  const rc = newRecoveryCode();
  const u = await User.create({ name, phone, passwordHash: await bcrypt.hash(password, 10), recoveryHash: rc.hash }); // نقش همیشه patient
  const res = NextResponse.json({ ok: true, role: u.role, recoveryCode: rc.plain }); // کد بازیابی فقط همین یک‌بار نمایش داده می‌شود
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }), req);
  return res;
});
