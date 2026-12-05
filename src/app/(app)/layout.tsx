import { Sidebar } from "@/components/layout/Sidebar";
import { requireUser } from "@/lib/auth";
import s from "./shell.module.css";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className={s.shell}>
      <Sidebar user={user} />
      <main className={s.main}>{children}</main>
    </div>
  );
}
