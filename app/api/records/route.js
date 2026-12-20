import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { wrap, bad, body, str } from "@/lib/api";
import MedicalRecord from "@/models/MedicalRecord";
import User from "@/models/User";
export const dynamic = "force-dynamic";
// پرونده پزشکی: پزشک/مدیر همه را می‌بیند؛ بیمار فقط پرونده خودش را
export const GET = wrap(async (req) => {
  const { s, err } = await requireUser(["patient", ...DOCTOR]); if (err) return err;
  const p = s.role === "patient" ? s.id : new URL(req.url).searchParams.get("patient");
  if (!isValidObjectId(p)) return bad("بیمار نامعتبر");
  await connectDB();
  return NextResponse.json(await MedicalRecord.find({ patient: p }).sort({ createdAt: -1 }).limit(200).lean());
});
export const POST = wrap(async (req) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const b = await body(req);
  if (!isValidObjectId(b.patient)) return bad("بیمار نامعتبر");
  const diagnosis = str(b.diagnosis, 2000), treatment = str(b.treatment, 2000), prescription = str(b.prescription, 2000);
  if (!diagnosis && !treatment && !prescription) return bad("حداقل یکی از فیلدهای تشخیص، درمان یا نسخه را پر کنید");
  await connectDB();
  if (!(await User.exists({ _id: b.patient, role: "patient" }))) return bad("بیمار پیدا نشد", 404);
  const r = await MedicalRecord.create({
    patient: b.patient, appointment: isValidObjectId(b.appointment) ? b.appointment : undefined,
    diagnosis, treatment, prescription,
    teeth: str(b.teeth, 200).split(/[,،\s]+/).filter(Boolean).slice(0, 40),
  });
  return NextResponse.json({ ok: true, id: r._id });
});
