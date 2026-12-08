import { CalendarDays } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import type { CurrentUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/config";
import { bangkokDate, thaiDate } from "@/lib/format";
import { Breadcrumb } from "./Breadcrumb";
import { LogoutButton } from "./LogoutButton";
import { SidebarToggle } from "./SidebarToggle";
import s from "./Header.module.css";

export function Header({ user }: { user: CurrentUser }) {
  return (
    <header className={s.header}>
      <div className={s.left}>
        <SidebarToggle />
        <Breadcrumb />
      </div>
      <div className={s.right}>
        <span className={s.date}><CalendarDays size={16} />{thaiDate(bangkokDate())}</span>
        <Badge tone={user.role === "hr" ? "info" : "warning"}>{ROLE_LABEL[user.role]}</Badge>
        <div className={s.user}>
          <Avatar name={user.name} size="sm" />
          <span className={s.userName}>{user.name}</span>
        </div>
        <LogoutButton />
      </div>
    </header>
  );
}
