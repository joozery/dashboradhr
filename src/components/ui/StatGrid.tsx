import type { ReactNode } from "react";
import s from "./StatGrid.module.css";

/** 2 columns by default, 4 at >=1200px, 1 on very small phones. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <div className={s.grid}>{children}</div>;
}
