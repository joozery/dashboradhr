import { requireUser } from "@/lib/auth";
import { baht, bangkokDate, isMonth, thaiMonth } from "@/lib/format";
import { getPayroll } from "@/lib/queries";
import { PrintButton } from "@/components/ui/PrintButton";

export const metadata = { title: "สรุปเงินเดือน (พิมพ์/PDF)" };

/** Print-friendly payroll summary: use the browser's "Save as PDF". */
export default async function PayrollPrintPage({ searchParams }: PageProps<"/payroll/print">) {
  await requireUser();
  const sp = await searchParams;
  const month = typeof sp.month === "string" && isMonth(sp.month) ? sp.month : bangkokDate().slice(0, 7);
  const { rows, closed } = await getPayroll(month);
  const t = rows.reduce((a, r) => ({ earn: a.earn + r.slip.totalEarnings, ded: a.ded + r.slip.totalDeductions, net: a.net + r.slip.net }), { earn: 0, ded: 0, net: 0 });
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: 24, background: "#fff", color: "#000" }}>
      <style>{`@media print { .no-print, aside, nav, header { display: none !important } body { background: #fff } } table { width: 100%; border-collapse: collapse; font-size: 13px } th, td { border-bottom: 1px solid #ccc; padding: 6px 8px; text-align: right } th:nth-child(-n+3), td:nth-child(-n+3) { text-align: left }`}</style>
      <div className="no-print" style={{ marginBottom: 16 }}><PrintButton /></div>
      <h1 style={{ fontSize: 20 }}>สรุปเงินเดือน {thaiMonth(month)}</h1>
      <p style={{ fontSize: 13 }}>Tyre Space · {closed ? `ปิดงวดแล้วเมื่อ ${closed.at.slice(0, 10)}` : "ยังไม่ปิดงวด (ตัวเลขเบื้องต้น)"} · {rows.length} คน</p>
      <table>
        <thead><tr><th>รหัส</th><th>ชื่อ</th><th>สาขา</th><th>รายได้</th><th>รายการหัก</th><th>สุทธิ</th></tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.employeeId}><td>{r.code}</td><td>{r.name}</td><td>{r.branch}</td><td>{baht(r.slip.totalEarnings)}</td><td>{baht(r.slip.totalDeductions)}</td><td>{baht(r.slip.net)}</td></tr>)}
          <tr><td colSpan={3}><strong>รวม</strong></td><td><strong>{baht(t.earn)}</strong></td><td><strong>{baht(t.ded)}</strong></td><td><strong>{baht(t.net)}</strong></td></tr>
        </tbody>
      </table>
    </main>
  );
}
