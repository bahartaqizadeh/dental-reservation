import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { sendSms, notifyClinic } from "@/lib/sms";
import { fmtDT } from "@/lib/fa";
import { wrap, bad, body } from "@/lib/api";
import Appointment from "@/models/Appointment";
import Schedule from "@/models/Schedule";

const MAP = { confirm: ["confirmed", ["pending"]], reject: ["rejected", ["pending"]], cancel: ["cancelled", ["pending", "confirmed"]],
  attended: ["attended", ["confirmed"]], no_show: ["no_show", ["confirmed"]] };

export const PATCH = wrap(async (req, { params }) => {
  const { s, err } = await requireUser();
  if (err) return err;
  if (!isValidObjectId(params.id)) return bad("نامعتبر");
  const { action } = await body(req);
  await connectDB();
  const a = await Appointment.findById(params.id).populate("patient", "phone name");
  if (!a) return bad("نوبت پیدا نشد", 404);
  const staff = STAFF.includes(s.role);

  if (!staff) { // بیمار فقط نوبت خودش را لغو می‌کند، با رعایت سیاست لغو
    if (String(a.patient?._id) !== s.id || action !== "cancel") return bad("دسترسی ندارید", 403);
    const hours = (await Schedule.findOne().lean())?.cancelPolicyHours ?? 24;
    if (+a.start - Date.now() < hours * 3600e3) return bad(`لغو نوبت تا ${hours} ساعت قبل از زمان نوبت ممکن است`);
  }
  if (action === "paid" && staff) {
    if (!["confirmed", "attended"].includes(a.status)) return bad("پرداخت فقط برای نوبت‌های تأییدشده یا انجام‌شده ثبت می‌شود");
    a.payment.status = "paid"; a.payment.method = a.payment.method || "cash"; a.payment.paidAt = new Date(); await a.save();
    return NextResponse.json({ ok: true });
  }
  if (action === "refunded" && staff) {
    if (a.payment?.status !== "refund_due") return bad("بازپرداختی در انتظار نیست");
    a.payment.status = "refunded"; await a.save();
    return NextResponse.json({ ok: true });
  }
  const m = MAP[action];
  if (!m || !m[1].includes(a.status)) return bad("این تغییر وضعیت مجاز نیست");
  const was = a.status;
  a.status = m[0];
  if (["cancelled", "rejected"].includes(a.status) && a.payment?.status === "paid") { a.payment.status = "refund_due"; notifyClinic(`نوبت پرداخت‌شده ${a.patient?.name || ""} لغو شد؛ بازپرداخت لازم است.`); }
  await a.save();
  const phone = a.patient?.phone;
  if (staff && phone) {
    if (action === "confirm") sendSms(phone, `نوبت شما برای ${fmtDT(a.start)} تأیید شد.`);
    if (action === "reject") sendSms(phone, `متأسفانه نوبت ${fmtDT(a.start)} پذیرفته نشد. لطفاً زمان دیگری انتخاب کنید.`);
    if (action === "cancel") sendSms(phone, `نوبت ${fmtDT(a.start)} توسط مطب لغو شد. لطفاً زمان دیگری رزرو کنید.`);
  }
  if (!staff) notifyClinic(`${a.patient?.name || "بیمار"} نوبت ${fmtDT(a.start)} را لغو کرد (${was === "confirmed" ? "تأییدشده" : "در انتظار"}).`);
  return NextResponse.json({ ok: true, status: a.status });
});
