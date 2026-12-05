import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import s from "./Card.module.css";

export function Card({ title, description, action, children, className }: { title?: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx(s.card, className)}>
      {(title || action) && (
        <header className={s.header}>
          <div>
            {title && <h2 className={s.title}>{title}</h2>}
            {description && <p className={s.desc}>{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
