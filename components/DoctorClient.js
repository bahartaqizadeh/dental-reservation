"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toFa, money, fmtDate, fmtTime, fmtDT, todayStr, STATUS } from "@/lib/fa";

const J = (url, method, body) => fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }));
const get = (url) => fetch(url).then((r) => r.json());
const box = { padding: 24 };
const inp = { border: "1px solid #bcd4ff", borderRadius: 12, padding: 10, font: "inherit", boxSizing: "border-box" };
const ghost = { background: "#fff", border: "1px solid #bcd4ff", color: "#1e4fa8", borderRadius: 14, padding: "6px 16px", minHeight: 36 };
const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const ROLE = { doctor: "پزشک", secretary: "منشی", admin: "مدیر" };

function Chip({ s }) { const [t, bg, c] = STATUS[s]; return <span className="chip" style={{ background: bg, color: c }}>{t}</span>; }

export default function DoctorClient({ name, role }) {
  const r = useRouter();
  const isDoc = role !== "secretary";
  const tabs = [["today", "برنامه امروز"], ["week", "برنامه هفتگی"], ["req", "درخواست‌های نوبت"], ["manual", "افزودن نوبت دستی"], ["patients", "بیماران"],
    ...(isDoc ? [["records", "پرونده پزشکی"]] : []), ["sched", "ساعات کاری و استراحت"], ...(isDoc ? [["report", "گزارش‌ها"], ["users", "کاربران و دسترسی‌ها"]] : [])];
  const [tab, setTab] = useState("today");
  const [pat, setPat] = useState(null); // بیمار انتخاب‌شده برای پرونده
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); r.push("/login"); r.refresh(); }
  async function act(id, action) { const x = await J(`/api/appointments/${id}`, "PATCH", { action }); if (!x.ok) alert(x.d.error); reload(); }

  return (
    <div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", background: "#eef4ff", color: "#081a45", boxSizing: "border-box", overflow: "hidden" }}>
      <div className="gs" style={{ display: "grid", gridTemplateColumns: "250px 1fr", minHeight: 1000 }}>
        <div className="sb" style={{ background: "#050d24", padding: "28px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ marginBottom: 22, padding: "0 8px", color: "#fff" }}><b style={{ fontSize: 20 }}>Dr. [Name]</b><div className="ml" style={{ fontSize: 12 }}>پنل {ROLE[role]}</div></div>
          {tabs.map(([k, t]) => <div key={k} className={"nb" + (tab === k ? " on" : "")} style={{ cursor: "pointer" }} onClick={() => setTab(k)}>{t}</div>)}
          <div className="nb" style={{ cursor: "pointer", marginTop: "auto" }} onClick={logout}>خروج</div>
        </div>
        <div className="pc" style={{ padding: "28px 36px", display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div><h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>سلام {name}</h1><div className="m" style={{ marginTop: 4 }}>{fmtDate(todayStr() + "T09:00:00Z")}</div></div>
            <button className="bt" onClick={() => setTab("manual")}>افزودن نوبت دستی</button>
          </div>
          {tab === "today" && <Today tick={tick} act={act} isDoc={isDoc} />}
          {tab === "week" && <Week tick={tick} act={act} />}
          {tab === "req" && <Requests tick={tick} act={act} />}
          {tab === "manual" && <Manual done={() => { reload(); setTab("today"); }} />}
          {tab === "patients" && <Patients isDoc={isDoc} open={(p) => { setPat(p); setTab("records"); }} />}
          {tab === "records" && isDoc && <Records pat={pat} setPat={setPat} />}
          {tab === "sched" && <Sched canEdit={isDoc} />}
          {tab === "report" && isDoc && <Report />}
          {tab === "users" && isDoc && <Users role={role} />}
        </div>
      </div>
    </div>
  );
}

function ApptRow({ a, act, showDate }) {
  return (
    <div className="rowx" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderTop: "1px solid #e1ebff", fontSize: 14, gap: 8 }}>
      <b style={{ minWidth: 52 }}>{showDate ? fmtDT(a.start) : fmtTime(a.start)}</b>
      <span style={{ flex: 1 }}>{a.patient?.name}<div className="m" style={{ fontSize: 12 }}>{a.patient?.phone}</div></span>
      <span className="m" style={{ flex: 1 }}>{a.specialty?.title}</span>
      <Chip s={a.status} />
      {a.status === "pending" && <><button className="bt" style={{ padding: "6px 16px", minHeight: 36 }} onClick={() => act(a._id, "confirm")}>تأیید</button><button style={ghost} onClick={() => act(a._id, "reject")}>رد</button></>}
      {a.status === "confirmed" && <><button style={ghost} onClick={() => act(a._id, "attended")}>مراجعه کرد</button><button style={ghost} onClick={() => act(a._id, "no_show")}>غیبت</button><button style={ghost} onClick={() => act(a._id, "cancel")}>لغو</button></>}
      {a.status === "attended" && a.payment?.status !== "paid" && <button style={ghost} onClick={() => act(a._id, "paid")}>ثبت پرداخت</button>}
    </div>
  );
}

function Today({ tick, act }) {
  const [st, setSt] = useState(null), [list, setList] = useState(null), [req, setReq] = useState([]);
  useEffect(() => {
    get("/api/doctor/stats").then(setSt);
    get(`/api/appointments?date=${todayStr()}`).then((d) => setList(Array.isArray(d) ? d.filter((a) => !["rejected", "cancelled"].includes(a.status)) : []));
    get("/api/appointments?status=pending&from=" + todayStr() + "&to=2100-01-01").then((d) => setReq(Array.isArray(d) ? d : []));
  }, [tick]);
  const cards = st ? [["نوبت‌های امروز", toFa(st.todayCount)], ["در انتظار تأیید", toFa(st.pending)], ["بیماران جدید (۷ روز)", toFa(st.newPatients)], ["درآمد امروز", money(st.revenueToday)]] : [];
  const days = ["ش", "ی", "د", "س", "چ", "پ", "ج"], mx = Math.max(1, ...(st?.week || [1]));
  return (<>
    <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
      {cards.map(([t, v]) => <div key={t} className="gl" style={{ padding: 20 }}><div className="m" style={{ fontSize: 13 }}>{t}</div><div style={{ fontSize: 22, fontWeight: 800 }}>{v}</div></div>)}
    </div>
    <div className="gm" style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 20 }}>
      <div className="gl" style={box}><b style={{ fontSize: 18 }}>نوبت‌های امروز</b>
        {list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">امروز نوبتی ندارید.</p> : list.map((a) => <ApptRow key={a._id} a={a} act={act} />)}
      </div>
      <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 14 }}><b style={{ fontSize: 18 }}>درخواست‌های جدید</b>
        {req.length === 0 && <span className="m">درخواستی نیست.</span>}
        {req.slice(0, 5).map((a) => (
          <div key={a._id} style={{ border: "1px solid #d6e5ff", borderRadius: 14, padding: 14 }}><b>{a.patient?.name}</b>
            <div className="m" style={{ fontSize: 13, margin: "4px 0 10px" }}>{fmtDT(a.start)} | {a.specialty?.title}</div>
            <div style={{ display: "flex", gap: 8 }}><button className="bt" style={{ padding: "6px 16px", minHeight: 36 }} onClick={() => act(a._id, "confirm")}>تأیید</button><button style={ghost} onClick={() => act(a._id, "reject")}>رد</button></div>
          </div>))}
      </div>
    </div>
    <div className="gl" style={box}><b style={{ fontSize: 18 }}>نوبت‌های این هفته</b>
      <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", marginTop: 14 }}>
        {days.map((d, i) => (<div key={d} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 6, height: 150 }}>
          <span className="m" style={{ fontSize: 12 }}>{toFa(st?.week[i] ?? 0)}</span>
          <div style={{ width: 26, height: 8 + ((st?.week[i] || 0) / mx) * 100, background: st?.todayIndex === i ? "#1e6bff" : "#bcd4ff", borderRadius: "8px 8px 4px 4px" }} />
          <span className="m" style={{ fontSize: 12 }}>{d}</span></div>))}
      </div>
    </div>
  </>);
}

