import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/AppShell";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { requireUser } from "@/lib/auth";
import { SIDEBAR_COOKIE } from "@/lib/config";
import { getPendingLeaveCount, getPendingRequestCount, getPendingTaskCount } from "@/lib/queries";
import s from "./shell.module.css";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, leave, requests, tasks, jar] = await Promise.all([requireUser(), getPendingLeaveCount(), getPendingRequestCount(), getPendingTaskCount(), cookies()]);
  return (
    <AppShell initialCollapsed={jar.get(SIDEBAR_COOKIE)?.value === "collapsed"}>
      <Sidebar pending={{ "/leave": leave, "/requests": requests, "/tasks": tasks }} isExecutive={user.role === "executive"} />
      <div className={s.column}>
        <Header user={user} />
        <main className={s.main}>{children}</main>
      </div>
    </AppShell>
  );
}
