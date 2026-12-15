import { getSession } from "@/lib/auth";
const titles = { patient: "پنل بیمار", doctor: "پنل پزشک", secretary: "پنل منشی", admin: "پنل مدیر" };
export default async function Dashboard() {
  const s = await getSession();
  return (
    <div className="wrap">
      <h2>{titles[s.role]}</h2>
      <p>سلام {s.name} 👋</p>
      <p>بخش‌های این پنل در فازهای بعدی ساخته می‌شوند.</p>
    </div>
  );
}
