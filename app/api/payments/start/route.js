import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { wrap, bad, body } from "@/lib/api";
import { startPayment, payEnabled, siteUrl } from "@/lib/payment";
import Appointment from "@/models/Appointment";
export const dynamic = "force-dynamic";

// مبلغ همیشه از روی تعرفه‌ی خدمت در سرور محاسبه می‌شود (از کلاینت گرفته نمی‌شود)
export const POST = wrap(async (req) => {
  const { s, err } = await requireUser(); if (err) return err;
  const { appointment } = await body(req);
  if (!isValidObjectId(appointment)) return bad("نوبت نامعتبر است");
  await connectDB();
  const a = await Appointment.findById(appointment).populate("specialty", "title visitFee").populate("patient", "phone");
  if (!a) return bad("نوبت پیدا نشد", 404);
  if (s.role === "patient" && String(a.patient?._id) !== s.id) return bad("دسترسی ندارید", 403);
  if (!payEnabled()) return bad("پرداخت آنلاین هنوز پیکربندی نشده است", 503);
  if (!["pending", "confirmed"].includes(a.status) || a.start < new Date()) return bad("برای این نوبت پرداخت ممکن نیست");
  if (a.payment?.status === "paid") return bad("این نوبت قبلاً پرداخت شده است");
  const amount = Math.round(a.specialty?.visitFee || 0);
  if (amount < 1000) return bad("برای این خدمت هزینه‌ای تعریف نشده است");
  let g;
  try { g = await startPayment({ amount, description: `ویزیت ${a.specialty.title}`, callback: `${siteUrl(req)}/api/payments/callback`, mobile: a.patient?.phone }); }
  catch (e) { console.error("[payment]", e); return bad("اتصال به درگاه پرداخت برقرار نشد؛ کمی بعد دوباره تلاش کنید", 502); }
  a.payment.authority = g.authority; a.payment.amount = amount; a.payment.method = "online";
  await a.save();
  return NextResponse.json({ ok: true, url: g.url });
});
