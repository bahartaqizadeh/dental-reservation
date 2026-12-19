import { NextResponse } from "next/server";
import { wrap, bad, body } from "@/lib/api";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { cleanSpec } from "@/lib/specialty";
import Specialty from "@/models/Specialty";
import Appointment from "@/models/Appointment";

export const PATCH = wrap(async (req, { params }) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "نامعتبر" }, { status: 400 });
  const { d, error } = cleanSpec(await req.json().catch(() => ({})), true);
  if (error) return NextResponse.json({ error }, { status: 400 });
  await connectDB();
  if (d.title && (await Specialty.findOne({ title: d.title, _id: { $ne: params.id } })))
    return NextResponse.json({ error: "این خدمت قبلاً ثبت شده" }, { status: 409 });
  const r = await Specialty.findByIdAndUpdate(params.id, d, { new: true, runValidators: true });
  return r ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "خدمت پیدا نشد" }, { status: 404 });
});

// حذف فقط وقتی هیچ نوبتی برای این خدمت ثبت نشده؛ وگرنه باید غیرفعال شود (تاریخچه نوبت‌ها حفظ می‌شود)
export const DELETE = wrap(async (_req, { params }) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "نامعتبر" }, { status: 400 });
  await connectDB();
  if (await Appointment.exists({ specialty: params.id }))
    return NextResponse.json({ error: "برای این خدمت نوبت ثبت شده است؛ به‌جای حذف، آن را غیرفعال کنید" }, { status: 409 });
  await Specialty.deleteOne({ _id: params.id });
  return NextResponse.json({ ok: true });
});