function Week({ tick, act }) {
  const [list, setList] = useState(null);
  useEffect(() => { const t = todayStr(); const e = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10); get(`/api/appointments?from=${t}&to=${e}`).then((d) => setList(Array.isArray(d) ? d.filter((a) => !["rejected", "cancelled"].includes(a.status)) : [])); }, [tick]);
  return <div className="gl" style={box}><b style={{ fontSize: 18 }}>نوبت‌های ۷ روز آینده</b>{list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">نوبتی نیست.</p> : list.map((a) => <ApptRow key={a._id} a={a} act={act} showDate />)}</div>;
}

function Requests({ tick, act }) {
  const [list, setList] = useState(null);
  useEffect(() => { get("/api/appointments?status=pending&from=2000-01-01&to=2100-01-01").then((d) => setList(Array.isArray(d) ? d : [])); }, [tick]);
  return <div className="gl" style={box}><b style={{ fontSize: 18 }}>درخواست‌های در انتظار تأیید</b>{list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">درخواستی نیست.</p> : list.map((a) => <ApptRow key={a._id} a={a} act={act} showDate />)}</div>;
}

function Manual({ done }) {
  const [specs, setSpecs] = useState([]), [f, setF] = useState({ specialty: "", date: todayStr(), start: "", patientName: "", patientPhone: "" }), [slots, setSlots] = useState([]), [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { get("/api/specialties").then((d) => { setSpecs(d); if (d[0]) setF((x) => ({ ...x, specialty: d[0]._id })); }); }, []);
  useEffect(() => { if (f.specialty && f.date) get(`/api/slots?date=${f.date}&specialty=${f.specialty}`).then((d) => setSlots(Array.isArray(d) ? d.filter((s) => s.available) : [])); }, [f.specialty, f.date]);
  async function save() { const x = await J("/api/appointments", "POST", f); if (!x.ok) return setErr(x.d.error); done(); }
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}><b style={{ fontSize: 18 }}>افزودن نوبت دستی (تلفنی/حضوری)</b>
      <input style={inp} placeholder="نام بیمار" value={f.patientName} onChange={set("patientName")} />
      <input style={inp} placeholder="موبایل بیمار (09...)" value={f.patientPhone} onChange={set("patientPhone")} inputMode="numeric" />
      <select style={inp} value={f.specialty} onChange={set("specialty")}>{specs.map((s) => <option key={s._id} value={s._id}>{s.title}</option>)}</select>
      <input style={inp} type="date" value={f.date} onChange={set("date")} />
      <select style={inp} value={f.start} onChange={set("start")}><option value="">ساعت…</option>{slots.map((s) => <option key={s.start} value={s.start}>{fmtTime(s.start)}</option>)}</select>
      {err && <div className="err">{err}</div>}
      <button className="bt" onClick={save}>ثبت نوبت (تأییدشده)</button>
    </div>
  );
}

