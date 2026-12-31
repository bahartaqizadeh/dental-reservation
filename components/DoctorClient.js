"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toFa, money, fmtDate, fmtTime, fmtDT, todayStr, STATUS } from "@/lib/fa";
import { CLINIC } from "@/lib/clinic";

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
    ...(isDoc ? [["records", "پرونده پزشکی"]] : []), ...(isDoc ? [["specs", "مدیریت خدمات و تعرفه"]] : []), ["sched", "ساعات کاری و استراحت"], ...(isDoc ? [["report", "گزارش‌ها"], ["users", "کاربران و دسترسی‌ها"]] : [])];
  const [tab, setTab] = useState("today");
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("tab"); if (tabs.some(([k]) => k === q)) setTab(q); }, []);
  const [pat, setPat] = useState(null); // بیمار انتخاب‌شده برای پرونده
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); window.location.assign("/login"); }
  async function act(id, action) { const x = await J(`/api/appointments/${id}`, "PATCH", { action }); if (!x.ok) alert(x.d.error); reload(); }

  return (
    <div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", background: "#eef4ff", color: "#081a45", boxSizing: "border-box", overflow: "hidden" }}>
      <div className="gs" style={{ display: "grid", gridTemplateColumns: "250px 1fr", minHeight: 1000 }}>
        <div className="sb" style={{ background: "#050d24", padding: "28px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ marginBottom: 22, padding: "0 8px", color: "#fff" }}><b style={{ fontSize: 20 }}>{CLINIC.name}</b><div className="ml" style={{ fontSize: 12 }}>پنل {ROLE[role]}</div></div>
          {isDoc && <a className="nb" href="/admin" style={{ textDecoration: "none" }}>داشبورد مدیریت</a>}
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
          {tab === "specs" && isDoc && <Specs />}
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
      {a.payment?.status === "paid" && <span className="chip" style={{ background: "#d9f5e5", color: "#14562f" }}>پرداخت‌شده{a.payment.method === "online" ? " (آنلاین)" : ""}</span>}
      {a.payment?.status === "refund_due" && <><span className="chip" style={{ background: "#fff1d6", color: "#7a4b00" }}>بازپرداخت لازم است</span><button style={ghost} onClick={() => act(a._id, "refunded")}>ثبت بازپرداخت</button></>}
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
  async function save() { const x = await J("/api/appointments", "POST", f); if (!x.ok) return setErr(x.d.error); if (x.d.tempPassword) { setErr(""); setMade({ phone: f.patientPhone, pw: x.d.tempPassword }); return; } done(); }
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}><b style={{ fontSize: 18 }}>افزودن نوبت دستی (تلفنی/حضوری)</b>
      <input style={inp} placeholder="نام بیمار" value={f.patientName} onChange={set("patientName")} />
      <input style={inp} placeholder="موبایل بیمار (09...)" value={f.patientPhone} onChange={set("patientPhone")} inputMode="numeric" />
      <select style={inp} value={f.specialty} onChange={set("specialty")}>{specs.map((s) => <option key={s._id} value={s._id}>{s.title}</option>)}</select>
      <input style={inp} type="date" value={f.date} onChange={set("date")} />
      <select style={inp} value={f.start} onChange={set("start")}><option value="">ساعت…</option>{slots.map((s) => <option key={s.start} value={s.start}>{fmtTime(s.start)}</option>)}</select>
      {err && <div className="err">{err}</div>}
      {made && <div style={{ background: "#fff1d6", color: "#7a4b00", borderRadius: 12, padding: 12, lineHeight: 2 }}>نوبت ثبت شد و برای این بیمار حساب جدید ساخته شد. رمز موقت (فقط همین‌جا نمایش داده می‌شود؛ به بیمار بدهید):<div dir="ltr" style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, userSelect: "all" }}>{made.phone} / {made.pw}</div><button style={ghost} onClick={done}>متوجه شدم</button></div>}
      {!made && <button className="bt" onClick={save}>ثبت نوبت (تأییدشده)</button>}
    </div>
  );
}

