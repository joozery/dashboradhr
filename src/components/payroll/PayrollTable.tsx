import { EmptyState } from "@/components/ui/EmptyState";
import { Table } from "@/components/ui/Table";
import { baht } from "@/lib/format";
import { payrollTotals, type PayrollRow } from "@/lib/queries";
import { AdjustDialog } from "./AdjustDialog";
import { PayslipDialog } from "./PayslipDialog";
import s from "./PayrollTable.module.css";

export function PayrollTable({ rows, month, canEdit }: { rows: PayrollRow[]; month: string; canEdit: boolean }) {
  if (rows.length === 0) return <EmptyState title="ไม่มีพนักงานในงวดนี้" />;
  const t = payrollTotals(rows);
  return (
    <>
      <Table>
        <thead>
          <tr>
            <th>พนักงาน</th><th className="num">ค่าคอมมิชชั่น</th><th className="num">เงินเดือน</th><th className="num">เบี้ยขยัน</th><th className="num">ประกันสังคม</th>
            <th className="num">เบิกล่วงหน้า</th><th className="num">หักขาด</th><th className="num">หักมาสาย</th><th className="num">จ่ายสุทธิ</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.employeeId}>
              <td>
                <div className={s.name}>{r.name}</div>
                <div className={s.sub}>{r.code} · {r.branch}{r.adjustment?.note ? " · มีหมายเหตุ" : ""}</div>
              </td>
              <td className="num" data-label="ค่าคอมมิชชั่น">{r.slip.earnings.find((x) => x.label === "ค่าคอมมิชชั่น")?.amount ? baht(r.slip.earnings.find((x) => x.label === "ค่าคอมมิชชั่น")!.amount) : ""}</td>
              <td className="num" data-label="เงินเดือน">{baht(r.slip.earnings.find((x) => x.label === "เงินเดือน")?.amount ?? 0)}</td>
              <td className="num" data-label="เบี้ยขยัน">{baht(r.slip.earnings.find((x) => x.label === "เบี้ยขยัน")?.amount ?? 0)}</td>
              <td className={`num ${s.minus}`} data-label="ประกันสังคม">{baht(r.slip.sso)}</td>
              <td className={`num ${s.minus}`} data-label="เบิกล่วงหน้า">{baht(r.slip.deductions.find((d) => d.label.startsWith("หักเบิก"))?.amount ?? 0)}</td>
              <td className={`num ${s.minus}`} data-label={`หักขาด (${r.absentDays} วัน)`}>{baht(r.slip.absentDeduction)}</td>
              <td className={`num ${s.minus}`} data-label="หักมาสาย">{baht(r.slip.deductions.find((d) => d.label.startsWith("หักมาสาย"))?.amount ?? 0)}</td>
              <td className={`num ${s.net}`} data-label="จ่ายสุทธิ">฿{baht(r.slip.net)}</td>
              <td>
                <div className={s.actions}>
                  <PayslipDialog row={r} month={month} />
                  {canEdit && <AdjustDialog row={r} month={month} />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className={s.footer}>
        รวม {rows.length} คน · เบี้ยขยัน ฿{baht(t.diligence)} · รายได้รวมก่อนหัก ฿{baht(t.earnings)} · ประกันสังคม ฿{baht(t.sso)} · เบิกล่วงหน้า ฿{baht(t.advances)} · <strong>จ่ายสุทธิ ฿{baht(t.net)}</strong>
      </p>
    </>
  );
}
