"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MONTHS, monthGrid, toJ, toFa, money, todayStr, fmtDate, fmtTime } from "@/lib/fa";
import { CLINIC } from "@/lib/clinic";

const WD = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const row = { display: "flex", justifyContent: "space-between" };
const num = { width: 28, height: 28, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center" };
const nav = { cursor: "pointer", background: "none", border: 0, fontSize: 20, color: "#081a45", minWidth: 40, minHeight: 40 };
const KEY = "booking-draft";

export default function BookingClient() {
  const r = useRouter();
  const [specs, setSpecs] = useState(null);
  const [sp, setSp] = useState(null);
  const [mon, setMon] = useState(() => { const j = toJ(new Date()); return { y: j.y, m: j.m }; });
  const [date, setDate] = useState(null);
  const [slots, setSlots] = useState(null);
  const [slot, setSlot] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [err, setErr] = useState("");
  const [loadErr, setLoadErr] = useState("");
  const [clinic, setClinic] = useState({ cancelPolicyHours: 24, user: null });
  const [want, setWant] = useState(null); // ساعتی که باید بعد از بازگشت از ورود دوباره انتخاب شود
  const today = todayStr();
  const grid = monthGrid(mon.y, mon.m);
  const step = slot ? 3 : date ? 2 : 1;
  const isStaff = !!clinic.user && clinic.user.role !== "patient";

  // خدمت‌ها + اطلاعات مطب + بازیابی انتخاب‌های قبل از ورود
  useEffect(() => {
    fetch("/api/clinic").then((x) => x.json()).then((d) => d && !d.error && setClinic(d)).catch(() => {});
    fetch("/api/specialties").then((x) => x.json()).then((d) => {
      if (!Array.isArray(d)) throw new Error(d?.error || "bad");
      setSpecs(d);
      let draft = null;
      try { draft = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch {}
      const q = new URLSearchParams(window.location.search).get("service");
      const pick = d.find((x) => x._id === (draft?.sp || q)) || d[0] || null;
      setSp(pick);
      if (draft?.date && pick) {
        setDate(draft.date); setNote(draft.note || ""); setWant(draft.slot || null);
        const j = toJ(new Date(draft.date + "T09:00:00Z")); setMon({ y: j.y, m: j.m });
      }
    }).catch((e) => { setSpecs([]); setLoadErr(e?.message && e.message !== "bad" ? e.message : "دریافت خدمات ناموفق بود؛ صفحه را دوباره باز کنید."); });
  }, []);
  useEffect(() => {
    setSlot(null); setSlots(null);
    if (!date || !sp) return;
    fetch(`/api/slots?date=${date}&specialty=${sp._id}`).then((x) => x.json()).then((d) => {
      const list = Array.isArray(d) ? d : [];
      setSlots(list);
      if (want) { const m = list.find((s) => s.start === want && s.available); if (m) setSlot(m); setWant(null); }
    }).catch(() => setSlots([]));
  }, [date, sp, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (d) => { let { y, m } = mon; m += d; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } setMon({ y, m }); };
  const toLogin = () => { // انتخاب‌ها را نگه می‌داریم و بعد از ورود برمی‌گردیم
    try { sessionStorage.setItem(KEY, JSON.stringify({ sp: sp._id, date, slot: slot.start, note })); } catch {}
    r.push("/login?next=/booking");
  };
  async function submit() {
    setErr("");
    if (!clinic.user) return toLogin();
    setBusy(true);
    try {
      const res = await fetch("/api/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ specialty: sp._id, start: slot.start, note }) });
      const d = await res.json().catch(() => ({}));
      setBusy(false);
      if (res.status === 401) return toLogin();
      if (!res.ok) { setErr(d.error || "خطا در ثبت نوبت"); if (res.status === 409) setTick((t) => t + 1); return; }
      r.push("/dashboard?booked=1");
    } catch { setBusy(false); setErr("اتصال برقرار نشد؛ اینترنت خود را بررسی کنید"); }
  }
  const btn = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0 };

  return (
    <div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", background: "#eef4ff", color: "#081a45", boxSizing: "border-box", overflow: "hidden" }}>
      <div className="px" style={{ background: "#050d24", color: "#fff", padding: "20px 48px 96px", borderRadius: "0 0 50% 50% / 0 0 60px 60px" }}>
        <div className="gk" style={{ padding: "14px 28px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div><b style={{ fontSize: 20 }}>{CLINIC.name}</b><div className="ml" style={{ fontSize: 12 }}>Dental Clinic</div></div>
          <div style={{ display: "flex", gap: 18 }}>
            {clinic.user && <Link href={isStaff ? "/doctor" : "/dashboard"} className="ml" style={{ textDecoration: "none" }}>{isStaff ? "پنل مطب" : "نوبت‌های من"}</Link>}
            <Link href="/" className="ml" style={{ textDecoration: "none" }}>صفحه اصلی ←</Link>
          </div>
        </div>
        <div style={{ ...row, alignItems: "center", marginTop: 36, flexWrap: "wrap", gap: 16 }}>
          <h1 style={{ margin: 0, fontSize: 34, fontWeight: 800 }}>رزرو نوبت آنلاین</h1>
          <div style={{ display: "flex", gap: 24 }}>
            {["خدمت", "زمان", "ثبت"].map((t, i) => (
              <span className="st" key={t} style={step >= i + 1 ? { color: "#fff" } : null}>
                <b style={{ ...num, background: step >= i + 1 ? "#1e6bff" : "transparent", border: step >= i + 1 ? 0 : "1px solid #ffffff55" }}>{toFa(i + 1)}</b>{t}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="gm px" style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 24, padding: "0 48px 56px", marginTop: -56 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="gl" style={{ padding: 24 }}>
            <b>انتخاب خدمت</b>
            {loadErr && <div className="err" style={{ marginTop: 10 }}>{loadErr}</div>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
              {specs === null && <span className="m">در حال بارگذاری…</span>}
              {specs?.length === 0 && !loadErr && <span className="m">هنوز خدمتی تعریف نشده است.</span>}
              {specs?.map((s) => (
                <button type="button" key={s._id} aria-pressed={sp?._id === s._id} onClick={() => { setSp(s); setSlot(null); }}
                  style={{ cursor: "pointer", padding: "12px 18px", borderRadius: 14, border: "1px solid #bcd4ff", fontSize: 14, font: "inherit", background: "#fff", color: "#081a45", ...(sp?._id === s._id ? { background: "#1e6bff", color: "#fff", borderColor: "#1e6bff" } : null) }}>{s.title}</button>
              ))}
            </div>
          </div>

          <div className="gl" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ ...row, fontWeight: 600, alignItems: "center" }}>
              <button type="button" aria-label="ماه قبل" onClick={() => go(-1)} style={nav}>→</button>
              <span>{MONTHS[mon.m - 1]} {toFa(mon.y)}</span>
              <button type="button" aria-label="ماه بعد" onClick={() => go(1)} style={nav}>←</button>
            </div>
            <div className="m" style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, textAlign: "center" }}>{WD.map((w) => <span key={w}>{w}</span>)}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
              {Array.from({ length: grid.first }, (_, i) => <div key={"e" + i} />)}
              {grid.days.map((d) => {
                const past = d.g < today, on = d.g === date, isToday = d.g === today;
                return (
                  <button type="button" key={d.g} className="dy" disabled={past} aria-pressed={on} onClick={() => setDate(d.g)}
                    style={{ ...btn, cursor: past ? "default" : "pointer", color: on ? "#fff" : past ? "#9aa8c2" : "#081a45", background: on ? "#1e6bff" : "transparent", outline: isToday && !on ? "1.5px solid #1e6bff" : "none" }}>{toFa(d.jd)}</button>
                );
              })}
            </div>
          </div>

          <div className="gl" style={{ padding: 24 }}>
            <b>{date ? `ساعت‌های خالی ${fmtDate(date + "T09:00:00Z")}` : "ابتدا یک روز را انتخاب کنید"}</b>
            {date && !sp && <div className="m" style={{ marginTop: 12 }}>ابتدا خدمت را انتخاب کنید.</div>}
            {date && sp && slots === null && <div className="m" style={{ marginTop: 12 }}>در حال بارگذاری…</div>}
            {slots?.length === 0 && <div className="m" style={{ marginTop: 12 }}>در این روز نوبتی وجود ندارد (تعطیل است).</div>}
            {slots && slots.length > 0 && !slots.some((s) => s.available) && <div className="m" style={{ marginTop: 12 }}>همه‌ی ساعت‌های این روز پر شده است؛ روز دیگری را انتخاب کنید.</div>}
            <div className="g6" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 8, marginTop: 14 }}>
              {slots?.map((s) => (
                <button type="button" key={s.start} disabled={!s.available} aria-pressed={slot?.start === s.start}
                  className={"ch" + (!s.available ? " off" : slot?.start === s.start ? " on" : "")} style={{ cursor: s.available ? "pointer" : "default", font: "inherit", fontSize: 13 }}
                  onClick={() => setSlot(s)}>{fmtTime(s.start)}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="gl" style={{ padding: 26, alignSelf: "start", display: "flex", flexDirection: "column", gap: 16 }}>
          <b style={{ fontSize: 20 }}>خلاصه رزرو</b>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <img src="/img/ref-doctor.jpg" alt="" style={{ width: 60, height: 60, borderRadius: 16, objectFit: "cover", objectPosition: "center top" }} />
            <div><b>{CLINIC.doctor}</b><div className="m" style={{ fontSize: 13 }}>دندانپزشک</div></div>
          </div>
          <div style={row}><span className="m">خدمت</span><b>{sp?.title || "—"}</b></div>
          <div style={row}><span className="m">زمان</span><b>{slot ? `${fmtDate(slot.start)}، ${fmtTime(slot.start)}` : "—"}</b></div>
          <div style={row}><span className="m">مدت ویزیت</span><b>{sp ? `${toFa(sp.durationMin)} دقیقه` : "—"}</b></div>
          <div style={{ ...row, borderTop: "1px solid #d6e5ff", paddingTop: 14 }}><b>هزینه ویزیت</b><b style={{ color: "#1e6bff" }}>{sp ? (sp.visitFee ? money(sp.visitFee) : "طبق تعرفه مطب") : "—"}</b></div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="توضیحات (اختیاری)" maxLength={500} aria-label="توضیحات"
            style={{ border: "1px solid #bcd4ff", borderRadius: 12, padding: 10, font: "inherit", minHeight: 60 }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13, textAlign: "center" }}>
            <div className="ch" style={{ padding: 12, opacity: 0.5 }}>پرداخت آنلاین (به‌زودی)</div>
            <div className="ch on" style={{ padding: 12 }}>پرداخت در مطب</div>
          </div>
          {isStaff && <div className="m" style={{ fontSize: 13, lineHeight: 1.9 }}>با حساب کارکنان وارد شده‌اید. برای ثبت نوبت بیمار از <Link href="/doctor" style={{ color: "#1e6bff" }}>پنل مطب ← افزودن نوبت دستی</Link> استفاده کنید.</div>}
          {err && <div className="err" role="alert">{err}</div>}
          <button className="bt" style={{ width: "100%", opacity: slot && !busy && !isStaff ? 1 : 0.5 }} disabled={!slot || busy || isStaff} onClick={submit}>
            {busy ? "در حال ثبت…" : clinic.user ? "ثبت نوبت" : "ورود / ثبت‌نام و ثبت نوبت"}
          </button>
          {!clinic.user && <div className="m" style={{ fontSize: 12, lineHeight: 1.9 }}>برای نهایی کردن نوبت باید وارد حساب خود شوید؛ انتخاب‌های شما حفظ می‌شود.</div>}
          <div className="m" style={{ fontSize: 12, lineHeight: 1.9 }}>پس از ثبت، نوبت شما پس از تأیید پزشک قطعی می‌شود. لغو نوبت تا {toFa(clinic.cancelPolicyHours)} ساعت قبل از موعد ممکن است.</div>
        </div>
      </div>
    </div>
  );
}
