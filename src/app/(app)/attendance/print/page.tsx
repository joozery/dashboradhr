import { requireUser } from "@/lib/auth";
import { bangkokDate, isMonth, thaiMonth } from "@/lib/format";
import { getMonthlyAttendanceReport } from "@/lib/queries";
import { PrintButton } from "@/components/ui/PrintButton";

export const metadata = { title: "สรุปการลงเวลา (พิมพ์/PDF)" };

export default async function AttendancePrintPage({ searchParams }: PageProps<"/attendance/print">) {
  await requireUser();
  const sp = await searchParams;
  const month = typeof sp.month === "string" && isMonth(sp.month) ? sp.month : bangkokDate().slice(0, 7);
  const rows = await getMonthlyAttendanceReport(month);
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 24, background: "#fff", color: "#000" }}>
      <style>{`@media print { .no-print, aside, nav, header { display: none !important } body { background: #fff } } table { width: 100%; border-collapse: collapse; font-size: 13px } th, td { border-bottom: 1px solid #ccc; padding: 6px 8px; text-align: right } th:nth-child(-n+3), td:nth-child(-n+3) { text-align: left }`}</style>
      <div className="no-print" style={{ marginBottom: 16 }}><PrintButton /></div>
      <h1 style={{ fontSize: 20 }}>สรุปการลงเวลา {thaiMonth(month)}</h1>
      <table>
        <thead><tr><th>รหัส</th><th>ชื่อ</th><th>สาขา</th><th>วันทำงาน</th><th>สาย (ครั้ง)</th><th>สายรวม (นาที)</th><th>ขาด (วัน)</th><th>ลา (วัน)</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.employee._id}><td>{r.employee.code}</td><td>{r.employee.firstName} {r.employee.lastName}</td><td>{r.branch?.name}</td><td>{r.worked}</td><td>{r.late}</td><td>{r.lateMinutes}</td><td>{r.absent}</td><td>{r.leave}</td></tr>)}</tbody>
      </table>
    </main>
  );
}
