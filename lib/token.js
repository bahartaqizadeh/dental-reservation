// edge-safe (برای middleware)
import { SignJWT, jwtVerify } from "jose";
export const COOKIE = "token";
const key = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 16) throw new Error("JWT_SECRET تنظیم نشده یا کوتاه‌تر از ۱۶ کاراکتر است");
  return new TextEncoder().encode(s);
};
export async function signToken(payload) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
}
export async function verifyToken(t) {
  try { return (await jwtVerify(t, key())).payload; } catch { return null; }
}
