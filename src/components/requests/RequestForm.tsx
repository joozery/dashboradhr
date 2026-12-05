"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createRequest, type CreateRequestState } from "@/app/(app)/requests/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { CERT_KINDS, REQUEST_KINDS, type RequestKind } from "@/lib/config";
import s from "@/components/leave/LeaveForm.module.css";

const initial: CreateRequestState = { error: "", saved: 0 };

export function RequestForm({ employees, onSaved }: { employees: { id: string; label: string }[]; onSaved?: () => void }) {
  const [state, action, pending] = useActionState(createRequest, initial);
  const [kind, setKind] = useState<RequestKind>("advance");
  const notified = useRef(0);
  useEffect(() => {
    if (state.saved && state.saved !== notified.current) {
      notified.current = state.saved;
      onSaved?.();
    }
  }, [state.saved, onSaved]);

  return (
    <form action={action} className={s.form}>
      <Field label="พนักงาน" className={s.full}>
        <Select name="employee" required defaultValue="">
          <option value="" disabled>เลือกพนักงาน</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </Select>
      </Field>
      <Field label="ประเภทคำขอ" className={s.full}>
        <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as RequestKind)}>
          {Object.entries(REQUEST_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Select>
      </Field>
      {kind === "advance" && (
        <>
          <Field label="จำนวนเงิน (บาท)"><Input type="number" name="amount" min={1} step={1} required /></Field>
          <Field label="เหตุผล"><Input name="note" maxLength={300} placeholder="เช่น ค่ารักษาพยาบาล" /></Field>
        </>
      )}
      {kind === "slip" && <Field label="เดือนของสลิป" className={s.full}><Input type="month" name="month" required /></Field>}
      {kind === "certificate" && (
        <>
          <Field label="ชนิดหนังสือ"><Select name="certKind">{Object.entries(CERT_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select></Field>
          <Field label="วัตถุประสงค์"><Input name="purpose" maxLength={300} placeholder="เช่น ยื่นกู้ธนาคาร" /></Field>
        </>
      )}
      <label className={`${s.full} ${s.check}`}>
        <input type="checkbox" name="approveNow" /> อนุมัติทันที (บันทึกแทนพนักงาน)
      </label>
      <div className={`${s.full} ${s.footer}`}>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกคำขอ"}</Button>
      </div>
    </form>
  );
}
