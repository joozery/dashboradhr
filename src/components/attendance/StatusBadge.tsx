import { Badge } from "@/components/ui/Badge";
import type { AttendanceStatus } from "@/lib/queries";

const map = {
  "on-time": { tone: "success", label: "ตรงเวลา" },
  late: { tone: "warning", label: "สาย" },
  missing: { tone: "danger", label: "ไม่พบการลงเวลา" },
  "day-off": { tone: "neutral", label: "วันหยุด" },
  leave: { tone: "info", label: "ลา" },
} as const;

export function StatusBadge({ status }: { status: AttendanceStatus }) {
  return <Badge tone={map[status].tone}>{map[status].label}</Badge>;
}
