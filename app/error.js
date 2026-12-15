"use client";
export default function Error({ reset }) {
  return (<div className="wrap" style={{ textAlign: "center" }}><h2>مشکلی پیش آمد</h2><p>لطفاً دوباره تلاش کنید.</p><button onClick={reset}>تلاش مجدد</button></div>);
}
