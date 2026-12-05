import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { requireUser } from "@/lib/auth";
import { getPendingLeaveCount } from "@/lib/queries";
import s from "./shell.module.css";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, pendingLeaves] = await Promise.all([requireUser(), getPendingLeaveCount()]);
  return (
    <div className={s.shell}>
      <Sidebar pendingLeaves={pendingLeaves} />
      <div className={s.column}>
        <Header user={user} />
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}