function Patients({ isDoc, open }) {
  const [q, setQ] = useState(""), [list, setList] = useState(null), [tmp, setTmp] = useState(null);
  async function resetPw(p) { if (!confirm(`رمز ${p.name} بازنشانی شود؟ رمز فعلی او دیگر کار نمی‌کند.`)) return; const x = await J(`/api/patients/${p._id}/reset`, "POST"); if (!x.ok) return alert(x.d.error || "خطا"); setTmp({ name: p.name, phone: p.phone, pw: x.d.tempPassword }); }
  useEffect(() => { const t = setTimeout(() => get(`/api/patients?q=${encodeURIComponent(q)}`).then((d) => setList(Array.isArray(d) ? d : [])), 250); return () => clearTimeout(t); }, [q]);
  return (
    <div className="gl" style={box}><b style={{ fontSize: 18 }}>بیماران</b>
      <input style={{ ...inp, width: "100%", margin: "12px 0" }} placeholder="جستجو با نام یا موبایل" value={q} onChange={(e) => setQ(e.target.value)} />
      {tmp && <div style={{ background: "#fff1d6", color: "#7a4b00", borderRadius: 12, padding: 12, marginBottom: 8, lineHeight: 2 }}>رمز موقت {tmp.name} (فقط همین‌جا نمایش داده می‌شود؛ به بیمار بدهید تا بعد از ورود از «امنیت حساب» تغییر دهد):<div dir="ltr" style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, userSelect: "all" }}>{tmp.phone} / {tmp.pw}</div><button style={ghost} onClick={() => setTmp(null)}>بستن</button></div>}
      {list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">بیماری پیدا نشد.</p> : list.map((p) => (
        <div key={p._id} className="rowx" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid #e1ebff", gap: 8 }}>
          <b>{p.name}</b><span className="m">{p.phone}</span><span style={{ display: "flex", gap: 8 }}><button style={ghost} onClick={() => resetPw(p)}>بازنشانی رمز</button>{isDoc && <button style={ghost} onClick={() => open(p)}>پرونده</button>}</span>
        </div>))}
    </div>
  );
}

// تصویر قبل از ارسال کوچک می‌شود (حداکثر ۲۲۰۰ پیکسل، JPEG) تا زیر سقف ۴ مگابایتی بماند
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/jpeg", 0.85));
}
function Images({ rec, reload }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function pick(e) {
    const file = e.target.files?.[0]; e.target.value = ""; if (!file) return;
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.append("file", await shrink(file), "xray.jpg"); fd.append("record", rec._id); fd.append("kind", "radiograph");
      const r = await fetch("/api/uploads", { method: "POST", body: fd }), d = await r.json().catch(() => ({}));
      if (!r.ok) setErr(d.error || "خطا در آپلود"); else reload();
    } catch { setErr("این فایل به‌عنوان تصویر خوانده نشد"); }
    setBusy(false);
  }
  async function del(im) {
    if (!confirm("این تصویر حذف شود؟")) return;
    const r = await fetch(`/api/files/${im.url.split("/").pop()}`, { method: "DELETE" });
    if (r.ok) reload(); else alert("حذف نشد");
  }
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {rec.images?.map((im) => (
          <span key={im.url} style={{ position: "relative" }}>
            <a href={im.url} target="_blank" rel="noopener"><img src={im.url} alt="رادیوگرافی" loading="lazy" style={{ width: 88, height: 88, objectFit: "cover", borderRadius: 12, border: "1px solid #d6e5ff", display: "block" }} /></a>
            <button style={{ position: "absolute", top: 2, insetInlineEnd: 2, width: 24, height: 24, borderRadius: 12, border: 0, background: "#050d24cc", color: "#fff", cursor: "pointer" }} onClick={() => del(im)} aria-label="حذف تصویر">×</button>
          </span>
        ))}
        <label style={{ ...ghost, display: "inline-flex", alignItems: "center", cursor: busy ? "wait" : "pointer", opacity: busy ? 0.6 : 1 }}>
          {busy ? "در حال آپلود…" : "+ افزودن رادیوگرافی"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} style={{ display: "none" }} />
        </label>
      </div>
      {err && <div className="err" style={{ fontSize: 13, marginTop: 6 }}>{err}</div>}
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
      {list?.map((x) => <div key={x._id} style={{ borderTop: "1px solid #e1ebff", paddingTop: 10, fontSize: 14 }}><div className="m" style={{ fontSize: 12 }}>{fmtDT(x.createdAt)} {x.teeth?.length ? `| دندان: ${x.teeth.map(toFa).join("، ")}` : ""}</div>
        {x.diagnosis && <div><b>تشخیص:</b> {x.diagnosis}</div>}{x.treatment && <div><b>درمان:</b> {x.treatment}</div>}{x.prescription && <div><b>نسخه:</b> {x.prescription}</div>}<Images rec={x} reload={load} /></div>)}
    </div>
  );
}

