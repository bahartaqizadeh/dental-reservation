import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { wrap, bad } from "@/lib/api";
import { tempPassword } from "@/lib/password";
import User from "@/models/User";

// بازنشانی رمز بیمار توسط مطب (بدون پیامک): رمز موقت را به بیمار حضوری/تلفنی بدهید
export const POST = wrap(async (_req, { params }) => {
  const { err } = await requireUser(STAFF); if (err) return err;
  if (!isValidObjectId(params.id)) return bad("نامعتبر");
  await connectDB();
  const pw = tempPassword();
  const r = await User.updateOne({ _id: params.id, role: "patient" }, { passwordHash: await bcrypt.hash(pw, 10) });
  if (!r.matchedCount) return bad("بیمار پیدا نشد", 404);
  return NextResponse.json({ ok: true, tempPassword: pw });
});
