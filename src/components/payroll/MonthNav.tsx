import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { bangkokDate, thaiMonth } from "@/lib/format";
import s from "./MonthNav.module.css";

const shift = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export function MonthNav({ month, basePath = "/payroll" }: { month: string; basePath?: string }) {
  const current = bangkokDate().slice(0, 7);
  return (
    <div className={s.nav}>
      <ButtonLink href={`${basePath}?month=${shift(month, -1)}`} variant="secondary" size="sm" aria-label="เดือนก่อนหน้า"><ChevronLeft size={16} /></ButtonLink>
      <span className={s.label}>{thaiMonth(month)}</span>
      {month < current ? <ButtonLink href={`${basePath}?month=${shift(month, 1)}`} variant="secondary" size="sm" aria-label="เดือนถัดไป"><ChevronRight size={16} /></ButtonLink> : <span className={s.spacer} />}
      {month !== current && <ButtonLink href={basePath} variant="ghost" size="sm">เดือนนี้</ButtonLink>}
    </div>
  );
}
