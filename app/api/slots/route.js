import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSlots } from "@/lib/slots";
import { isValidObjectId } from "mongoose";
export async function GET(req) {
  const q = new URL(req.url).searchParams;
  if (!isValidObjectId(q.get("specialty"))) return NextResponse.json({ error: "خدمت نامعتبر" }, { status: 400 });
  await connectDB();
  return NextResponse.json(await getSlots(q.get("date"), q.get("specialty")));
}
