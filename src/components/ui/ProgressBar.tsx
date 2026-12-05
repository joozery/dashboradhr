import { GrowIn } from "@/components/motion/GrowIn";
import { cx } from "@/lib/cx";
import s from "./ProgressBar.module.css";

export type Segment = { value: number; tone: "success" | "warning" | "danger" | "brand" };

/** Stacked bar: each segment is a share of `total`. */
export function ProgressBar({ total, segments, label }: { total: number; segments: Segment[]; label: string }) {
  return (
    <div className={s.track} role="img" aria-label={label}>
      {segments.map((seg, i) => (
        <GrowIn key={i} axis="x" delay={0.15 + i * 0.08} className={cx(s.seg, s[seg.tone])} style={{ width: `${total ? (seg.value / total) * 100 : 0}%` }} />
      ))}
    </div>
  );
}
