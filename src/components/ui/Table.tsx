import type { ReactNode } from "react";
import s from "./Table.module.css";

/**
 * Responsive by container width: <=960px tighter cells and `data-priority="low"` columns hide; <=640px it becomes a card list.
 * Give each non-first <td> a `data-label` (shown as the row label in card mode);
 * add `data-stack="hide"` to cells that should disappear in card mode.
 */
export function Table({ children }: { children: ReactNode }) {
  return (
    <div className={s.outer}>
      <div className={s.wrap}>
        <table className={s.table}>{children}</table>
      </div>
    </div>
  );
}
