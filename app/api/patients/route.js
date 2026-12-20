import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF } from "@/lib/auth";
import { toLatin } from "@/lib/fa";
import { wrap, str } from "@/lib/api";
import User from "@/models/User";
export const dynamic = "force-dynamic";
export const GET = wrap(async (req) => {
  const { err } = await requireUser(STAFF); if (err) return err;
  const q = toLatin(str(new URL(req.url).searchParams.get("q") || "", 50)).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await connectDB();
  const f = { role: "patient" };
  if (q) f.$or = [{ name: new RegExp(q, "i") }, { phone: new RegExp(q) }];
  return NextResponse.json(await User.find(f).select("name phone createdAt").sort({ createdAt: -1 }).limit(50).lean());
});
