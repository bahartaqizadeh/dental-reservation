import Link from "next/link";
export const metadata = { title: "صفحه پیدا نشد" };
export default function NotFound() {
  return (<div className="wrap" style={{ textAlign: "center" }}><h2>۴۰۴ | صفحه پیدا نشد</h2><p>آدرس را بررسی کنید یا به صفحه اصلی برگردید.</p><Link href="/" style={{ color: "#0e7c86" }}>بازگشت به صفحه اصلی</Link></div>);
}
