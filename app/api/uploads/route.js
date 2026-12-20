import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { wrap, bad, str } from "@/lib/api";
import MedicalRecord from "@/models/MedicalRecord";
import Upload from "@/models/Upload";
export const dynamic = "force-dynamic";
const MAX = 4 * 1024 * 1024; // سقف بدنه‌ی توابع Vercel حدود ۴٫۵ مگابایت است؛ کلاینت قبل از ارسال تصویر را کوچک می‌کند
// نوع واقعی فایل از روی بایت‌های ابتدایی تشخیص داده می‌شود، نه نام یا نوع ادعاشده
const sniff = (b) =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg"
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "image/png"
  : b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" ? "image/webp" : null;

export const POST = wrap(async (req) => {
  const { s, err } = await requireUser(DOCTOR); if (err) return err;
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file"), rid = fd?.get("record");
  if (!file || typeof file === "string" || !isValidObjectId(rid)) return bad("فایل یا پرونده نامعتبر است");
  if (file.size > MAX) return bad("حجم تصویر نباید بیشتر از ۴ مگابایت باشد");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return bad("فقط تصویر JPG، PNG یا WebP پذیرفته می‌شود");
  await connectDB();
  const rec = await MedicalRecord.findById(rid);
  if (!rec) return bad("پرونده پیدا نشد", 404);
  if ((rec.images || []).length >= 20) return bad("برای هر پرونده حداکثر ۲۰ تصویر ممکن است");
  const up = await Upload.create({ patient: rec.patient, record: rec._id, name: str(file.name, 100), mime, size: buf.length, data: buf, by: s.id });
  const url = `/api/files/${up._id}`;
  rec.images.push({ url, kind: fd.get("kind") === "photo" ? "photo" : "radiograph" });
  await rec.save();
  return NextResponse.json({ ok: true, url });
});
