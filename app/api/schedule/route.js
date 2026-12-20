import { NextResponse } from "next/server";
import { wrap, bad, body } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF, DOCTOR } from "@/lib/auth";
import { cleanSchedule, fitsSchedule } from "@/lib/schedule";
import { ensureDefaults } from "@/lib/defaults";
import Schedule from "@/models/Schedule";
import Appointment from "@/models/Appointment";
export const dynamic = "force-dynamic";

export const GET = wrap(async () => {
  const { err } = await requireUser(STAFF); if (err) return err;
  await connectDB(); await ensureDefaults();
  return NextResponse.json((await Schedule.findOne().lean()) || {});
});

export const PUT = wrap(async (req) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const { doc, error } = cleanSchedule(await req.json().catch(() => null));
  if (error) return NextResponse.json({ error }, { status: 400 });
  await connectDB();
  const cur = await Schedule.findOne();
  if (cur) await Schedule.updateOne({ _id: cur._id }, doc); else await Schedule.create(doc);
  // نوبت‌های فعالِ آینده که با برنامه‌ی جدید نمی‌خوانند را گزارش می‌کنیم (لغو خودکار نمی‌شوند)
  const future = await Appointment.find({ status: { $in: ["pending", "confirmed"] }, start: { $gte: new Date() } })
    .select("start end").sort({ start: 1 }).limit(2000).lean();
  const bad = future.filter((a) => !fitsSchedule(doc, a.start, a.end));
  return NextResponse.json({ ok: true, conflictCount: bad.length, conflicts: bad.slice(0, 5).map((a) => ({ _id: a._id, start: a.start })) });
});
