"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fmtDT, money, STATUS } from "@/lib/fa";

const inp = { border: "1px solid #bcd4ff", borderRadius: 12, padding: 10, font: "inherit", boxSizing: "border-box", width: "100%" };
const ghost = { background: "#fff", border: "1px solid #bcd4ff", color: "#1e4fa8", borderRadius: 14, padding: "6px 16px", minHeight: 36, font: "inherit", cursor: "pointer" };
const card = { background: "#ffffffd9", border: "1px solid #d6e5ff", borderRadius: 22, boxShadow: "0 10px 28px #1e6bff1c", padding: 24 };

export default function MyAppointments({ name }) {
  const r = useRouter();
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [booked, setBooked] = useState(false);
  const [pay, setPay] = useState("");
  const [payOk, setPayOk] = useState(false);
  const [recs, setRecs] = useState([]);
  const [pw, setPw] = useState({ current: "", next: "" });
  const [acc, setAcc] = useState(null); // { ok, t, code }
  const load = () => fetch("/api/appointments").then((x) => x.json()).then((d) => setList(Array.isArray(d) ? d : [])).catch(() => setList([]));
  useEffect(() => {
    load();
    fetch("/api/clinic").then((x) => x.json()).then((d) => setPayOk(!!d.pay)).catch(() => {});
    const q = new URLSearchParams(window.location.search);
    setBooked(q.get("booked") === "1"); setPay(q.get("pay") || "");
    fetch("/api/records").then((x) => x.json()).then((d) => setRecs(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);
  async function payNow(id) {
    const res = await fetch("/api/payments/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appointment: id }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(d.error || "خطا در شروع پرداخت");
    window.location.assign(d.url);
  }
  async function cancel(id) {
    if (!confirm("نوبت لغو شود؟")) return;
    const res = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel" }) });
    const d = await res.json().catch(() => ({})); setErr(res.ok ? "" : d.error || "خطا"); load();
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); window.location.assign("/login"); }
  async function account(method) {
    setAcc(null);
    const res = await fetch("/api/account", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(pw) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setAcc({ bad: true, t: d.error || "خطا" });
    setPw({ current: "", next: "" });
    setAcc(method === "PATCH" ? { t: "رمز عبور تغییر کرد." } : { t: "کد بازیابی جدید (کد قبلی باطل شد؛ آن را ذخیره کنید):", code: d.recoveryCode });
  }
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "32px 16px", color: "#081a45", display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div><h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>سلام {name}</h1><div className="m">پنل بیمار</div></div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/booking" className="bt" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>+ رزرو نوبت جدید</Link>
          <button style={ghost} onClick={logout}>خروج</button>
        </div>
      </div>
      {booked && <div style={{ background: "#d9f5e5", color: "#14562f", borderRadius: 14, padding: 14 }}>نوبت شما ثبت شد و پس از تأیید پزشک قطعی می‌شود.</div>}
      {pay === "ok" && <div role="status" style={{ background: "#d9f5e5", color: "#14562f", borderRadius: 14, padding: 14 }}>پرداخت با موفقیت انجام شد. سپاسگزاریم.</div>}
      {pay === "failed" && <div role="alert" style={{ background: "#fde8e6", color: "#8a1c12", borderRadius: 14, padding: 14 }}>پرداخت ناموفق بود. اگر مبلغی از حساب شما کسر شده، طبق قوانین بانکی حداکثر تا ۷۲ ساعت برگردانده می‌شود.</div>}
      {pay === "cancel" && <div role="status" style={{ background: "#fff1d6", color: "#7a4b00", borderRadius: 14, padding: 14 }}>پرداخت لغو شد. هر زمان خواستید می‌توانید دوباره پرداخت کنید.</div>}
      <div style={card}>
        <b style={{ fontSize: 18 }}>نوبت‌های من</b>
        {err && <p className="err">{err}</p>}
        {list === null && <p className="m">در حال بارگذاری…</p>}
        {list?.length === 0 && <p className="m">هنوز نوبتی ندارید.</p>}
        {list?.map((a) => {
          const [t, bg, c] = STATUS[a.status] || [a.status, "#eef2f7", "#5a6b86"];
          return (
            <div key={a._id} style={{ borderTop: "1px solid #e1ebff", padding: "12px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              <div><b>{a.specialty?.title}</b><div className="m" style={{ fontSize: 13 }}>{fmtDT(a.start)}</div></div>
              <span className="chip" style={{ background: bg, color: c }}>{t}</span>
              {a.payment?.status === "paid" ? <span className="chip" style={{ background: "#d9f5e5", color: "#14562f" }}>پرداخت‌شده</span>
                : a.payment?.status === "refund_due" ? <span className="chip" style={{ background: "#fff1d6", color: "#7a4b00" }}>در انتظار بازپرداخت</span>
                : ["pending", "confirmed"].includes(a.status) && new Date(a.start) > new Date() && payOk && a.specialty?.visitFee >= 1000 &&
                  <button className="bt" style={{ padding: "6px 16px", minHeight: 36 }} onClick={() => payNow(a._id)}>پرداخت آنلاین ({money(a.specialty.visitFee)})</button>}
              {["pending", "confirmed"].includes(a.status) && new Date(a.start) > new Date() && <button onClick={() => cancel(a._id)} style={{ ...ghost, color: "#8a1c12", borderColor: "#f3c1bb" }}>لغو</button>}
            </div>
          );
        })}
      </div>
      {recs.length > 0 && (
        <div style={card}>
          <b style={{ fontSize: 18 }}>پرونده و تصاویر من</b>
          {recs.map((x) => (
            <div key={x._id} style={{ borderTop: "1px solid #e1ebff", marginTop: 10, paddingTop: 10, fontSize: 14 }}>
              <div className="m" style={{ fontSize: 12 }}>{fmtDT(x.createdAt)}</div>
              {x.diagnosis && <div><b>تشخیص:</b> {x.diagnosis}</div>}
              {x.treatment && <div><b>درمان:</b> {x.treatment}</div>}
              {x.prescription && <div><b>نسخه:</b> {x.prescription}</div>}
              {x.images?.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>{x.images.map((im) => <a key={im.url} href={im.url} target="_blank" rel="noopener"><img src={im.url} alt="رادیوگرافی" loading="lazy" style={{ width: 96, height: 96, objectFit: "cover", borderRadius: 12, border: "1px solid #d6e5ff" }} /></a>)}</div>}
            </div>
          ))}
        </div>
      )}
      <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }}>
        <b style={{ fontSize: 18 }}>امنیت حساب</b>
        <div className="m" style={{ fontSize: 13 }}>برای تغییر رمز یا دریافت کد بازیابی جدید، رمز فعلی را وارد کنید.</div>
        <input style={inp} type="password" placeholder="رمز فعلی" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        <input style={inp} type="password" placeholder="رمز جدید (حداقل ۸ کاراکتر) — فقط برای تغییر رمز" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="bt" style={{ padding: "6px 16px", minHeight: 40 }} onClick={() => account("PATCH")}>تغییر رمز</button>
          <button style={ghost} onClick={() => account("POST")}>دریافت کد بازیابی جدید</button>
        </div>
        {acc && <div className={acc.bad ? "err" : ""} role="status">{acc.t}{acc.code && <div dir="ltr" style={{ fontSize: 24, fontWeight: 800, letterSpacing: 2, marginTop: 8, userSelect: "all" }}>{acc.code}</div>}</div>}
      </div>
    </div>
  );
}
