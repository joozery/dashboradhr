"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { baht, thaiMonth } from "@/lib/format";
import type { PayrollRow } from "@/lib/queries";
import s from "./PayslipDialog.module.css";

const Lines = ({ items }: { items: { label: string; amount: number }[] }) => (
  <ul className={s.lines}>
    {items.map((i) => <li key={i.label} className={i.amount === 0 ? s.zero : undefined}><span>{i.label}</span><span className="num">{baht(i.amount)}</span></li>)}
  </ul>
);

export function PayslipDialog({ row, month }: { row: PayrollRow; month: string }) {
  const [open, setOpen] = useState(false);
  const { slip } = row;
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>ดูสลิป</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`สลิปเงินเดือน ${thaiMonth(month)}`}>
        <p className={s.who}><strong>{row.name}</strong><span className="muted"> · {row.code} · {row.branch}</span></p>
        <div className={s.cols}>
          <div><h3 className={s.h}>รายได้</h3><Lines items={slip.earnings} /><p className={s.total}><span>รวมรายได้</span><span className="num">{baht(slip.totalEarnings)}</span></p></div>
          <div><h3 className={s.h}>รายการหัก</h3><Lines items={slip.deductions} /><p className={s.total}><span>รวมรายการหัก</span><span className="num">{baht(slip.totalDeductions)}</span></p></div>
        </div>
        <p className={s.net}><span>รับสุทธิ</span><span className="num">฿{baht(slip.net)}</span></p>
        {row.adjustment?.note && <p className={`${s.note} muted`}>หมายเหตุ: {row.adjustment.note}</p>}
        {row.leaveDays > 0 && <p className={`${s.note} muted`}>ลา (อนุมัติแล้ว) {row.leaveDays} วัน ไม่ถูกหักเงิน</p>}
      </Modal>
    </>
  );
}
