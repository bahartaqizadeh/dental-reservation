import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import MedicalRecord from "@/models/MedicalRecord";
// پرونده پزشکی: پزشک/مدیر همه را می‌بیند؛ بیمار فقط پرونده خودش را
export async function GET(req) {
  const { s, err } = await requireUser(["patient", ...DOCTOR]); if (err) return err;
  const p = s.role === "patient" ? s.id : new URL(req.url).searchParams.get("patient");
  if (!isValidObjectId(p)) return NextResponse.json({ error: "بیمار نامعتبر" }, { status: 400 });
  await connectDB();
  return NextResponse.json(await MedicalRecord.find({ patient: p }).sort({ createdAt: -1 }).lean());
}
export async function POST(req) {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const b = await req.json();
  if (!isValidObjectId(b.patient)) return NextResponse.json({ error: "بیمار نامعتبر" }, { status: 400 });
  await connectDB();
  const r = await MedicalRecord.create({
    patient: b.patient, appointment: isValidObjectId(b.appointment) ? b.appointment : undefined,
    diagnosis: b.diagnosis, treatment: b.treatment, prescription: b.prescription,
    teeth: String(b.teeth || "").split(/[,،\s]+/).filter(Boolean),
  });
  return NextResponse.json({ ok: true, id: r._id });
}
