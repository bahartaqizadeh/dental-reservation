import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser, STAFF, DOCTOR } from "@/lib/auth";
import { at } from "@/lib/slots";
import Schedule from "@/models/Schedule";
const hm = /^\d{2}:\d{2}$/;
export async function GET() {
  const { err } = await requireUser(STAFF); if (err) return err;
  await connectDB();
  return NextResponse.json((await Schedule.findOne().lean()) || {});
}
export async function PUT(req) {
  const { err } = await requireUser(DOCTOR); if (err) return err;
  const b = await req.json();
  const okR = (r) => hm.test(r?.start) && hm.test(r?.end) && r.start < r.end;
  if (!Array.isArray(b.weekly) || b.weekly.length !== 7 || !b.weekly.every((w) => w.ranges.every(okR)) || !(b.breaks || []).every(okR))
    return NextResponse.json({ error: "ساعت‌ها نامعتبر است" }, { status: 400 });
  const doc = {
    weekly: b.weekly.map((w) => ({ day: w.day, isOpen: !!w.isOpen, ranges: w.ranges })),
    breaks: b.breaks || [],
    slotMinutes: Math.min(120, Math.max(10, +b.slotMinutes || 30)),
    cancelPolicyHours: Math.max(0, +b.cancelPolicyHours || 0),
    holidays: (b.holidays || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).map((d) => at(d, "00:00")),
  };
  await connectDB();
  const cur = await Schedule.findOne();
  if (cur) await Schedule.updateOne({ _id: cur._id }, doc); else await Schedule.create(doc);
  return NextResponse.json({ ok: true });
}
