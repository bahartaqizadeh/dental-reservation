"use client";
// جلوه‌های بصری: نوار پیشرفت اسکرول، نمایش تدریجی کارت‌ها، نور دنبال‌کننده‌ی ماوس در هیرو، کج‌شدن سه‌بعدی کارت‌ها،
// نوار ناوبری شیشه‌ای هنگام اسکرول، کنفتی بعد از رزرو/پرداخت موفق و دکمه‌ی شناور رزرو (موبایل)
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CLINIC } from "@/lib/clinic";

const COLORS = ["#1e6bff", "#2f80ff", "#6fb4ff", "#7fe7ff", "#f5b301", "#ffffff"];
function confetti() {
  const box = document.createElement("div"); box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i"); c.className = "fx-cf";
    c.style.cssText = `left:${Math.random() * 100}%;background:${COLORS[i % COLORS.length]};--dx:${(Math.random() - 0.5) * 240}px;animation-delay:${Math.random() * 0.6}s;animation-duration:${2.4 + Math.random() * 1.6}s`;
    box.appendChild(c);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4800);
}

export default function FX() {
  const path = usePathname();
  const [nav, setNav] = useState(false);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bar = document.getElementById("fx-bar");
    const onScroll = () => {
      const h = document.documentElement;
      if (bar) bar.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`;
      setNav(h.scrollTop > 520);
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    let io;
    if (!reduce && "IntersectionObserver" in window) {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
      // فقط عناصر پایین‌تر از صفحه‌ی اول مخفی می‌شوند تا چشمک نزنند
      document.querySelectorAll(".gl,.gk,.dcard,.g3>*,.g4>*,.g5>*").forEach((el, i) => {
        if (el.getBoundingClientRect().top > innerHeight * 0.92) { el.classList.add("rv"); el.style.transitionDelay = `${(i % 5) * 70}ms`; io.observe(el); }
      });
    }
    const hero = document.querySelector(".hero");
    const mm = (e) => { const r = hero.getBoundingClientRect(); hero.style.setProperty("--mx", `${e.clientX - r.left}px`); hero.style.setProperty("--my", `${e.clientY - r.top}px`); };
    if (hero && !reduce) hero.addEventListener("mousemove", mm);
    const tilt = (e) => {
      const el = e.target.closest?.(".fx-tilt"); if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
      el.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 12}deg`);
    };
    if (!reduce) document.addEventListener("pointermove", tilt, { passive: true });
    if (!reduce && path === "/dashboard") {
      const q = new URLSearchParams(location.search);
      if (q.get("pay") === "ok" || q.get("booked") === "1") confetti();
    }
    return () => { removeEventListener("scroll", onScroll); io?.disconnect(); hero?.removeEventListener("mousemove", mm); document.removeEventListener("pointermove", tilt); };
  }, [path]);
  return (<>
    <div id="fx-bar" aria-hidden="true" />
    {path === "/" && (
      <div className={"fx-nav" + (nav ? " on" : "")} aria-hidden={!nav}>
        <b>{CLINIC.name}</b>
        <a href="#services" tabIndex={nav ? 0 : -1}>خدمات</a><a href="#faq" tabIndex={nav ? 0 : -1}>سوالات متداول</a>
        <Link href="/booking" className="bt" tabIndex={nav ? 0 : -1} style={{ padding: "8px 20px", minHeight: 38 }}>رزرو نوبت</Link>
      </div>
    )}
    {path === "/" && <Link href="/booking" className="fx-fab">رزرو نوبت</Link>}
  </>);
}
