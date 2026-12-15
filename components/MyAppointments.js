"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { fmtDT, STATUS } from "@/lib/fa";

export default function MyAppointments({ name }) {
  const r = useRouter();
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const load = () => fetch("/api/appointments").then((x) => x.json()).then((d) => setList(Array.isArray(d) ? d : [])).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  async function cancel(id) {
    if (!confirm("نوبت لغو شود؟")) return;
    const res = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel" }) });
    const d = await res.json(); setErr(res.ok ? "" : d.error); load();
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); r.push("/login"); r.refresh(); }
  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <h2>پنل بیمار</h2>
      <p>سلام {name} 👋</p>
      <p><Link href="/booking" style={{ color: "#0e7c86" }}>+ رزرو نوبت جدید</Link></p>
      {err && <p className="err">{err}</p>}
      {list === null && <p>در حال بارگذاری…</p>}
      {list?.length === 0 && <p className="m">هنوز نوبتی ندارید.</p>}
      {list?.map((a) => {
        const [t, bg, c] = STATUS[a.status];
        return (
          <div key={a._id} style={{ borderTop: "1px solid #e1ebff", padding: "12px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div><b>{a.specialty?.title}</b><div className="m" style={{ fontSize: 13 }}>{fmtDT(a.start)}</div></div>
            <span className="chip" style={{ background: bg, color: c }}>{t}</span>
            {["pending", "confirmed"].includes(a.status) && new Date(a.start) > new Date() && <button onClick={() => cancel(a._id)} style={{ background: "#fff", color: "#8a1c12", border: "1px solid #f3c1bb" }}>لغو</button>}
          </div>
        );
      })}
      <p><button onClick={logout}>خروج</button></p>
    </div>
  );
}
