import type { ReactNode } from "react";
import s from "./SectionHeader.module.css";

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className={s.head}>
      <div>
        <h2 className={s.title}>{title}</h2>
        {description && <p className={s.desc}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
