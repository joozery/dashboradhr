import Link from "next/link";
import { CalendarCheck, LayoutDashboard, Users } from "lucide-react";
import { logout } from "../login/actions";
import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/config";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">TYRE <span>SPACE</span> HR</div>
        <nav className="nav">
          <Link href="/"><LayoutDashboard size={18} />ภาพรวม</Link>
          <Link href="/employees"><Users size={18} />พนักงาน</Link>
          <Link href="/attendance"><CalendarCheck size={18} />การลงเวลา</Link>
        </nav>
        <div className="me">
          {user.name}
          <small>{ROLE_LABEL[user.role]}</small>
          <form action={logout}><button className="ghost">ออกจากระบบ</button></form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
