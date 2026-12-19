import { NextResponse } from "next/server";
// هر هندلر API را در try/catch می‌پیچد تا خطاها به‌جای ۵۰۰ مبهم، پیام قابل فهم بدهند.
export const wrap = (fn) => async (...args) => {
  try { return await fn(...args); }
  catch (e) {
    console.error("[api]", e);
    const m = String(e?.message || "");
    let msg = "خطای سرور؛ لطفاً دوباره تلاش کنید";
    if (m.includes("MONGODB_URI") || e?.name === "MongooseServerSelectionError" || e?.name === "MongoServerSelectionError")
      msg = "اتصال به پایگاه داده برقرار نشد (MONGODB_URI و دسترسی IP در Atlas را بررسی کنید)";
    else if (m.includes("JWT_SECRET")) msg = "JWT_SECRET در تنظیمات سرور تعریف نشده است (حداقل ۱۶ کاراکتر)";
    else if (e instanceof SyntaxError) return NextResponse.json({ error: "درخواست نامعتبر" }, { status: 400 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
};
export const bad = (error, status = 400) => NextResponse.json({ error }, { status });
// بدنه‌ی JSON را امن می‌خواند؛ همیشه یک آبجکت برمی‌گرداند
export const body = async (req) => { const b = await req.json().catch(() => null); return b && typeof b === "object" && !Array.isArray(b) ? b : {}; };
export const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + "T00:00:00Z"));
