"use client";

import { useRouter } from "next/navigation";
import { DatePicker } from "@/components/ui/DatePicker";
import s from "./DateNav.module.css";

/** Picks a day and goes straight there (no "ดู" button). `base` is the URL with the other filters already in it. */
export function DateJump({ date, today, keep }: { date: string; today: string; keep: Record<string, string | undefined> }) {
  const router = useRouter();
  const go = (d: string) => {
    if (!d) return;
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) p.set(k, v);
    if (d !== today) p.set("date", d);
    const q = p.toString();
    router.push(q ? `/attendance?${q}` : "/attendance");
  };
  return <DatePicker value={date} required onChange={(e) => go(e.target.value)} aria-label="เลือกวันที่" className={s.picker} />;
}
