import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import { sendSms } from "@/lib/sms";
import { fmtDT } from "@/lib/fa";
import { wrap } from "@/lib/api";
import Appointment from "@/models/Appointment";
export const dynamic = "force-dynamic";
// هر ساعت با کرون صدا زده شود: GET /api/cron/reminders  با هدر  Authorization: Bearer <CRON_SECRET>
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
export const GET = wrap(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") || "", `Bearer ${secret}`)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await connectDB();
  const list = await Appointment.find({ status: "confirmed", reminderSent: false, start: { $gt: new Date(), $lte: new Date(Date.now() + 24 * 3600e3) } }).populate("patient", "phone");
  let sent = 0;
  for (const a of list) {
    if (!a.patient?.phone) continue;
    if (await sendSms(a.patient.phone, `یادآوری نوبت: ${fmtDT(a.start)}`)) { await Appointment.updateOne({ _id: a._id }, { reminderSent: true }); sent++; } // ارسال ناموفق دوباره تلاش می‌شود
  }
  return NextResponse.json({ sent, pending: list.length - sent });
});
