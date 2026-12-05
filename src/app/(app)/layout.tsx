import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { requireUser } from "@/lib/auth";
import { getPendingLeaveCount, getPendingRequestCount } from "@/lib/queries";
import s from "./shell.module.css";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, leave, requests] = await Promise.all([requireUser(), getPendingLeaveCount(), getPendingRequestCount()]);
  return (
    <div className={s.shell}>
      <Sidebar pending={{ "/leave": leave, "/requests": requests }} />
      <div className={s.column}>
        <Header user={user} />
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}
