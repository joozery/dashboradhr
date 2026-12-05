import type { ReactNode } from "react";
import s from "./DescriptionList.module.css";

export function DescriptionList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className={s.list}>
      {items.map(({ label, value }) => (
        <div key={label} className={s.row}>
          <dt>{label}</dt>
          <dd>{value || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