function Patients({ isDoc, open }) {
  const [q, setQ] = useState(""), [list, setList] = useState(null);
  useEffect(() => { const t = setTimeout(() => get(`/api/patients?q=${encodeURIComponent(q)}`).then((d) => setList(Array.isArray(d) ? d : [])), 250); return () => clearTimeout(t); }, [q]);
  return (
    <div className="gl" style={box}><b style={{ fontSize: 18 }}>بیماران</b>
      <input style={{ ...inp, width: "100%", margin: "12px 0" }} placeholder="جستجو با نام یا موبایل" value={q} onChange={(e) => setQ(e.target.value)} />
      {list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">بیماری پیدا نشد.</p> : list.map((p) => (
        <div key={p._id} className="rowx" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #e1ebff" }}>
          <b>{p.name}</b><span className="m">{p.phone}</span>{isDoc && <button style={ghost} onClick={() => open(p)}>پرونده</button>}
        </div>))}
    </div>
  );
}

function Records({ pat, setPat }) {
  const [list, setList] = useState(null), [f, setF] = useState({ diagnosis: "", treatment: "", prescription: "", teeth: "" }), [q, setQ] = useState(""), [found, setFound] = useState([]);
  const load = useCallback(() => { if (pat) get(`/api/records?patient=${pat._id}`).then((d) => setList(Array.isArray(d) ? d : [])); }, [pat]);
  useEffect(load, [load]);
  useEffect(() => { if (!pat && q.length > 1) get(`/api/patients?q=${encodeURIComponent(q)}`).then((d) => setFound(Array.isArray(d) ? d : [])); }, [q, pat]);
  if (!pat) return (
    <div className="gl" style={box}><b style={{ fontSize: 18 }}>پرونده و رادیوگرافی</b>
      <input style={{ ...inp, width: "100%", margin: "12px 0" }} placeholder="نام یا موبایل بیمار را جستجو کنید" value={q} onChange={(e) => setQ(e.target.value)} />
      {found.map((p) => <div key={p._id} style={{ padding: "8px 0", borderTop: "1px solid #e1ebff", cursor: "pointer" }} onClick={() => setPat(p)}>{p.name} <span className="m">{p.phone}</span></div>)}
    </div>);
  async function add() { const x = await J("/api/records", "POST", { ...f, patient: pat._id }); if (!x.ok) return alert(x.d.error); setF({ diagnosis: "", treatment: "", prescription: "", teeth: "" }); load(); }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}><b style={{ fontSize: 18 }}>پرونده {pat.name}</b><button style={ghost} onClick={() => setPat(null)}>تغییر بیمار</button></div>
      <input style={inp} placeholder="شماره دندان‌ها (مثلاً 14, 15)" value={f.teeth} onChange={set("teeth")} />
      <textarea style={inp} placeholder="تشخیص" value={f.diagnosis} onChange={set("diagnosis")} />
      <textarea style={inp} placeholder="درمان انجام‌شده" value={f.treatment} onChange={set("treatment")} />
      <textarea style={inp} placeholder="نسخه" value={f.prescription} onChange={set("prescription")} />
      <button className="bt" onClick={add}>ثبت در پرونده</button>
      <p className="m" style={{ fontSize: 12, margin: 0 }}>آپلود رادیوگرافی هنوز فعال نیست (نیاز به فضای ذخیره فایل دارد).</p>
      {list?.map((x) => <div key={x._id} style={{ borderTop: "1px solid #e1ebff", paddingTop: 10, fontSize: 14 }}><div className="m" style={{ fontSize: 12 }}>{fmtDT(x.createdAt)} {x.teeth?.length ? `| دندان: ${x.teeth.map(toFa).join("، ")}` : ""}</div>
        {x.diagnosis && <div><b>تشخیص:</b> {x.diagnosis}</div>}{x.treatment && <div><b>درمان:</b> {x.treatment}</div>}{x.prescription && <div><b>نسخه:</b> {x.prescription}</div>}</div>)}
    </div>
  );
}

