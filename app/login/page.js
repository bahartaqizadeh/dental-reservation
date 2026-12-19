"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toLatin } from "@/lib/fa";
import { CLINIC } from "@/lib/clinic";

const P = {
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  phone: "M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 018 0v3",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeOff: "M3 3l18 18M10.6 6.2A9.7 9.7 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.6 7.6C3.9 9.3 2 12 2 12s4 7 10 7c1.5 0 2.9-.4 4.1-1M9.9 9.9a3 3 0 004.2 4.2",
  check: "M5 12.5l4.5 4.5L19 7.5",
  bell: "M6 16v-5a6 6 0 0112 0v5l2 2H4zM10 21a2 2 0 004 0",
  cal: "M3 8h18M8 3v4M16 3v4M4 5h16v15H4z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  tooth: "M7 3C4.5 3 3 5 3 8c0 4 2 5 2.5 9 .3 2 1.5 4 2.5 4 1.5 0 1.5-4 4-4s2.5 4 4 4c1 0 2.2-2 2.5-4C19 13 21 12 21 8c0-3-1.5-5-4-5-2 0-3 1-5 1S9 3 7 3z",
  back: "M5 12h14M13 6l6 6-6 6",
};
const Ic = ({ d, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const strength = (p) => (p.length >= 6 ? 1 : 0) + (p.length >= 10 ? 1 : 0) + (/[A-Za-z]/.test(p) && /\d/.test(p) ? 1 : 0);
const SCOL = ["#e1ebff", "#e8553d", "#f5b301", "#1fa971"], SLBL = ["", "ضعیف", "متوسط", "قوی"];

export default function Login() {
  const r = useRouter();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", phone: "", password: "", code: "" });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [shake, setShake] = useState(false);
  const [stage, setStage] = useState("form"); // form | code
  const [code, setCode] = useState("");        // کد بازیابی نمایش‌داده‌شده
  const [dest, setDest] = useState("/dashboard");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const reg = mode === "register", rst = mode === "reset";
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errs[k]) setErrs({ ...errs, [k]: "" }); };
  const bad = () => { setShake(true); setTimeout(() => setShake(false), 500); };
  const switchTo = (m) => { setMode(m); setErrs({}); setErr(""); };

  async function submit(e) {
    e.preventDefault();
    const phone = toLatin(f.phone).trim(), v = {};
    if (reg && !f.name.trim()) v.name = "نام و نام خانوادگی را وارد کنید";
    if (!/^09\d{9}$/.test(phone)) v.phone = "موبایل باید ۱۱ رقم و با ۰۹ شروع شود";
    if (rst && toLatin(f.code).replace(/[^A-Za-z0-9]/g, "").length !== 8) v.code = "کد بازیابی ۸ کاراکتری را وارد کنید (مثلاً AB3K-9XQ2)";
    if (!f.password) v.password = rst ? "رمز جدید را وارد کنید" : "رمز عبور را وارد کنید";
    else if ((reg || rst) && f.password.length < 8) v.password = "رمز عبور حداقل ۸ کاراکتر باشد";
    setErrs(v); setErr("");
    if (Object.keys(v).length) return bad();
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, phone }) });
      const d = await res.json().catch(() => ({ error: "خطای سرور" }));
      if (!res.ok) { setErr(d.error || "خطا در ورود"); setBusy(false); return bad(); }
      const next = new URLSearchParams(window.location.search).get("next");
      const safe = next && /^\/[A-Za-z0-9_\-./?=&%]*$/.test(next) && !next.startsWith("//");
      const to = safe ? next : d.role === "patient" ? "/dashboard" : "/doctor";
      if (d.recoveryCode) { setCode(d.recoveryCode); setDest(to); setStage("code"); setBusy(false); return; } // اول کد بازیابی را نشان بده
      window.location.assign(to); // ناوبری کامل تا کوکی و نشست حتماً اعمال شود
    } catch {
      setErr("اتصال برقرار نشد؛ اینترنت خود را بررسی کنید"); setBusy(false); bad();
    }
  }
  async function copy() { try { await navigator.clipboard.writeText(code); setCopied(true); } catch { setCopied(false); } }

  const st = strength(f.password);
  return (
    <main className="lg">
      <section className="lg-form">
        <i className="lg-orb" style={{ width: 320, height: 320, background: "#1e6bff55", top: "-80px", insetInlineEnd: "-60px" }} />
        <i className="lg-orb" style={{ width: 260, height: 260, background: "#6fb4ff66", bottom: "-60px", insetInlineStart: "-40px", animationDelay: "-6s" }} />
        <div className="lg-card">
          <Link href="/" className="lg-back"><Ic d={P.back} s={16} /> بازگشت به صفحه اصلی</Link>
          {stage === "form" && !rst && <div className={"lg-seg" + (reg ? " reg" : "")} role="tablist">
            <i />
            <button type="button" role="tab" aria-selected={!reg} className={!reg ? "on" : ""} onClick={() => switchTo("login")}>ورود</button>
            <button type="button" role="tab" aria-selected={reg} className={reg ? "on" : ""} onClick={() => switchTo("register")}>ثبت‌نام</button>
          </div>}
          {stage === "code" ? (
            <div className="lg-st">
              <h1 className="lg-h">حساب شما ساخته شد ✓</h1>
              <p className="lg-sub">این «کد بازیابی» تنها راه ورود در صورت فراموشی رمز است (پیامکی ارسال نمی‌شود). آن را در جای امنی ذخیره کنید؛ دوباره نمایش داده نخواهد شد.</p>
              <div dir="ltr" style={{ textAlign: "center", fontSize: 30, fontWeight: 800, letterSpacing: 3, background: "#eef4ff", border: "1.5px dashed #1e6bff", borderRadius: 16, padding: "18px 10px", userSelect: "all" }}>{code}</div>
              <button type="button" className="lg-btn" style={{ marginTop: 14, background: "#fff", color: "#1e6bff", border: "1.5px solid #1e6bff", boxShadow: "none" }} onClick={copy}>{copied ? "کپی شد ✓" : "کپی کد"}</button>
              <label style={{ display: "flex", gap: 10, alignItems: "center", margin: "16px 0 4px", fontSize: 14 }}><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> کد را ذخیره کردم</label>
              <button type="button" className="lg-btn" disabled={!saved} style={{ marginTop: 12, opacity: saved ? 1 : 0.5 }} onClick={() => window.location.assign(dest)}>ادامه</button>
            </div>
          ) : (<>
          <h1 className="lg-h">{rst ? "بازیابی رمز عبور" : reg ? "ساخت حساب جدید" : "خوش آمدید"}</h1>
          <p className="lg-sub">{rst ? "شماره موبایل و کد بازیابی‌ای که هنگام ثبت‌نام دریافت کردید را وارد کنید. اگر کد را ندارید، به مطب مراجعه کنید تا رمز شما را بازنشانی کنند." : reg ? "فقط چند ثانیه طول می‌کشد؛ بعد از آن می‌توانید نوبت بگیرید." : "برای رزرو و مدیریت نوبت‌های خود وارد شوید."}</p>

          <form onSubmit={submit} noValidate className={"lg-st" + (shake ? " lg-shake" : "")}>
            <div className={"lg-ex" + (reg ? " open" : "")}>
              <div>
                <label className={"lg-in" + (errs.name ? " bad" : "")}>
                  <span className="lg-ic"><Ic d={P.user} /></span>
                  <input value={f.name} onChange={set("name")} placeholder="نام و نام خانوادگی" autoComplete="name" disabled={!reg} aria-invalid={!!errs.name} />
                </label>
                {errs.name && <div className="lg-msg">{errs.name}</div>}
                <div style={{ height: 14 }} />
              </div>
            </div>
            <div>
              <label className={"lg-in" + (errs.phone ? " bad" : "")}>
                <span className="lg-ic"><Ic d={P.phone} /></span>
                <input dir="ltr" style={{ textAlign: "right" }} value={f.phone} onChange={set("phone")} placeholder="شماره موبایل (۰۹...)" inputMode="numeric" autoComplete="tel" aria-invalid={!!errs.phone} />
              </label>
              {errs.phone && <div className="lg-msg">{errs.phone}</div>}
            </div>
            {rst && <div style={{ marginTop: 14 }}>
              <label className={"lg-in" + (errs.code ? " bad" : "")}>
                <span className="lg-ic"><Ic d={P.shield} /></span>
                <input dir="ltr" style={{ textAlign: "right" }} value={f.code} onChange={set("code")} placeholder="کد بازیابی (AB3K-9XQ2)" autoComplete="off" aria-invalid={!!errs.code} />
              </label>
              {errs.code && <div className="lg-msg">{errs.code}</div>}
            </div>}
            <div style={{ marginTop: 14 }}>
              <label className={"lg-in" + (errs.password ? " bad" : "")}>
                <span className="lg-ic"><Ic d={P.lock} /></span>
                <input dir="ltr" style={{ textAlign: "right" }} type={show ? "text" : "password"} value={f.password} onChange={set("password")} placeholder={rst ? "رمز جدید (حداقل ۸ کاراکتر)" : reg ? "رمز عبور (حداقل ۸ کاراکتر)" : "رمز عبور"} autoComplete={reg || rst ? "new-password" : "current-password"} aria-invalid={!!errs.password} />
                <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}><Ic d={show ? P.eyeOff : P.eye} /></button>
              </label>
              {errs.password && <div className="lg-msg">{errs.password}</div>}
              {(reg || rst) && f.password && (
                <div className="lg-strw"><div className="lg-str"><i style={{ width: `${(st / 3) * 100}%`, background: SCOL[st] }} /></div><span style={{ color: SCOL[st] }}>{SLBL[st]}</span></div>
              )}
            </div>
            {err && <div className="lg-err" role="alert">{err}</div>}
            <button className="lg-btn" disabled={busy} style={{ marginTop: 20 }}>
              {busy ? <span className="lg-sp" aria-label="در حال ارسال" /> : rst ? "تغییر رمز و ورود" : reg ? "ساخت حساب و ورود" : "ورود به حساب"}
            </button>
          </form>
          <p className="lg-alt">
            {rst ? <button type="button" onClick={() => switchTo("login")}>بازگشت به ورود</button> : <>
              {reg ? "قبلاً ثبت‌نام کرده‌اید؟" : "هنوز حساب ندارید؟"}{" "}
              <button type="button" onClick={() => switchTo(reg ? "login" : "register")}>{reg ? "وارد شوید" : "ثبت‌نام کنید"}</button>
              {!reg && <><br /><button type="button" onClick={() => switchTo("reset")} style={{ fontWeight: 500, fontSize: 13 }}>رمز عبور را فراموش کرده‌اید؟</button></>}
            </>}
          </p>
          </>)}
        </div>
      </section>

      <section className="lg-vis">
        <img className="lg-img" src="/img/ref-hero.jpg" alt="" />
        <div className="lg-scrim" />
        <div className="lg-chip" style={{ top: "16%", left: "9%" }}><span className="lg-ci"><Ic d={P.cal} s={18} /></span><div><b>رزرو آنلاین نوبت</b><small>در هر ساعت از شبانه‌روز</small></div></div>
        <div className="lg-chip" style={{ top: "40%", right: "8%", animationDelay: "-2.5s" }}><span className="lg-ci"><Ic d={P.bell} s={18} /></span><div><b>یادآوری نوبت</b><small>پیش از موعد نوبت</small></div></div>
        <div className="lg-top"><span className="lg-logo"><Ic d={P.tooth} s={22} /></span><div><b>{CLINIC.name}</b><small>Dental Clinic</small></div></div>
        <div className="lg-bot">
          <h2>سلامت لبخند شما،<br /><span>اولویت ماست</span></h2>
          <p>نوبت‌تان را آنلاین رزرو کنید، سوابق درمانی‌تان را ببینید و کنار شما هستیم تا لبخندی سالم داشته باشید.</p>
          <ul className="lg-bul">
            <li><Ic d={P.check} s={18} /> مشاهده زمان‌های خالی و رزرو در چند ثانیه</li>
            <li><Ic d={P.check} s={18} /> مدیریت و لغو نوبت‌ها با رعایت قوانین مطب</li>
            <li><Ic d={P.shield} s={18} /> حفظ حریم خصوصی اطلاعات و پرونده شما</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
