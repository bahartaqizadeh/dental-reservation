import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import MyAppointments from "@/components/MyAppointments";
export const metadata = { title: "پنل من" };
export default async function Dashboard() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "patient") redirect("/doctor");
  return <MyAppointments name={s.name} />;
}
