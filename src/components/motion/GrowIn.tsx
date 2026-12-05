"use client";

import { motion } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";
import { EASE_OUT } from "./easing";

/** A bar that grows from its base: up from the bottom (`y`) or out from the left (`x`). */
export function GrowIn({ axis = "y", delay = 0, className, style, children }: { axis?: "x" | "y"; delay?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const from = axis === "y" ? { scaleY: 0 } : { scaleX: 0 };
  const to = axis === "y" ? { scaleY: 1 } : { scaleX: 1 };
  return (
    <motion.span
      className={className}
      style={{ ...style, transformOrigin: axis === "y" ? "50% 100%" : "0% 50%" }}
      initial={from}
      animate={to}
      transition={{ duration: 0.7, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.span>
  );
}
