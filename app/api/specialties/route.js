import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { connectDB } from "@/lib/db";
import Specialty from "@/models/Specialty";
export async function GET() {
  await connectDB();
  return NextResponse.json(await Specialty.find({ isActive: true }).sort({ createdAt: 1 }).lean());
}