function Specs() {
  const empty = { id: "", title: "", description: "", visitFee: "", durationMin: "30" };
  const [list, setList] = useState(null), [f, setF] = useState(empty), [err, setErr] = useState("");
  const load = () => get("/api/specialties?all=1").then((d) => setList(Array.isArray(d) ? d : []));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function save() {
    const body = { title: f.title, description: f.description, visitFee: f.visitFee, durationMin: f.durationMin };
    const x = f.id ? await J(`/api/specialties/${f.id}`, "PATCH", body) : await J("/api/specialties", "POST", body);
    if (!x.ok) return setErr(x.d.error || "خطا در ذخیره");
    setErr(""); setF(empty); load();
  }
  async function toggle(s) {
    if (s.isActive && !confirm(`«${s.title}» غیرفعال شود؟ بیماران دیگر نمی‌توانند برای آن نوبت بگیرند (نوبت‌های قبلی می‌مانند).`)) return;
    const x = await J(`/api/specialties/${s._id}`, "PATCH", { isActive: !s.isActive }); if (!x.ok) alert(x.d.error); load();
  }
  async function del(s) {
    if (!confirm(`«${s.title}» برای همیشه حذف شود؟`)) return;
    const x = await J(`/api/specialties/${s._id}`, "DELETE"); if (!x.ok) alert(x.d.error); load();
  }
  return (<>
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 10, maxWidth: 560 }}>
      <b style={{ fontSize: 18 }}>{f.id ? "ویرایش خدمت" : "افزودن خدمت"}</b>
      <input style={inp} placeholder="عنوان خدمت (مثلاً ایمپلنت)" value={f.title} onChange={set("title")} maxLength={60} />
      <textarea style={inp} placeholder="توضیح کوتاه (اختیاری)" value={f.description} onChange={set("description")} maxLength={300} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <label style={{ flex: 1, minWidth: 140 }}>هزینه ویزیت (تومان)<input style={{ ...inp, width: "100%" }} inputMode="numeric" value={f.visitFee} onChange={set("visitFee")} /></label>
        <label style={{ flex: 1, minWidth: 140 }}>مدت ویزیت (دقیقه)<input style={{ ...inp, width: "100%" }} inputMode="numeric" value={f.durationMin} onChange={set("durationMin")} /></label>
      </div>
      {err && <div className="err">{err}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button className="bt" onClick={save}>{f.id ? "ذخیره تغییرات" : "افزودن خدمت"}</button>
        {f.id && <button style={ghost} onClick={() => { setF(empty); setErr(""); }}>انصراف</button>}
      </div>
    </div>
    <div className="gl" style={box}><b style={{ fontSize: 18 }}>خدمات و تعرفه‌ها</b>
      {list === null ? <p className="m">در حال بارگذاری…</p> : list.length === 0 ? <p className="m">هنوز خدمتی ثبت نشده است.</p> : list.map((s) => (
        <div key={s._id} className="rowx" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderTop: "1px solid #e1ebff", gap: 8, opacity: s.isActive ? 1 : 0.55 }}>
          <span style={{ flex: 2, minWidth: 120 }}><b>{s.title}</b>{s.description ? <div className="m" style={{ fontSize: 12 }}>{s.description}</div> : null}</span>
          <span className="m" style={{ flex: 1 }}>{toFa(s.durationMin)} دقیقه</span>
          <span style={{ flex: 1 }}>{s.visitFee ? money(s.visitFee) : <span className="m">رایگان / تعیین نشده</span>}</span>
          <span className="chip" style={s.isActive ? { background: "#d9f5e5", color: "#14562f" } : { background: "#eef2f7", color: "#5a6b86" }}>{s.isActive ? "فعال" : "غیرفعال"}</span>
          <button style={ghost} onClick={() => { setF({ id: s._id, title: s.title, description: s.description || "", visitFee: String(s.visitFee || 0), durationMin: String(s.durationMin) }); setErr(""); }}>ویرایش</button>
          <button style={ghost} onClick={() => toggle(s)}>{s.isActive ? "غیرفعال" : "فعال"}</button>
          <button style={ghost} onClick={() => del(s)}>حذف</button>
        </div>))}
    </div>
  </>);
}

