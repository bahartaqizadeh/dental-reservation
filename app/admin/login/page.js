"use client";
import { useState } from "react";
export default function StaffLogin() {
  const [signup, setSignup] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", password: "", code: "", role: "admin" });
  const inp = (k, ph, type = "text") => <input type={type} placeholder={ph} aria-label={ph} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />;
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
    </main>
  );
}
