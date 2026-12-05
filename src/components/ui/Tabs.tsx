import Link from "next/link";
import { cx } from "@/lib/cx";
import s from "./Tabs.module.css";

export type TabItem = { key: string; label: string; count?: number; href: string };

/** Segmented tabs rendered as plain links, so the selected filter lives in the URL. */
export function Tabs({ items, active, label }: { items: TabItem[]; active: string; label: string }) {
  return (
    <nav className={s.tabs} aria-label={label}>
      {items.map((t) => (
        <Link key={t.key} href={t.href} className={cx(s.tab, active === t.key && s.active)} aria-current={active === t.key ? "page" : undefined}>
          {t.label}{t.count !== undefined && <span className={s.n}>{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
