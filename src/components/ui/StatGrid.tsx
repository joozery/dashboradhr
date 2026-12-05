"use client";

import type { ReactNode } from "react";
import { Stagger } from "@/components/motion/Stagger";
import s from "./StatGrid.module.css";

/** 2 columns by default, 4 at >=1200px, 1 on very small phones. Cards animate in one after another. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <Stagger className={s.grid} cellClassName={s.cell}>{children}</Stagger>;
}
