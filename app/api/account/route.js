import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import { wrap, bad, body } from "@/lib/api";
import { passError, newRecoveryCode } from "@/lib/password";
import User from "@/models/User";
export const dynamic = "force-dynamic";

// PATCH: تغییر رمز | POST: صدور کد بازیابی جدید. هر دو «رمز فعلی» می‌خواهند.
async function check(s, current) {
  if (!rateLimit(`acct:${s.id}`, 10)) return { err: bad("تلاش‌های زیاد؛ کمی بعد دوباره امتحان کنید", 429) };
  await connectDB();
  const u = await User.findById(s.id);
  if (!u || typeof current !== "string" || !(await bcrypt.compare(current, u.passwordHash))) return { err: bad("رمز فعلی اشتباه است", 401) };
  return { u };
}
export const PATCH = wrap(async (req) => {
  const { s, err } = await requireUser(); if (err) return err;
  const b = await body(req), pe = passError(b.next); if (pe) return bad(pe);
  const r = await check(s, b.current); if (r.err) return r.err;
  r.u.passwordHash = await bcrypt.hash(b.next, 10); await r.u.save();
  return NextResponse.json({ ok: true });
});
export const POST = wrap(async (req) => {
  const { s, err } = await requireUser(); if (err) return err;
  const b = await body(req);
  const r = await check(s, b.current); if (r.err) return r.err;
  const rc = newRecoveryCode(); r.u.recoveryHash = rc.hash; await r.u.save();
  return NextResponse.json({ ok: true, recoveryCode: rc.plain });
});