function Sched({ canEdit }) {
  const [s, setS] = useState(null), [msg, setMsg] = useState("");
  useEffect(() => { get("/api/schedule").then((d) => setS({ ...d, holidaysText: (d.holidays || []).map((h) => new Date(+new Date(h) + 3.5 * 3600e3).toISOString().slice(0, 10)).join("\n") })); }, []);
  if (!s) return <p className="m">در حال بارگذاری…</p>;
  const W = (s.weekly || []).slice().sort((a, b) => a.day - b.day);
  const upd = (i, patch) => setS({ ...s, weekly: W.map((w, j) => (j === i ? { ...w, ...patch } : w)) });
  const rng = (w) => w.ranges?.[0] || { start: "09:00", end: "17:00" };
  const brk = s.breaks?.[0] || { start: "", end: "" };
  async function save() {
    const body = { weekly: W, breaks: brk.start && brk.end ? [brk] : [], slotMinutes: s.slotMinutes, cancelPolicyHours: s.cancelPolicyHours, holidays: (s.holidaysText || "").split(/\s+/).filter(Boolean) };
    const x = await J("/api/schedule", "PUT", body); setMsg(x.ok ? "ذخیره شد ✓" : x.d.error);
  }
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10 }}><b style={{ fontSize: 18 }}>ساعات کاری و استراحت</b>
      {W.map((w, i) => (
        <div key={w.day} className="rowx" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <label style={{ width: 90 }}><input type="checkbox" disabled={!canEdit} checked={!!w.isOpen} onChange={(e) => upd(i, { isOpen: e.target.checked })} /> {DAYS[w.day]}</label>
          <input style={inp} type="time" disabled={!canEdit || !w.isOpen} value={rng(w).start} onChange={(e) => upd(i, { ranges: [{ ...rng(w), start: e.target.value }] })} />
          <span>تا</span>
          <input style={inp} type="time" disabled={!canEdit || !w.isOpen} value={rng(w).end} onChange={(e) => upd(i, { ranges: [{ ...rng(w), end: e.target.value }] })} />
        </div>))}
      <div className="rowx" style={{ display: "flex", gap: 10, alignItems: "center" }}><b style={{ width: 90 }}>استراحت</b>
        <input style={inp} type="time" disabled={!canEdit} value={brk.start} onChange={(e) => setS({ ...s, breaks: [{ ...brk, start: e.target.value }] })} /><span>تا</span>
        <input style={inp} type="time" disabled={!canEdit} value={brk.end} onChange={(e) => setS({ ...s, breaks: [{ ...brk, end: e.target.value }] })} /></div>
      <label>فاصله نوبت‌ها (دقیقه): <input style={{ ...inp, width: 80 }} type="number" disabled={!canEdit} value={s.slotMinutes || 30} onChange={(e) => setS({ ...s, slotMinutes: e.target.value })} /></label>
      <label>حداقل ساعت قبل برای لغو: <input style={{ ...inp, width: 80 }} type="number" disabled={!canEdit} value={s.cancelPolicyHours ?? 24} onChange={(e) => setS({ ...s, cancelPolicyHours: e.target.value })} /></label>
      <label>روزهای تعطیل (هر خط یک تاریخ میلادی، مثل 2027-03-21):<textarea style={{ ...inp, width: "100%", minHeight: 70 }} disabled={!canEdit} value={s.holidaysText} onChange={(e) => setS({ ...s, holidaysText: e.target.value })} /></label>
      {canEdit ? <button className="bt" onClick={save}>ذخیره</button> : <span className="m">فقط پزشک می‌تواند ساعات کاری را تغییر دهد.</span>}{msg && <span>{msg}</span>}
    </div>
  );
}

