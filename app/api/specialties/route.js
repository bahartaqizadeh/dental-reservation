import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF, DOCTOR } from "@/lib/auth";
import { cleanSpec } from "@/lib/specialty";
import Specialty from "@/models/Specialty";
export const dynamic = "force-dynamic";

// عمومی: فقط خدمت‌های فعال. کارکنان با ?all=1 همه را می‌بینند.
export async function GET(req) {
  let f = { isActive: true };
  if (new URL(req.url).searchParams.get("all") === "1") {
    const { err } = await requireUser(STAFF); if (err) return err;
    f = {};
  }
  await connectDB();
  return NextResponse.json(await Specialty.find(f).sort({ sortOrder: 1, createdAt: 1 }).lean());
}

export async function POST(req) {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const { d, error } = cleanSpec(await req.json().catch(() => ({})));
  if (error) return NextResponse.json({ error }, { status: 400 });
  await connectDB();
  if (await Specialty.findOne({ title: d.title })) return NextResponse.json({ error: "این خدمت قبلاً ثبت شده" }, { status: 409 });
  const last = await Specialty.findOne().sort({ sortOrder: -1 }).select("sortOrder").lean();
  const s = await Specialty.create({ ...d, sortOrder: (last?.sortOrder ?? 0) + 1 });
  return NextResponse.json({ ok: true, id: s._id });
}
