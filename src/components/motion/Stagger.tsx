"use client";

import { motion, type Variants } from "framer-motion";
import { Children, type ReactNode } from "react";
import { EASE_OUT } from "./easing";

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } } };

/** Children enter one after another. Each child is wrapped in a cell that stretches to the row height. */
export function Stagger({ children, className, cellClassName }: { children: ReactNode; className?: string; cellClassName?: string }) {
  return (
    <motion.div className={className} variants={container} initial="hidden" animate="show">
      {Children.map(children, (child) => <motion.div className={cellClassName} variants={item}>{child}</motion.div>)}
    </motion.div>
  );
}
