import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { getSlots, clinicStr, at, ACTIVE } from "@/lib/slots";
import { toLatin, fmtDT } from "@/lib/fa";
import { wrap, bad, body, str, isDay } from "@/lib/api";
import { tempPassword } from "@/lib/password";
import { sendSms, notifyClinic } from "@/lib/sms";
import Appointment from "@/models/Appointment";
import Specialty from "@/models/Specialty";
import User from "@/models/User";
export const dynamic = "force-dynamic";

const MAX_ACTIVE_PER_PATIENT = 3; // جلوگیری از اشغال همه‌ی ساعت‌ها توسط یک نفر
const STATUSES = ["pending", "confirmed", "rejected", "cancelled", "attended", "no_show"];

export const GET = wrap(async (req) => {
  const { s, err } = await requireUser();
  if (err) return err;
  await connectDB();
  const q = new URL(req.url).searchParams;
  const f = {};
  if (s.role === "patient") f.patient = s.id;
  else {
    const date = q.get("date"), from = q.get("from"), to = q.get("to");
    if (date) { if (!isDay(date)) return bad("تاریخ نامعتبر"); f.start = { $gte: at(date, "00:00"), $lt: new Date(at(date, "00:00").getTime() + 864e5) }; }
    else if (from && to) { if (!isDay(from) || !isDay(to)) return bad("تاریخ نامعتبر"); f.start = { $gte: at(from, "00:00"), $lt: at(to, "00:00") }; }
    if (q.get("status")) f.status = { $in: q.get("status").split(",").filter((x) => STATUSES.includes(x)) };
  }
  const list = await Appointment.find(f).sort(s.role === "patient" ? { start: -1 } : { start: 1 }).limit(300)
    .populate("specialty", "title visitFee").populate("patient", "name phone").lean();
  return NextResponse.json(list);
});

export const POST = wrap(async (req) => {
  const { s, err } = await requireUser();
  if (err) return err;
  const b = await body(req);
  if (!isValidObjectId(b.specialty) || !b.start) return bad("اطلاعات نامعتبر");
  await connectDB();
  const start = new Date(b.start);
  if (isNaN(start)) return bad("زمان نامعتبر");
  const staff = STAFF.includes(s.role);
  const slot = (await getSlots(clinicStr(start), b.specialty, { staff })).find((x) => x.available && +new Date(x.start) === +start);
  if (!slot) return bad("این ساعت دیگر خالی نیست", 409);

  let patient = s.id, patientDoc = null, created = null;
  if (staff) { // نوبت دستی توسط پزشک/منشی
    const phone = toLatin(str(b.patientPhone, 20)), name = str(b.patientName, 80);
    if (!/^09\d{9}$/.test(phone) || !name) return bad("نام و موبایل بیمار را وارد کنید");
    let u = await User.findOne({ phone });
    if (u && u.role !== "patient") return bad("این شماره متعلق به یکی از کارکنان است");
    if (!u) { // حساب جدید با رمز موقت؛ رمز را به منشی نشان می‌دهیم تا به بیمار بدهد
      const pw = tempPassword();
      u = await User.create({ name, phone, passwordHash: await bcrypt.hash(pw, 10) });
      created = pw;
    }
    patient = u._id; patientDoc = u;
  } else {
    const n = await Appointment.countDocuments({ patient: s.id, status: { $in: ACTIVE }, start: { $gt: new Date() } });
    if (n >= MAX_ACTIVE_PER_PATIENT) return bad(`حداکثر ${MAX_ACTIVE_PER_PATIENT} نوبت فعال می‌توانید داشته باشید؛ ابتدا یکی را لغو کنید یا منتظر برگزاری آن بمانید`, 429);
  }
  const sp = await Specialty.findById(b.specialty);
  if (!sp) return bad("خدمت پیدا نشد", 404);
  const end = new Date(+start + (sp.durationMin || 30) * 60000);
  let a;
  try {
    a = await Appointment.create({
      patient, specialty: sp._id, start, end,
      status: staff ? "confirmed" : "pending", note: str(b.note, 500), payment: { amount: sp.visitFee },
    });
  } catch (e) {
    if (e.code === 11000) return bad("این ساعت همین الان رزرو شد", 409);
    throw e;
  }
  // ایندکس یکتا فقط شروع دقیق را می‌گیرد؛ هم‌پوشانی نوبت‌هایی با مدت متفاوت را اینجا می‌گیریم (نفرِ دیرتر کنار می‌رود)
  const clash = await Appointment.exists({ _id: { $lt: a._id }, status: { $in: ACTIVE }, start: { $lt: end }, end: { $gt: start } });
  if (clash) { await Appointment.deleteOne({ _id: a._id }); return bad("این ساعت همین الان رزرو شد", 409); }

  if (staff && patientDoc) sendSms(patientDoc.phone, `نوبت شما برای ${fmtDT(start)} ثبت شد.`);
  if (!staff) notifyClinic(`درخواست نوبت جدید: ${s.name} - ${fmtDT(start)}`);
  return NextResponse.json({ ok: true, id: a._id, ...(created ? { tempPassword: created } : {}) });
});
