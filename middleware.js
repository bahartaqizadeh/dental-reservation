import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
export async function middleware(req) {
  const t = req.cookies.get("token")?.value;
  if (!t || !(await verifyToken(t))) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*"] };
