import { SidebarNav } from "./SidebarNav";
import s from "./Sidebar.module.css";

export function Sidebar({ pendingLeaves }: { pendingLeaves: number }) {
  return (
    <aside className={s.sidebar}>
      <div className={s.brand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/tyre-space-logo-inverse.svg" alt="Tyre Space" width={160} height={45} />
        <span className={s.product}>HR Dashboard</span>
      </div>
      <SidebarNav pendingLeaves={pendingLeaves} />
    </aside>
  );
}
