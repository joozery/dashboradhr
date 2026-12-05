import type { LucideIcon } from "lucide-react";
import { CountUp } from "@/components/motion/CountUp";
import { cx } from "@/lib/cx";
import s from "./StatCard.module.css";

export function StatCard({ label, value, hint, icon: Icon, tone = "neutral" }: { label: string; value: string | number; hint?: string; icon: LucideIcon; tone?: "neutral" | "brand" | "success" | "warning" | "danger" }) {
  return (
    <div className={s.card}>
      <div className={s.inner}>
        <div className={cx(s.icon, s[tone])}><Icon size={20} strokeWidth={2} /></div>
        <div className={s.text}>
          <p className={s.label}>{label}</p>
          <p className={s.value}><CountUp value={value} /></p>
          {hint && <p className={s.hint}>{hint}</p>}
        </div>
      </div>
    </div>
  );
}
