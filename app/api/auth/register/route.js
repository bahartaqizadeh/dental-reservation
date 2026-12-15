import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
export async function POST(req) {
  const { name, phone, password } = await req.json();
  if (!name || !/^09\d{9}$/.test(phone || "") || (password || "").length < 6)
    return NextResponse.json({ error: "اطلاعات نامعتبر است" }, { status: 400 });
  await connectDB();
  if (await User.findOne({ phone }))
    return NextResponse.json({ error: "این شماره قبلاً ثبت شده" }, { status: 409 });
  const u = await User.create({ name, phone, passwordHash: await bcrypt.hash(password, 10) });
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }));
  return res;
}
