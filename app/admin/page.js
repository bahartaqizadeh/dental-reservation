import { redirect } from "next/navigation";
import { getSession, DOCTOR } from "@/lib/auth";
import Admin from "@/components/AdminDashboard";
export const metadata = { title: "پنل مدیریت" };
export default async function Page() {
  const s = await getSession();
  if (!s || !DOCTOR.includes(s.role)) redirect("/admin/login");
  return <Admin name={s.name} />;
}
