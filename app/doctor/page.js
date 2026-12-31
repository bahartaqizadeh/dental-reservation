import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import DoctorClient from "@/components/DoctorClient";
export const metadata = { title: "پنل پزشک" };
export default async function Doctor() {
  const s = await getSession();
  if (!s || s.role === "patient") redirect("/admin/login");
  return <DoctorClient name={s.name} role={s.role} />;
}
