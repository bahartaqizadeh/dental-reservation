import Link from "next/link";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ensureDefaults } from "@/lib/defaults";
import { money } from "@/lib/fa";
import { CLINIC } from "@/lib/clinic";
import { payEnabled } from "@/lib/payment";
import Specialty from "@/models/Specialty";

export const metadata = { title: "نوبت‌دهی آنلاین دندانپزشکی" };
export const dynamic = "force-dynamic";

const ICON = {
  tooth: "M7 3C4.5 3 3 5 3 8c0 4 2 5 2.5 9 .3 2 1.5 4 2.5 4 1.5 0 1.5-4 4-4s2.5 4 4 4c1 0 2.2-2 2.5-4C19 13 21 12 21 8c0-3-1.5-5-4-5-2 0-3 1-5 1S9 3 7 3z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  gem: "M12 3l7 6-7 12L5 9zM5 9h14",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z",
  phone: "M4 14v-3a8 8 0 0116 0v3M4 14h3v5H4zM20 14h-3v5h3z",
  cal: "M3 8h18M8 3v4M16 3v4M4 5h16v15H4z",
  chat: "M4 5h16v11H9l-5 4zM8 10.5h.01M12 10.5h.01M16 10.5h.01",
};
const Ic = ({ d, s = 40, c = "#2f80ff" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const DOTS = Array.from({ length: 16 }, (_, i) => ({ l: (i * 37 + 11) % 100, t: 40 + ((i * 53 + 7) % 55), s: 3 + (i % 4) * 2, d: (i * 1.3) % 9, a: 8 + (i % 5) * 2 }));
const FALLBACK = ["ویزیت عمومی", "ایمپلنت", "ارتودنسی", "ترمیم و زیبایی", "جرم‌گیری", "مشاوره تخصصی"].map((title) => ({ title }));
const FAQ = [
  ["چطور نوبت بگیرم؟", "از دکمه‌ی «رزرو نوبت»، خدمت و روز و ساعت دلخواه را انتخاب کنید. برای نهایی کردن نوبت یک‌بار ثبت‌نام می‌کنید (فقط با شماره موبایل و رمز)."],
  ["نوبت من چه زمانی قطعی می‌شود؟", "پس از ثبت، نوبت «در انتظار تأیید» است و بعد از تأیید مطب قطعی می‌شود. وضعیت را در پنل «نوبت‌های من» می‌بینید."],
  ["چطور نوبتم را لغو کنم؟", "از پنل «نوبت‌های من»، تا مهلت تعیین‌شده‌ی مطب پیش از موعد نوبت."],
  ["رمز عبورم را فراموش کردم", "در صفحه‌ی ورود روی «رمز عبور را فراموش کرده‌اید؟» بزنید و کد بازیابی‌ای که هنگام ثبت‌نام دریافت کردید را وارد کنید. اگر کد را ندارید، با مطب تماس بگیرید."],
  ["هزینه‌ها چگونه پرداخت می‌شود؟", "PAY"],
];

async function load() {
  let session = null, services = FALLBACK;
  try {
    session = await getSession();
    await connectDB(); await ensureDefaults();
    const l = await Specialty.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
    if (l.length) services = l.map((x) => ({ id: String(x._id), title: x.title, description: x.description, fee: x.visitFee }));
  } catch { /* اگر دیتابیس در دسترس نبود، صفحه‌ی اصلی با فهرست پیش‌فرض باز می‌شود */ }
  return { session, services };
}

export default async function Home() {
  const { session, services } = await load();
  const online = payEnabled();
  const payFaq = online ? "می‌توانید هزینه‌ی ویزیت را از پنل «نوبت‌های من» به‌صورت آنلاین بپردازید یا حضوری در مطب پرداخت کنید." : "پرداخت به‌صورت حضوری در مطب انجام می‌شود.";
  const panel = session ? (session.role === "patient" ? "/dashboard" : "/doctor") : "/login";
  const panelLabel = session ? (session.role === "patient" ? "نوبت‌های من" : "پنل مطب") : "ورود / ثبت‌نام";
  const link = { color: "inherit", textDecoration: "none" };
  return (
    <div style={{ width: "100%", maxWidth: 1280, margin: "0 auto", background: "#eef4ff", fontFamily: "Vazirmatn,Tahoma,sans-serif", color: "#081a45", boxSizing: "border-box", overflow: "hidden" }}>
      <div className="hero" style={{ position: "relative", background: "#050d24", color: "#fff", minHeight: 700, borderRadius: "0 0 50% 50% / 0 0 70px 70px", overflow: "hidden" }}>
        <img className="heroimg" src="/img/ref-hero.jpg" alt="" style={{ position: "absolute", right: 0, top: 0, height: "100%", width: "74%", objectFit: "cover", objectPosition: "left center", WebkitMaskImage: "linear-gradient(to right,transparent,#000 38%)", maskImage: "linear-gradient(to right,transparent,#000 38%)" }} />
        <div className="fx-dots" aria-hidden="true">{DOTS.map((d, i) => <i key={i} style={{ left: `${d.l}%`, top: `${d.t}%`, width: d.s, height: d.s, animationDelay: `-${d.d}s`, animationDuration: `${d.a}s` }} />)}</div>
        <div className="fx-card c1"><span><Ic d={ICON.cal} s={20} c="#fff" /></span><div><b>رزرو آنلاین ۲۴ ساعته</b><small>هر ساعت از شبانه‌روز</small></div></div>
        <div className="fx-card c2"><span><Ic d={ICON.shield} s={20} c="#fff" /></span><div><b>لغو و تغییر ساده</b><small>طبق قوانین مطب</small></div></div>
        <header className="gk navp" style={{ position: "relative", margin: "20px 48px 0", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div><b style={{ fontSize: 20 }}>{CLINIC.name}</b><div className="ml" style={{ fontSize: 12 }}>Dental Clinic</div></div>
          <nav className="ml navl" style={{ display: "flex", gap: 26, fontSize: 14 }} aria-label="منوی اصلی">
            <a href="#top" style={{ ...link, color: "#fff", borderBottom: "2px solid #2f80ff", paddingBottom: 4 }}>صفحه اصلی</a>
            <a href="#services" style={link}>خدمات</a><a href="#about" style={link}>درباره من</a>
            <a href="#faq" style={link}>سوالات متداول</a><a href="#contact" style={link}>تماس با ما</a>
          </nav>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Link href={panel} style={{ ...link, fontSize: 14 }}>{panelLabel}</Link>
            <Link href="/booking" className="bt" style={{ padding: "10px 22px" }}>رزرو نوبت</Link>
          </div>
        </header>
        <div id="top" className="herotx px" style={{ position: "relative", padding: "56px 48px 110px", maxWidth: 560, marginRight: "auto", display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ color: "#6fb4ff" }}>سلامت لبخند شما، اولویت ماست</div>
          <h1 style={{ margin: 0, fontSize: 56, lineHeight: 1.4, fontWeight: 800 }}>دندانپزشکی مدرن<br /><span style={{ color: "#2f80ff" }}>برای لبخندی ماندگار</span></h1>
          <p className="ml" style={{ margin: 0, lineHeight: 2, fontSize: 16 }}>با جدیدترین روش‌های درمانی و تجهیزات پیشرفته، در کنار شما برای داشتن لبخندی سالم و زیبا.</p>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <Link href="/booking" className="bt" style={{ padding: "15px 30px" }}>رزرو نوبت آنلاین</Link>
            <a href="#services" className="gd" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none", boxSizing: "border-box" }}>مشاهده خدمات</a>
          </div>
        </div>
      </div>

      <div className="fx-marq" aria-hidden="true"><div>{[...services, ...services].map((s, i) => <span key={i}><Ic d={ICON.tooth} s={18} />{s.title}</span>)}</div></div>

      <section id="services" className="px" style={{ padding: "56px 48px 0", scrollMarginTop: 16 }}>
        <div style={{ marginBottom: 6 }}><span className="h2">خدمات ما</span><span className="ln"></span></div>
        <div className="m" style={{ marginBottom: 24 }}>برای رزرو، روی خدمت موردنظر بزنید</div>
        <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 16 }}>
          {services.map((s) => (
            <Link key={s.title} href={s.id ? `/booking?service=${s.id}` : "/booking"} className="gl fx-tilt" style={{ padding: "26px 14px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textDecoration: "none" }}>
              <Ic d={ICON.tooth} />
              <b style={{ color: "#081a45" }}>{s.title}</b>
              {s.description ? <span className="m" style={{ fontSize: 13 }}>{s.description}</span> : null}
              {s.fee ? <span className="m" style={{ fontSize: 13 }}>{money(s.fee)}</span> : null}
            </Link>
          ))}
        </div>
      </section>

      <section className="px" style={{ padding: "40px 48px 0" }}>
        <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
          {[
            [ICON.cal, "رزرو ۲۴ ساعته", "هر زمان که بخواهید ساعت‌های خالی را ببینید و نوبت بگیرید."],
            [ICON.shield, "لغو و تغییر ساده", "طبق قوانین مطب، مستقیم از پنل شخصی خودتان."],
            [ICON.heart, "پرونده و رادیوگرافی", "تشخیص، درمان و تصاویر درمانی‌تان در پنل شما قابل مشاهده است."],
            [ICON.gem, online ? "پرداخت امن آنلاین" : "پرداخت راحت", online ? "هزینه‌ی ویزیت را از درگاه امن پرداخت کنید." : "هزینه‌ی ویزیت را حضوری در مطب پرداخت کنید."],
          ].map(([d, t, x]) => (
            <div key={t} className="gl fx-feat fx-tilt"><span className="fx-ico"><Ic d={d} s={28} /></span><b>{t}</b><span className="m" style={{ fontSize: 13, lineHeight: 1.9 }}>{x}</span></div>
          ))}
        </div>
      </section>

      <section className="gm px" style={{ padding: "40px 48px 0", display: "grid", gridTemplateColumns: "400px 1fr", gap: 24, alignItems: "stretch" }}>
        <div className="gl" style={{ padding: 26, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><b style={{ fontSize: 20 }}>رزرو نوبت آنلاین</b><Ic d={ICON.cal} s={34} /></div>
          {["خدمت موردنظر را انتخاب کنید", "روز و ساعت خالی را از تقویم شمسی بردارید", "ثبت‌نام کنید و نوبت را نهایی کنید"].map((t, i) => (
            <div key={t} style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <b style={{ width: 30, height: 30, borderRadius: "50%", background: "#1e6bff", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{"۱۲۳"[i]}</b><span>{t}</span>
            </div>
          ))}
          <Link href="/booking" className="bt" style={{ width: "100%", marginTop: "auto" }}>مشاهده ساعت‌های خالی</Link>
        </div>
        <div id="about" className="dcard" style={{ position: "relative", background: "#050d24", color: "#fff", borderRadius: 28, overflow: "hidden", minHeight: 440, scrollMarginTop: 16 }}>
          <img className="dimg" src="/img/ref-doctor.jpg" alt="" style={{ position: "absolute", right: 0, bottom: 0, height: "100%", width: "56%", objectFit: "cover", objectPosition: "center top", WebkitMaskImage: "linear-gradient(to left,#000 72%,transparent)", maskImage: "linear-gradient(to left,#000 72%,transparent)" }} />
          <div className="dtx" style={{ position: "relative", maxWidth: "50%", marginRight: "auto", padding: 36, display: "flex", flexDirection: "column", gap: 14 }}>
            <div><span style={{ fontSize: 24, fontWeight: 800 }}>درباره {CLINIC.doctor}</span><span className="ln"></span></div>
            <p className="ml" style={{ margin: 0, lineHeight: 2, fontSize: 14 }}>با تکیه بر تجربه‌ی درمانی و استفاده از تجهیزات روز، خدمات دندانپزشکی را در محیطی آرام و بهداشتی ارائه می‌دهیم.</p>
            <span className="ck"><Ic d={ICON.shield} s={22} /> رعایت کامل بهداشت و استانداردهای پزشکی</span>
            <span className="ck"><Ic d={ICON.gem} s={22} /> تجهیزات پیشرفته</span>
            <span className="ck"><Ic d={ICON.heart} s={22} /> محیط آرام و مدرن</span>
            <span className="ck"><Ic d={ICON.phone} s={22} /> پاسخگویی سریع</span>
          </div>
        </div>
      </section>

      <section id="faq" className="px" style={{ padding: "48px 48px 0", scrollMarginTop: 16 }}>
        <div style={{ marginBottom: 20 }}><span className="h2">سوالات متداول</span><span className="ln"></span></div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {FAQ.map(([q, a]) => (
            <details key={q} className="gl" style={{ padding: "16px 22px" }}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>{q}</summary>
              <p className="m" style={{ margin: "10px 0 0", lineHeight: 2 }}>{a === "PAY" ? payFaq : a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="px" style={{ padding: "40px 48px" }}>
        <div style={{ background: "#050d24", color: "#fff", borderRadius: 28, padding: "32px 44px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <div style={{ width: 76, height: 76, borderRadius: "50%", background: "#ffffff14", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic d={ICON.tooth} c="#6fb4ff" /></div>
            <div><b style={{ fontSize: 22 }}>برای دریافت نوبت همین حالا اقدام کنید</b><div className="ml" style={{ marginTop: 4 }}>سلامت لبخند شما، رسالت ماست</div></div>
          </div>
          <Link href="/booking" className="bt" style={{ padding: "15px 34px" }}>رزرو نوبت آنلاین ←</Link>
        </div>
      </div>
      <footer id="contact" className="px" style={{ background: "#050d24", color: "#b6c8ea", padding: "28px 48px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, fontSize: 14, scrollMarginTop: 16 }}>
        <span>{CLINIC.address || "آدرس مطب: در تنظیمات NEXT_PUBLIC_CLINIC_ADDRESS وارد کنید"}</span>
        <span dir="ltr">{CLINIC.phone ? <a href={`tel:${CLINIC.phone}`} style={link}>{CLINIC.phone}</a> : "تلفن: NEXT_PUBLIC_CLINIC_PHONE"}</span>
        <span style={{ display: "flex", gap: 20 }}><a href="#faq" style={link}>سوالات متداول</a><Link href="/login" style={link}>ورود</Link></span>
      </footer>
    </div>
  );
}
