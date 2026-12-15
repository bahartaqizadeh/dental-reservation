import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { signToken, setAuthCookie } from "@/lib/auth";
export async function POST(req) {
  const { phone, password } = await req.json();
  await connectDB();
  const u = await User.findOne({ phone, isActive: true });
  if (!u || !(await bcrypt.compare(password || "", u.passwordHash)))
    return NextResponse.json({ error: "شماره یا رمز اشتباه است" }, { status: 401 });
  const res = NextResponse.json({ ok: true, role: u.role });
  setAuthCookie(res, await signToken({ id: u._id.toString(), role: u.role, name: u.name }));
  return res;
}
