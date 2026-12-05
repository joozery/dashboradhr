"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const PATTERN = /^(\D*?)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/;

/**
 * Counts a number up on mount. Accepts already-formatted text such as "฿112,000", "4/5" or "6":
 * only the first number is animated, prefix and suffix stay as they are. Anything else is shown as is.
 */
export function CountUp({ value, duration = 0.9 }: { value: string | number; duration?: number }) {
  const text = String(value);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const m = PATTERN.exec(text);
    if (!m || reduce) { setShown(text); return; }
    const [, prefix, digits, suffix] = m;
    const target = parseFloat(digits.replace(/,/g, ""));
    const decimals = digits.split(".")[1]?.length ?? 0;
    const grouping = digits.includes(",");
    const format = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouping });
    const controls = animate(0, target, { duration, ease: "easeOut", onUpdate: (v) => setShown(`${prefix}${format(v)}${suffix}`), onComplete: () => setShown(text) });
    return () => controls.stop();
  }, [text, duration, reduce]);

  // Server HTML is invisible until hydration, so the count never flashes the final number before it starts from 0.
  return <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>{shown}</motion.span>;
}
