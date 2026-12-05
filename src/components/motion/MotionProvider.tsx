"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Honours the OS "reduce motion" setting: transform/layout animations are skipped for those users. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
