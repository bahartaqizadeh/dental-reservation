import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const key = () => new TextEncoder().encode(process.env.JWT_SECRET);
export const COOKIE = "token";
export async function signToken(payload) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d").sign(key());
}
export async function verifyToken(t) {
  try { return (await jwtVerify(t, key())).payload; } catch { return null; }
}
export async function getSession() {
  const t = cookies().get(COOKIE)?.value;
  return t ? verifyToken(t) : null;
}
export function setAuthCookie(res, token) {
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 604800 });
}
