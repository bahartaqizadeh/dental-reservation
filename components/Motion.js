"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function Motion() {
  const p = usePathname();
  if (p.startsWith("/admin") || p.startsWith("/doctor")) return null;
  return (<>
    <svg className="tooth" viewBox="0 0 100 100" aria-hidden="true">
      <path fill="#fff" stroke="#0b5cff" strokeWidth="2" d="M30 15c10-5 14 4 20 4s10-9 20-4c14 7 10 27 5 37-4 9-3 35-12 35-7 0-5-24-13-24s-6 24-13 24c-9 0-8-26-12-35-5-10-9-30 5-37z"/>
      <ellipse cx="50" cy="52" rx="47" ry="15" fill="none" stroke="#1673ff" strokeWidth="3" transform="rotate(-14 50 52)"/>
    </svg>
    <nav className="bnav">{[["/", "خانه"], ["/booking", "رزرو نوبت"], ["/dashboard", "نوبت‌های من"]].map(([h, t]) =>
      <Link key={h} href={h} aria-current={p === h ? "page" : undefined}>{t}</Link>)}</nav>
  </>);
}
