"use client";
import { useState } from "react";
<<<<<<< HEAD
import { CLINIC } from "@/lib/clinic";
const P = {
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7z", phone: "M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c-1 4-18 0-16-16z",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4", card: "M3 5h18v14H3zM7 10h3M7 14h3M14 10h4M14 14h4",
  tooth: "M7 3c3-1 3 1 5 1s2-2 5-1c4 2 2 8 1 10s-1 8-3 8-1-7-3-7-1 7-3 7-2-6-3-8S3 5 7 3z",
  shield: "M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5zM8 12l3 3 5-6", cal: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5", help: "M4 14v-2a8 8 0 0116 0v2M4 14h3v5H4zM17 14h3v5h-3z",
};
const I = ({ n }) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
export default function StaffLogin() {
  const [signup, setSignup] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", password: "", code: "", role: "admin" });
  const inp = (k, ph, icon, type = "text") => <label className="al-in"><I n={icon} /><input type={type} placeholder={ph} aria-label={ph} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
=======
export default function StaffLogin() {
  const [signup, setSignup] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", password: "", code: "", role: "admin" });
  const inp = (k, ph, type = "text") => <input type={type} placeholder={ph} aria-label={ph} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />;
>>>>>>> 340bfca2c272b8c3909724e092e5f74b929c3f10
  async function send(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await fetch("/api/auth/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, mode: signup ? "signup" : "login" }) });
      const d = await r.json();
      if (r.ok) return window.location.assign(d.role === "secretary" ? "/doctor" : "/admin");
      setErr(d.error);
    } catch { setErr("ارتباط برقرار نشد؛ دوباره تلاش کنید."); }
    setBusy(false);
  }
  return (
<<<<<<< HEAD
    <main className="al">
      <section className="al-art">
        <div className="al-brand"><I n="tooth" /><div><b>{CLINIC.name}</b><div>{CLINIC.doctor}</div></div></div>
        <img src="/img/tooth-hero.jpg" alt="" />
        <p className="al-motto">با ما، لبخندی سالم‌تر داشته باشید…</p>
        <ul>{[["shield", "امنیت بالا"], ["help", "پشتیبانی سریع"], ["cal", "رزرو آسان نوبت"]].map(([i, t]) => <li key={i}><span><I n={i} /></span>{t}</li>)}</ul>
      </section>
      <div className="al-card">
        <h1><span><I n="user" /></span>{signup ? "ثبت‌نام مدیر و پزشک" : "ورود کارکنان کلینیک"}</h1>
        <p>{signup ? "برای دسترسی کامل به پنل مدیریت، اطلاعات خود را وارد کنید" : "شماره موبایل و رمز عبور خود را وارد کنید"}</p>
        <form onSubmit={send}>
          {signup && inp("name", "نام و نام خانوادگی", "user")}
          {inp("phone", "شماره موبایل", "phone", "tel")}
          {inp("password", "رمز عبور", "lock", "password")}
          {signup && <>{inp("code", "کد ثبت‌نام کلینیک", "card", "password")}
            <label className="al-role">نقش: <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="admin">مدیر</option><option value="doctor">پزشک</option></select></label></>}
          {err && <div role="alert" className="al-err">{err}</div>}
          <button className="bt" disabled={busy}>{busy ? "کمی صبر کنید…" : signup ? "ساخت حساب" : "ورود"}</button>
          <button type="button" className="al-alt" onClick={() => { setSignup(!signup); setErr(""); }}>{signup ? "حساب دارم، ورود" : "ثبت‌نام مدیر یا پزشک"}</button>
        </form>
      </div>
=======
    <main className="wrap">
      <h1>{signup ? "ثبت‌نام مدیر و پزشک" : "ورود کارکنان کلینیک"}</h1>
      <form onSubmit={send}>
        {signup && inp("name", "نام و نام خانوادگی")}
        {inp("phone", "شماره موبایل", "tel")}
        {inp("password", "رمز عبور", "password")}
        {signup && <>{inp("code", "کد ثبت‌نام کلینیک", "password")}
          <label>نقش: <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="admin">مدیر</option><option value="doctor">پزشک</option></select></label></>}
        {err && <p role="alert" style={{ color: "#8a1c12" }}>{err}</p>}
        <button disabled={busy}>{signup ? "ساخت حساب" : "ورود"}</button>
      </form>
      <p><button type="button" onClick={() => { setSignup(!signup); setErr(""); }}>{signup ? "حساب دارم، ورود" : "ثبت‌نام مدیر یا پزشک"}</button></p>
>>>>>>> 340bfca2c272b8c3909724e092e5f74b929c3f10
    </main>
  );
}
