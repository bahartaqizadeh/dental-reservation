import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { sendSms } from "@/lib/sms";
import { fmtDT } from "@/lib/fa";
import Appointment from "@/models/Appointment";
// هر ساعت با کرون (مثلاً Vercel Cron یا cron-job.org) صدا زده شود:
// GET /api/cron/reminders  با هدر  Authorization: Bearer <CRON_SECRET>
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await connectDB();
  const list = await Appointment.find({ status: "confirmed", reminderSent: false, start: { $gt: new Date(), $lte: new Date(Date.now() + 24 * 3600e3) } }).populate("patient", "phone");
  for (const a of list) { await sendSms(a.patient.phone, `یادآوری نوبت: ${fmtDT(a.start)}`); a.reminderSent = true; await a.save(); }
  return NextResponse.json({ sent: list.length });
}
