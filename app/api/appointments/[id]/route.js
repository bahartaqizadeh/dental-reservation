import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { sendSms } from "@/lib/sms";
import { fmtDT } from "@/lib/fa";
import Appointment from "@/models/Appointment";
import Schedule from "@/models/Schedule";

const MAP = { confirm: ["confirmed", ["pending"]], reject: ["rejected", ["pending"]], cancel: ["cancelled", ["pending", "confirmed"]],
  attended: ["attended", ["confirmed"]], no_show: ["no_show", ["confirmed"]] };

export async function PATCH(req, { params }) {
  const { s, err } = await requireUser();
  if (err) return err;
  if (!isValidObjectId(params.id)) return NextResponse.json({ error: "نامعتبر" }, { status: 400 });
  const { action } = await req.json();
  await connectDB();
  const a = await Appointment.findById(params.id).populate("patient", "phone name");
  if (!a) return NextResponse.json({ error: "نوبت پیدا نشد" }, { status: 404 });
  const staff = STAFF.includes(s.role);

  if (!staff) { // بیمار فقط نوبت خودش را لغو می‌کند، با رعایت سیاست لغو
    if (String(a.patient._id) !== s.id || action !== "cancel") return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    const hours = (await Schedule.findOne().lean())?.cancelPolicyHours ?? 24;
    if (+a.start - Date.now() < hours * 3600e3)
      return NextResponse.json({ error: `لغو نوبت تا ${hours} ساعت قبل از زمان نوبت ممکن است` }, { status: 400 });
  }
  if (action === "paid" && staff) {
    a.payment.status = "paid"; a.payment.paidAt = new Date(); await a.save();
    return NextResponse.json({ ok: true });
  }
  const m = MAP[action];
  if (!m || !m[1].includes(a.status)) return NextResponse.json({ error: "این تغییر وضعیت مجاز نیست" }, { status: 400 });
  a.status = m[0]; await a.save();
  if (staff && action === "confirm") sendSms(a.patient.phone, `نوبت شما برای ${fmtDT(a.start)} تأیید شد.`);
  if (staff && action === "reject") sendSms(a.patient.phone, `متأسفانه نوبت ${fmtDT(a.start)} پذیرفته نشد. لطفاً زمان دیگری انتخاب کنید.`);
  return NextResponse.json({ ok: true, status: a.status });
}
