"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Login() {
  const r = useRouter();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", phone: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit() {
    setErr(""); setBusy(true);
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await res.json().catch(() => ({ error: "خطای سرور" }));
    setBusy(false);
    if (!res.ok) return setErr(d.error);
    const next = new URLSearchParams(window.location.search).get("next");
    const safe = next && next.startsWith("/") && !next.startsWith("//");
    r.push(safe ? next : d.role === "patient" ? "/dashboard" : "/doctor"); r.refresh();
  }
  return (
    <div className="wrap">
      <h2>{mode === "login" ? "ورود" : "ثبت‌نام"}</h2>
      {mode === "register" && <input placeholder="نام و نام خانوادگی" value={f.name} onChange={set("name")} />}
      <input placeholder="شماره موبایل (09...)" value={f.phone} onChange={set("phone")} inputMode="numeric" />
      <input type="password" placeholder="رمز عبور" value={f.password} onChange={set("password")} />
      {err && <p className="err">{err}</p>}
      <button onClick={submit} disabled={busy}>{mode === "login" ? "ورود" : "ثبت‌نام"}</button>
      <p onClick={() => setMode(mode === "login" ? "register" : "login")} style={{ cursor: "pointer", color: "#0e7c86" }}>
        {mode === "login" ? "حساب ندارید؟ ثبت‌نام" : "حساب دارید؟ ورود"}
      </p>
    </div>
  );
}
