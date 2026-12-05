"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveAdjustment, type AdjustState } from "@/app/(app)/payroll/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import type { PayrollRow } from "@/lib/queries";
import s from "@/components/leave/LeaveForm.module.css";

const initial: AdjustState = { error: "", saved: 0 };

export function AdjustDialog({ row, month }: { row: PayrollRow; month: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(saveAdjustment, initial);
  const notified = useRef(0);
  useEffect(() => {
    if (state.saved && state.saved !== notified.current) {
      notified.current = state.saved;
      setOpen(false);
    }
  }, [state.saved]);

  const a = row.adjustment;
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>ปรับปรุง</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`ปรับปรุงรายการ · ${row.name}`}>
        <form action={action} className={s.form}>
          <input type="hidden" name="month" value={month} />
          <input type="hidden" name="employee" value={row.employeeId} />
          <Field label="ค่าคอมมิชชั่น (บาท)"><Input type="number" name="commission" min={0} step="0.01" defaultValue={a?.commission ?? 0} /></Field>
          <Field label="วันขาดงาน (เว้นว่าง = อัตโนมัติ)"><Input type="number" name="absentDays" min={0} max={31} step={1} defaultValue={a?.absentDays ?? ""} placeholder={`อัตโนมัติ: ${row.autoAbsentDays}`} /></Field>
          <Field label="รายได้อื่นๆ (บาท)"><Input type="number" name="otherEarnings" min={0} step="0.01" defaultValue={a?.otherEarnings ?? 0} /></Field>
          <Field label="หักอื่นๆ (บาท)"><Input type="number" name="otherDeductions" min={0} step="0.01" defaultValue={a?.otherDeductions ?? 0} /></Field>
          <Field label="หมายเหตุ" className={s.full}><Input name="note" maxLength={300} defaultValue={a?.note ?? ""} /></Field>
          <div className={`${s.full} ${s.footer}`}>
            {state.error && <p className={s.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
