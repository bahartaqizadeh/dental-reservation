import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { getSlots, clinicStr, at } from "@/lib/slots";
import { toLatin } from "@/lib/fa";
import Appointment from "@/models/Appointment";
import Specialty from "@/models/Specialty";
import User from "@/models/User";

export async function GET(req) {
  const { s, err } = await requireUser();
  if (err) return err;
  await connectDB();
  const q = new URL(req.url).searchParams;
  const f = {};
  if (s.role === "patient") f.patient = s.id;
  else {
    const date = q.get("date"), from = q.get("from"), to = q.get("to");
    if (date) f.start = { $gte: at(date, "00:00"), $lt: new Date(at(date, "00:00").getTime() + 864e5) };
    else if (from && to) f.start = { $gte: at(from, "00:00"), $lt: at(to, "00:00") };
    if (q.get("status")) f.status = { $in: q.get("status").split(",") };
  }
  const list = await Appointment.find(f).sort(s.role === "patient" ? { start: -1 } : { start: 1 }).limit(300)
    .populate("specialty", "title").populate("patient", "name phone").lean();
  return NextResponse.json(list);
}

export async function POST(req) {
  const { s, err } = await requireUser();
  if (err) return err;
  const b = await req.json();
  if (!isValidObjectId(b.specialty) || !b.start) return NextResponse.json({ error: "اطلاعات نامعتبر" }, { status: 400 });
  await connectDB();
  const start = new Date(b.start);
  if (isNaN(start)) return NextResponse.json({ error: "زمان نامعتبر" }, { status: 400 });
  const slot = (await getSlots(clinicStr(start), b.specialty)).find((x) => x.available && +new Date(x.start) === +start);
  if (!slot) return NextResponse.json({ error: "این ساعت دیگر خالی نیست" }, { status: 409 });

  const staff = STAFF.includes(s.role);
  let patient = s.id;
  if (staff) { // نوبت دستی توسط پزشک/منشی
    const phone = toLatin(b.patientPhone || "").trim();
    if (!/^09\d{9}$/.test(phone) || !(b.patientName || "").trim())
      return NextResponse.json({ error: "نام و موبایل بیمار را وارد کنید" }, { status: 400 });
    let u = await User.findOne({ phone });
    if (!u) u = await User.create({ name: b.patientName.trim(), phone, passwordHash: await bcrypt.hash(crypto.randomUUID(), 10) });
    patient = u._id;
  }
  const sp = await Specialty.findById(b.specialty);
  try {
    const a = await Appointment.create({
      patient, specialty: sp._id, start, end: new Date(+start + (sp.durationMin || 30) * 60000),
      status: staff ? "confirmed" : "pending", note: (b.note || "").slice(0, 500), payment: { amount: sp.visitFee },
    });
    return NextResponse.json({ ok: true, id: a._id });
  } catch (e) {
    if (e.code === 11000) return NextResponse.json({ error: "این ساعت همین الان رزرو شد" }, { status: 409 });
    throw e;
  }
}
