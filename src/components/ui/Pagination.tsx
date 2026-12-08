import Link from "next/link";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { pageCount } from "@/lib/paging";
import s from "./Pagination.module.css";

/** Link-based pager (server component). `params` are the other filters to keep in the URL. */
export function Pagination({ basePath, params, page, total, size }: { basePath: string; params: Record<string, string | undefined>; page: number; total: number; size: number }) {
  const last = pageCount(total, size);
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const str = q.toString();
    return (str ? `${basePath}?${str}` : basePath) as Route;
  };
  // A stale/guessed page number past the end would show an empty table: send them to the last page instead.
  if (page > last) redirect(href(last));
  if (total <= size) return null;
  const current = page;
  const nums = new Set([1, last, current - 1, current, current + 1]);
  const list = [...nums].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  const from = (current - 1) * size + 1;
  const to = Math.min(total, current * size);
  return (
    <nav className={s.nav} aria-label="แบ่งหน้า">
      <span>แสดง {from.toLocaleString("th-TH")}–{to.toLocaleString("th-TH")} จาก {total.toLocaleString("th-TH")} รายการ</span>
      <div className={s.pages}>
        {current > 1 ? <Link href={href(current - 1)} aria-label="หน้าก่อนหน้า">ก่อนหน้า</Link> : <span className={s.off}>ก่อนหน้า</span>}
        {list.map((n, i) => (
          <span key={n} style={{ display: "contents" }}>
            {i > 0 && n - list[i - 1] > 1 && <span className={s.gap}>…</span>}
            <Link href={href(n)} className={n === current ? s.current : undefined} aria-current={n === current ? "page" : undefined}>{n}</Link>
          </span>
        ))}
        {current < last ? <Link href={href(current + 1)} aria-label="หน้าถัดไป">ถัดไป</Link> : <span className={s.off}>ถัดไป</span>}
      </div>
    </nav>
  );
}
