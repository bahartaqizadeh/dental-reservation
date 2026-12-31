import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/token";
// فقط صفحه‌های پنل محافظت می‌شوند؛ /booking عمداً باز است تا کاربر قبل از ورود هم تقویم و ساعت‌های خالی را ببیند.
export async function middleware(req) {
  const t = req.cookies.get("token")?.value;
  const s = t ? await verifyToken(t) : null;
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const staffArea = pathname.startsWith("/admin") || pathname.startsWith("/doctor");
  if (!s) {
    const u = new URL(staffArea ? "/admin/login" : "/login", req.url);
    u.searchParams.set("next", pathname);
    return NextResponse.redirect(u);
  }
  if (pathname.startsWith("/admin") && !["doctor", "admin"].includes(s.role))
    return NextResponse.redirect(new URL("/admin/login", req.url));
  if (pathname.startsWith("/doctor") && !["doctor", "secretary", "admin"].includes(s.role))
    return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*", "/doctor/:path*", "/admin/:path*"] };
