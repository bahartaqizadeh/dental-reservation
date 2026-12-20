import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { wrap } from "@/lib/api";
import { verifyPayment, siteUrl } from "@/lib/payment";
import { notifyClinic } from "@/lib/sms";
import { fmtDT, money } from "@/lib/fa";
import Appointment from "@/models/Appointment";
export const dynamic = "force-dynamic";

// بازگشت از درگاه: نتیجه همیشه با verify سمت سرور تأیید می‌شود
export const GET = wrap(async (req) => {
  const q = new URL(req.url).searchParams, authority = q.get("Authority") || "";
  const to = (r) => NextResponse.redirect(new URL(`/dashboard?pay=${r}`, siteUrl(req)), 303);
  if (!/^[A-Za-z0-9]{8,64}$/.test(authority)) return to("failed");
  await connectDB();
  const a = await Appointment.findOne({ "payment.authority": authority }).populate("patient", "name");
  if (!a) return to("failed");
  if (a.payment.status === "paid" || a.payment.status === "refund_due") return to("ok");
  if (q.get("Status") !== "OK") return to("cancel");
  const v = await verifyPayment({ authority, amount: a.payment.amount }).catch(() => ({ ok: false }));
  if (!v.ok) return to("failed");
  a.payment.status = ["cancelled", "rejected"].includes(a.status) ? "refund_due" : "paid"; // وسط راه لغو شده باشد
  a.payment.refId = v.refId; a.payment.paidAt = new Date();
  await a.save();
  notifyClinic(`پرداخت آنلاین ${money(a.payment.amount)} از ${a.patient?.name || "بیمار"} برای نوبت ${fmtDT(a.start)} دریافت شد.`);
  return to("ok");
});
