import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, signToken, verifyToken } from "./token";
export { COOKIE, signToken, verifyToken };
export const STAFF = ["doctor", "secretary", "admin"];
export const DOCTOR = ["doctor", "admin"];
export async function getSession() {
  const t = cookies().get(COOKIE)?.value;
  return t ? verifyToken(t) : null;
}
export function setAuthCookie(res, token) {
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 604800 });
}
// استفاده در API: const { s, err } = await requireUser(STAFF); if (err) return err;
export async function requireUser(roles) {
  const s = await getSession();
  if (!s) return { err: NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 }) };
  if (roles && !roles.includes(s.role)) return { err: NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 }) };
  return { s };
}
