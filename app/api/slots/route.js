import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSlots } from "@/lib/slots";
import { getSession, STAFF } from "@/lib/auth";
import { wrap, bad } from "@/lib/api";
import { isValidObjectId } from "mongoose";
export const dynamic = "force-dynamic";
export const GET = wrap(async (req) => {
  const q = new URL(req.url).searchParams;
  if (!isValidObjectId(q.get("specialty"))) return bad("خدمت نامعتبر");
  await connectDB();
  const s = await getSession().catch(() => null);
  return NextResponse.json(await getSlots(q.get("date"), q.get("specialty"), { staff: !!s && STAFF.includes(s.role) }));
});
