import { LogOut } from "lucide-react";
import { logout } from "@/app/login/actions";
import { ROLE_LABEL } from "@/lib/config";
import type { CurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/Avatar";
import { SidebarNav } from "./SidebarNav";
import s from "./Sidebar.module.css";

export function Sidebar({ user }: { user: CurrentUser }) {
  return (
    <aside className={s.sidebar}>
      <div className={s.brand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/tyre-space-logo-inverse.svg" alt="Tyre Space" width={160} height={45} />
        <span className={s.product}>HR Dashboard</span>
      </div>
      <SidebarNav />
      <div className={s.user}>
        <Avatar name={user.name} size="sm" />
        <div className={s.userText}>
          <p className={s.userName}>{user.name}</p>
          <p className={s.userRole}>{ROLE_LABEL[user.role]}</p>
        </div>
        <form action={logout}>
          <button className={s.logout} aria-label="ออกจากระบบ" title="ออกจากระบบ"><LogOut size={18} /></button>
        </form>
      </div>
    </aside>
  );
}