function Report() {
  const [days, setDays] = useState(30), [d, setD] = useState(null);
  useEffect(() => { get(`/api/doctor/report?days=${days}`).then(setD); }, [days]);
  return (
    <div className="gl" style={box}><div style={{ display: "flex", justifyContent: "space-between" }}><b style={{ fontSize: 18 }}>گزارش‌ها</b>
      <select style={inp} value={days} onChange={(e) => setDays(+e.target.value)}>{[7, 30, 90, 365].map((x) => <option key={x} value={x}>{toFa(x)} روز اخیر</option>)}</select></div>
      {!d ? <p className="m">در حال بارگذاری…</p> : <>
        <p>درآمد ثبت‌شده: <b>{money(d.revenue)}</b> | کل بیماران: <b>{toFa(d.patients)}</b></p>
        <b>وضعیت نوبت‌ها</b>{d.byStatus.map((x) => <div key={x._id} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #e1ebff", padding: "8px 0" }}><span>{STATUS[x._id]?.[0]}</span><b>{toFa(x.n)}</b></div>)}
        <p><b>پرتقاضاترین خدمات</b></p>{d.bySpec.map((x) => <div key={x._id} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #e1ebff", padding: "8px 0" }}><span>{x.title}</span><b>{toFa(x.n)}</b></div>)}</>}
    </div>
  );
}

function Users({ role }) {
  const [list, setList] = useState([]), [f, setF] = useState({ name: "", phone: "", password: "", role: "secretary" }), [err, setErr] = useState("");
  const load = () => get("/api/admin/users").then((d) => setList(Array.isArray(d) ? d : []));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function add() { const x = await J("/api/admin/users", "POST", f); if (!x.ok) return setErr(x.d.error); setErr(""); setF({ name: "", phone: "", password: "", role: "secretary" }); load(); }
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10 }}><b style={{ fontSize: 18 }}>کاربران و دسترسی‌ها</b>
      {list.map((u) => <div key={u._id} className="rowx" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e1ebff", padding: "8px 0", opacity: u.isActive ? 1 : 0.5 }}>
        <b>{u.name}</b><span className="m">{u.phone}</span><span className="chip" style={{ background: "#e1ecff", color: "#1e4fa8" }}>{ROLE[u.role]}</span>
        <button style={ghost} onClick={async () => { const x = await J("/api/admin/users", "PATCH", { id: u._id, isActive: !u.isActive }); if (!x.ok) alert(x.d.error); load(); }}>{u.isActive ? "غیرفعال" : "فعال"}</button></div>)}
      <b style={{ marginTop: 10 }}>افزودن کاربر</b>
      <input style={inp} placeholder="نام" value={f.name} onChange={set("name")} />
      <input style={inp} placeholder="موبایل" value={f.phone} onChange={set("phone")} inputMode="numeric" />
      <input style={inp} type="password" placeholder="رمز (حداقل ۸ کاراکتر)" value={f.password} onChange={set("password")} />
      <select style={inp} value={f.role} onChange={set("role")}><option value="secretary">منشی</option><option value="doctor">پزشک</option>{role === "admin" && <option value="admin">مدیر</option>}</select>
      {err && <div className="err">{err}</div>}<button className="bt" onClick={add}>افزودن</button>
    </div>
  );
}
