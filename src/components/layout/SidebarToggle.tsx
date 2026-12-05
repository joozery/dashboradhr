"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useSidebar } from "./AppShell";
import s from "./Header.module.css";

export function SidebarToggle() {
  const { collapsed, toggle } = useSidebar();
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const label = collapsed ? "ขยายเมนู" : "ย่อเมนู";
  return (
    <button type="button" className={s.toggle} onClick={toggle} aria-label={label} aria-pressed={collapsed} title={`${label} (Ctrl+B)`}>
      <Icon size={20} />
    </button>
  );
}
