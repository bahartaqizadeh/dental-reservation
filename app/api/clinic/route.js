import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ensureDefaults } from "@/lib/defaults";
import { wrap } from "@/lib/api";
import { payEnabled } from "@/lib/payment";
import Schedule from "@/models/Schedule";
export const dynamic = "force-dynamic";
// اطلاعات عمومی لازم برای صفحه‌ی رزرو: سیاست لغو + وضعیت ورود کاربر
export const GET = wrap(async () => {
  await connectDB(); await ensureDefaults();
  const [sch, s] = await Promise.all([Schedule.findOne().select("cancelPolicyHours").lean(), getSession().catch(() => null)]);
  return NextResponse.json({ cancelPolicyHours: sch?.cancelPolicyHours ?? 24, pay: payEnabled(), user: s ? { name: s.name, role: s.role } : null });
});
