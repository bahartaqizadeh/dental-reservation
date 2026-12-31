"use client";
import { useEffect, useState } from "react";
import { toFa, money, fmtDT, toJ, monthGrid, todayStr, MONTHS } from "@/lib/fa";
const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject()));
const MENU = [["today", "برنامه امروز"], ["req", "درخواست‌ها"], ["manual", "ثبت نوبت دستی"], ["patients", "بیماران"], ["records", "پرونده و رادیوگرافی"], ["specs", "خدمات و تعرفه"], ["sched", "ساعات کاری"], ["report", "گزارش‌ها"], ["users", "کاربران و دسترسی‌ها"]];
export default function AdminDashboard({ name }) {
  const [d, setD] = useState(null), [err, setErr] = useState("");
  const load = () => Promise.all([get("/api/doctor/stats"), get("/api/doctor/report?days=365"), get("/api/appointments?status=pending")])
    .then(([s, r, list]) => setD({ s, r, list: list.filter((a) => new Date(a.start) > new Date()) }))
    .catch(() => setErr("اطلاعات دریافت نشد؛ صفحه را دوباره باز کنید."));
  useEffect(() => { load(); }, []);
  async function act(id, action) {
    const x = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    setErr(x.ok ? "" : "تغییر وضعیت انجام نشد."); load();
  }
  const t = toJ(new Date()), g = monthGrid(t.y, t.m);
  const max = Math.max(1, ...(d?.s.week || [1]));
  return (
    <div className="ad">
      <nav className="sb"><b style={{ color: "#fff", padding: 10 }}>مدیریت کلینیک</b><a className="nb on" href="/admin">داشبورد</a>
        {MENU.map(([k, v]) => <a key={k} className="nb" href={`/doctor?tab=${k}`}>{v}</a>)}</nav>
      <main>
        <h1 style={{ margin: 0 }}>سلام {name}</h1>
        {err && <div className="card" role="alert">{err}</div>}
        {!d ? !err && <div className="card">در حال دریافت…</div> : <>
          <div className="stats">{[["نوبت‌های امروز", toFa(d.s.todayCount)], ["در انتظار تأیید", toFa(d.s.pending)], ["کل بیماران", toFa(d.r.patients)], ["درآمد یک سال", money(d.r.revenue)]].map(([k, v]) =>
            <div className="card" key={k}>{k}<b className="n">{v}</b></div>)}</div>
          <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))" }}>
            <div className="card"><b>نوبت‌های این هفته</b><div className="bars">{d.s.week.map((n, i) =>
              <div key={i}>{toFa(n)}<span style={{ height: (n / max) * 80 + 2 }} />{"شیدسچپج"[i]}</div>)}</div></div>
            <div className="card"><b>{MONTHS[t.m - 1]} {toFa(t.y)}</b><div className="cal">{[..."شیدسچپج"].map((x, i) => <b key={i}>{x}</b>)}
              {Array.from({ length: g.first }, (_, i) => <i key={"e" + i} />)}{g.days.map((x) => <i key={x.g} className={x.g === todayStr() ? "td" : ""}>{toFa(x.jd)}</i>)}</div></div>
          </div>
          <div className="card"><b>آخرین درخواست‌ها</b><table><tbody>{d.list.slice(0, 8).map((a) =>
            <tr key={a._id}><td>{a.patient?.name}</td><td>{a.specialty?.title}</td><td>{fmtDT(a.start)}</td>
              <td><button className="bt" style={{ padding: "4px 14px", minHeight: 32 }} onClick={() => act(a._id, "confirm")}>تأیید</button> <button onClick={() => act(a._id, "reject")}>رد</button></td></tr>)}</tbody></table>
            {!d.list.length && <p>درخواست تازه‌ای در انتظار نیست.</p>}</div>
        </>}
      </main>
    </div>
  );
}
