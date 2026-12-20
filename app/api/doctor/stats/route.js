import { NextResponse } from "next/server";
import { wrap, bad, body } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { at, clinicStr } from "@/lib/slots";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
export const dynamic = "force-dynamic";
export const GET = wrap(async () => {
  const { err } = await requireUser(STAFF); if (err) return err;
  await connectDB();
  const today = clinicStr(new Date()), d0 = at(today, "00:00"), d1 = new Date(+d0 + 864e5);
  const dow = (at(today, "12:00").getUTCDay() + 1) % 7, w0 = new Date(+d0 - dow * 864e5), w1 = new Date(+w0 + 7 * 864e5);
  const [todayCount, pending, newPatients, rev, weekList] = await Promise.all([
    Appointment.countDocuments({ start: { $gte: d0, $lt: d1 }, status: { $in: ["pending", "confirmed", "attended", "no_show"] } }),
    Appointment.countDocuments({ status: "pending", start: { $gte: new Date() } }),
    User.countDocuments({ role: "patient", createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }),
    Appointment.aggregate([{ $match: { "payment.status": "paid", "payment.paidAt": { $gte: d0, $lt: d1 } } }, { $group: { _id: null, t: { $sum: "$payment.amount" } } }]),
    Appointment.find({ start: { $gte: w0, $lt: w1 }, status: { $in: ["pending", "confirmed", "attended", "no_show"] } }).select("start").lean(),
  ]);
  const week = Array(7).fill(0);
  weekList.forEach((a) => { week[Math.round((at(clinicStr(a.start), "00:00") - w0) / 864e5)]++; });
  return NextResponse.json({ today, todayCount, pending, newPatients, revenueToday: rev[0]?.t || 0, week, todayIndex: dow });
});
