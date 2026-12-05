import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import s from "./AttendanceToday.module.css";

type Summary = { onTime: number; late: number; missing: number; dayOff: number; leave: number };

export function AttendanceToday({ summary, working }: { summary: Summary; working: number }) {
  const legend = [
    { label: "ตรงเวลา", value: summary.onTime, color: "#22c55e" },
    { label: "สาย", value: summary.late, color: "#f59e0b" },
    { label: "ยังไม่ลงเวลา", value: summary.missing, color: "#ef4444" },
  ];
  return (
    <Card title="การลงเวลาวันนี้" description={`พนักงานที่ต้องทำงานวันนี้ ${working} คน (ไม่นับวันหยุด ${summary.dayOff} คน, ลา ${summary.leave} คน)`}>
      <ProgressBar
        total={working}
        label="สัดส่วนการลงเวลา"
        segments={[{ value: summary.onTime, tone: "success" }, { value: summary.late, tone: "warning" }, { value: summary.missing, tone: "danger" }]}
      />
      <ul className={s.legend}>
        {legend.map((l) => (
          <li key={l.label}>
            <span className={s.dot} style={{ background: l.color }} />
            <span className="muted">{l.label}</span>
            <strong>{l.value}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}
