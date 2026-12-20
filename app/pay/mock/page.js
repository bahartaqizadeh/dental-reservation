import { notFound } from "next/navigation";
import { isMock } from "@/lib/payment";
import { money } from "@/lib/fa";
export const dynamic = "force-dynamic";
export const metadata = { title: "درگاه آزمایشی" };
// فقط برای تست: وقتی ZARINPAL_MERCHANT_ID تنظیم نباشد و محیط توسعه باشد (یا PAYMENT_MOCK=1)
export default function Mock({ searchParams }) {
  if (!isMock()) notFound();
  const a = String(searchParams.authority || "").replace(/[^A-Za-z0-9]/g, "");
  const btn = { textDecoration: "none", color: "#fff" };
  return (
    <main className="lg" style={{ gridTemplateColumns: "1fr" }}>
      <section className="lg-form"><div className="lg-card" style={{ textAlign: "center" }}>
        <h1 className="lg-h">درگاه پرداخت آزمایشی</h1>
        <p className="lg-sub">مبلغ: {money(Number(searchParams.amount) || 0)}<br />این صفحه فقط برای تست است و پولی کم نمی‌شود.</p>
        <a className="lg-btn" style={btn} href={`/api/payments/callback?Authority=${a}&Status=OK`}>پرداخت موفق</a>
        <a className="lg-btn" style={{ ...btn, background: "#e8553d", marginTop: 10, boxShadow: "none" }} href={`/api/payments/callback?Authority=${a}&Status=NOK`}>انصراف</a>
      </div></section>
    </main>
  );
}
