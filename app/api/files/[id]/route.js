import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, DOCTOR } from "@/lib/auth";
import { wrap, bad } from "@/lib/api";
import MedicalRecord from "@/models/MedicalRecord";
import Upload from "@/models/Upload";
export const dynamic = "force-dynamic";

// دسترسی خصوصی: پزشک/مدیر همه را می‌بیند، بیمار فقط تصاویر خودش را
export const GET = wrap(async (_req, { params }) => {
  const { s, err } = await requireUser(["patient", ...DOCTOR]); if (err) return err;
  if (!isValidObjectId(params.id)) return bad("پیدا نشد", 404);
  await connectDB();
  const f = await Upload.findById(params.id).select("+data");
  if (!f) return bad("پیدا نشد", 404);
  if (s.role === "patient" && String(f.patient) !== s.id) return bad("دسترسی ندارید", 403);
  const buf = Buffer.from(f.data);
  return new NextResponse(buf, { headers: { "Content-Type": f.mime, "Content-Length": String(buf.length), "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
});
export const DELETE = wrap(async (_req, { params }) => {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  if (!isValidObjectId(params.id)) return bad("پیدا نشد", 404);
  await connectDB();
  const f = await Upload.findByIdAndDelete(params.id);
  if (!f) return bad("پیدا نشد", 404);
  await MedicalRecord.updateOne({ _id: f.record }, { $pull: { images: { url: `/api/files/${params.id}` } } });
  return NextResponse.json({ ok: true });
});
