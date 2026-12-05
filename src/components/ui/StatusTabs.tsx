import type { LeaveStatus } from "@/lib/config";
import { Tabs } from "./Tabs";

type Counts = { all: number; pending: number; approved: number; rejected: number };
const TABS: { key: LeaveStatus | "all"; label: string }[] = [
  { key: "all", label: "ทั้งหมด" },
  { key: "pending", label: "รออนุมัติ" },
  { key: "approved", label: "อนุมัติแล้ว" },
  { key: "rejected", label: "ไม่อนุมัติ" },
];

/** Pending/approved/rejected tabs. `keep` carries the other filters over in the URL. */
export function StatusTabs({ basePath, active, counts, keep }: { basePath: string; active: LeaveStatus | "all"; counts: Counts; keep: Record<string, string | undefined> }) {
  const href = (key: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) p.set(k, v);
    if (key !== "all") p.set("status", key);
    const q = p.toString();
    return q ? `${basePath}?${q}` : basePath;
  };
  return <Tabs label="สถานะ" active={active} items={TABS.map((t) => ({ ...t, count: counts[t.key], href: href(t.key) }))} />;
}