const DEF_WEEK = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, isOpen: day < 5, ranges: [{ start: "09:00", end: "17:00" }] }));
const pickR = (r) => ({ start: r.start, end: r.end });

function Sched({ canEdit }) {
  const [s, setS] = useState(null), [msg, setMsg] = useState(null), [hd, setHd] = useState("");
  useEffect(() => {
    get("/api/schedule").then((d) => setS({
      weekly: (d.weekly?.length === 7 ? d.weekly : DEF_WEEK).slice().sort((a, b) => a.day - b.day).map((w) => ({ day: w.day, isOpen: !!w.isOpen, ranges: (w.ranges || []).map(pickR) })),
      breaks: (d.breaks || []).map(pickR),
      slotMinutes: d.slotMinutes || 30, cancelPolicyHours: d.cancelPolicyHours ?? 24,
      holidays: (d.holidays || []).map((h) => new Date(+new Date(h) + 3.5 * 3600e3).toISOString().slice(0, 10)).sort(),
    }));
  }, []);
  if (!s) return <p className="m">در حال بارگذاری…</p>;
  const setW = (i, fn) => setS({ ...s, weekly: s.weekly.map((w, k) => (k === i ? fn(w) : w)) });
  const upR = (i, j, patch) => setW(i, (w) => ({ ...w, ranges: w.ranges.map((r, k) => (k === j ? { ...r, ...patch } : r)) }));
  const addR = (i) => setW(i, (w) => { const l = w.ranges[w.ranges.length - 1]; return { ...w, ranges: [...w.ranges, l ? { start: l.end, end: "20:00" } : { start: "09:00", end: "17:00" }] }; });
  const delR = (i, j) => setW(i, (w) => ({ ...w, ranges: w.ranges.filter((_, k) => k !== j) }));
  const upB = (j, patch) => setS({ ...s, breaks: s.breaks.map((b, k) => (k === j ? { ...b, ...patch } : b)) });
  const addH = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(hd) && !s.holidays.includes(hd)) setS({ ...s, holidays: [...s.holidays, hd].sort() }); setHd(""); };
  async function save() {
    setMsg(null);
    const x = await J("/api/schedule", "PUT", s);
    if (!x.ok) return setMsg({ bad: true, t: x.d.error || "خطا در ذخیره" });
    setMsg(x.d.conflictCount > 0
      ? { warn: true, t: `ذخیره شد، اما ${toFa(x.d.conflictCount)} نوبت آینده با برنامه‌ی جدید نمی‌خواند (مثلاً ${fmtDT(x.d.conflicts[0].start)}). آن‌ها را در «برنامه هفتگی» بررسی یا لغو کنید.` }
      : { t: "ذخیره شد." });
  }
  const dis = !canEdit;
  const tm = (v, on, extra) => <input style={inp} type="time" disabled={dis} value={v} onChange={(e) => on(e.target.value)} {...extra} />;
  return (
    <div className="gl" style={{ ...box, display: "flex", flexDirection: "column", gap: 12 }}><b style={{ fontSize: 18 }}>ساعات کاری و استراحت</b>
      {s.weekly.map((w, i) => (
        <div key={w.day} className="rowx" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderTop: i ? "1px solid #e1ebff" : 0, paddingTop: i ? 10 : 0 }}>
          <label style={{ width: 100 }}><input type="checkbox" disabled={dis} checked={w.isOpen} onChange={(e) => setW(i, (x) => ({ ...x, isOpen: e.target.checked, ranges: e.target.checked && !x.ranges.length ? [{ start: "09:00", end: "17:00" }] : x.ranges }))} /> {DAYS[w.day]}</label>
          {!w.isOpen ? <span className="m">تعطیل</span> : <>
            {w.ranges.map((r, j) => (
              <span key={j} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                {tm(r.start, (v) => upR(i, j, { start: v }))}<span>تا</span>{tm(r.end, (v) => upR(i, j, { end: v }))}
                {canEdit && w.ranges.length > 1 && <button style={ghost} onClick={() => delR(i, j)} aria-label="حذف بازه">×</button>}
              </span>))}
            {canEdit && w.ranges.length < 4 && <button style={ghost} onClick={() => addR(i)}>+ بازه</button>}
          </>}
        </div>))}
      <div style={{ borderTop: "1px solid #e1ebff", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>زمان‌های استراحت (هر روز)</b>
        {s.breaks.length === 0 && <span className="m">استراحتی تعریف نشده.</span>}
        {s.breaks.map((b, j) => (
          <span key={j} style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            {tm(b.start, (v) => upB(j, { start: v }))}<span>تا</span>{tm(b.end, (v) => upB(j, { end: v }))}
            {canEdit && <button style={ghost} onClick={() => setS({ ...s, breaks: s.breaks.filter((_, k) => k !== j) })} aria-label="حذف استراحت">×</button>}
          </span>))}
        {canEdit && s.breaks.length < 6 && <button style={{ ...ghost, alignSelf: "flex-start" }} onClick={() => setS({ ...s, breaks: [...s.breaks, { start: "13:00", end: "14:00" }] })}>+ استراحت</button>}
      </div>
      <div style={{ borderTop: "1px solid #e1ebff", paddingTop: 10, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <label>فاصله نوبت‌ها (دقیقه): <input style={{ ...inp, width: 80 }} type="number" min="10" max="120" disabled={dis} value={s.slotMinutes} onChange={(e) => setS({ ...s, slotMinutes: e.target.value })} /></label>
        <label>حداقل ساعت قبل برای لغو/تغییر: <input style={{ ...inp, width: 80 }} type="number" min="0" max="720" disabled={dis} value={s.cancelPolicyHours} onChange={(e) => setS({ ...s, cancelPolicyHours: e.target.value })} /></label>
      </div>
      <div style={{ borderTop: "1px solid #e1ebff", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
        <b>روزهای تعطیل</b>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {s.holidays.length === 0 && <span className="m">روز تعطیلی ثبت نشده.</span>}
          {s.holidays.map((h) => <span key={h} className="chip" style={{ background: "#e1ecff", color: "#1e4fa8", display: "inline-flex", gap: 8, alignItems: "center" }}>{fmtDate(h + "T09:00:00Z")}{canEdit && <span style={{ cursor: "pointer" }} role="button" aria-label="حذف تعطیلی" onClick={() => setS({ ...s, holidays: s.holidays.filter((x) => x !== h) })}>×</span>}</span>)}
        </div>
        {canEdit && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input style={inp} type="date" value={hd} onChange={(e) => setHd(e.target.value)} /><button style={ghost} onClick={addH}>افزودن تعطیلی</button></div>}
      </div>
      {canEdit ? <button className="bt" style={{ alignSelf: "flex-start" }} onClick={save}>ذخیره</button> : <span className="m">فقط پزشک می‌تواند ساعات کاری را تغییر دهد.</span>}
      {msg && <div className={msg.bad ? "err" : ""} style={msg.warn ? { color: "#7a4b00", background: "#fff1d6", borderRadius: 12, padding: 12 } : undefined}>{msg.t}</div>}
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
