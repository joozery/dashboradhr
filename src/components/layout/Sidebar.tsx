import { SidebarNav } from "./SidebarNav";
import s from "./Sidebar.module.css";

export function Sidebar({ pending, isExecutive }: { pending: Record<string, number>; isExecutive: boolean }) {
  return (
    <aside className={s.sidebar}>
      <div className={s.brand}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/tyre-space-logo-inverse.svg" alt="Tyre Space" width={160} height={45} className={s.logoFull} />
        <span className={s.logoMark} role="img" aria-label="Tyre Space">TS</span>
        <span className={s.product}>HR Dashboard</span>
      </div>
      <SidebarNav pending={pending} isExecutive={isExecutive} />
    </aside>
  );
}
