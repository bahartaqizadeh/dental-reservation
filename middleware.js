import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/token";
export async function middleware(req) {
  const t = req.cookies.get("token")?.value;
  const s = t ? await verifyToken(t) : null;
  const { pathname } = req.nextUrl;
  if (!s) {
    const u = new URL("/login", req.url);
    u.searchParams.set("next", pathname);
    return NextResponse.redirect(u);
  }
  if (pathname.startsWith("/doctor") && !["doctor", "secretary", "admin"].includes(s.role))
    return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*", "/doctor/:path*", "/booking/:path*"] };
