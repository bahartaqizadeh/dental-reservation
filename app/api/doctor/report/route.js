import { NextResponse } from "next/server";
import { wrap, bad, body } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
export const dynamic = "force-dynamic";
export const GET = wrap(async (req) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const days = Math.min(365, Math.max(1, +new URL(req.url).searchParams.get("days") || 30));
  const since = new Date(Date.now() - days * 864e5);
  await connectDB();
  const [byStatus, bySpec, rev, patients] = await Promise.all([
    Appointment.aggregate([{ $match: { start: { $gte: since } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Appointment.aggregate([{ $match: { start: { $gte: since }, status: { $in: ["confirmed", "attended"] } } }, { $group: { _id: "$specialty", n: { $sum: 1 } } },
      { $lookup: { from: "specialties", localField: "_id", foreignField: "_id", as: "s" } }, { $project: { n: 1, title: { $arrayElemAt: ["$s.title", 0] } } }]),
    Appointment.aggregate([{ $match: { "payment.status": "paid", "payment.paidAt": { $gte: since } } }, { $group: { _id: null, t: { $sum: "$payment.amount" } } }]),
    User.countDocuments({ role: "patient" }),
  ]);
  return NextResponse.json({ days, byStatus, bySpec, revenue: rev[0]?.t || 0, patients });
});
