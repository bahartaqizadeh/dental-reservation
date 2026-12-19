import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, signToken, verifyToken } from "./token";
import { connectDB } from "./db";
import User from "@/models/User";
export { COOKIE, signToken, verifyToken };
export const STAFF = ["doctor", "secretary", "admin"];
export const DOCTOR = ["doctor", "admin"];

// نشست معتبر = توکن معتبر + کاربرِ فعال در دیتابیس (نقش از دیتابیس خوانده می‌شود، نه توکن)
export async function getSession() {
  const t = cookies().get(COOKIE)?.value;
  const p = t ? await verifyToken(t) : null;
  if (!p?.id) return null;
  await connectDB();
  const u = await User.findById(p.id).select("name role isActive").lean().catch(() => null);
  if (!u || !u.isActive) return null;
  return { id: String(u._id), role: u.role, name: u.name };
}
export function setAuthCookie(res, token, req) {
  // secure فقط وقتی که درخواست واقعاً HTTPS است؛ وگرنه روی HTTP مرورگر کوکی را نگه نمی‌دارد و ورود «کار نمی‌کند»
  const https = req ? (req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "")) === "https" : process.env.NODE_ENV === "production";
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: 604800 });
}
// استفاده در API: const { s, err } = await requireUser(STAFF); if (err) return err;
export async function requireUser(roles) {
  const s = await getSession();
  if (!s) return { err: NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 }) };
  if (roles && !roles.includes(s.role)) return { err: NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 }) };
  return { s };
}
