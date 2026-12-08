"use client";

import { useState } from "react";
import { createRequest, type CreateRequestState } from "@/app/(app)/requests/actions";
import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { CERT_KINDS, REQUEST_KINDS, type RequestKind } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import s from "@/components/leave/LeaveForm.module.css";

const initial: CreateRequestState = { error: "", saved: 0 };

export function RequestForm({ employees, successHref, cancelHref }: { employees: { id: string; label: string }[]; successHref: string; cancelHref: string }) {
  const router = useRouter();
  const { state, pending, formProps } = useServerForm(createRequest, initial, () => router.push(successHref));
  const [kind, setKind] = useState<RequestKind>("advance");

  return (
    <form {...formProps} className={s.form}>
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
      {kind === "punch" && (
        <>
          <Field label="วันที่ต้องการแก้ไข"><Input type="date" name="fixDate" required /></Field>
          <Field label="เหตุผล"><Input name="note" maxLength={300} placeholder="เช่น ลืมสแกนเข้างาน" /></Field>
          <Field label="เวลาเข้างานที่ถูกต้อง"><Input type="time" name="fixIn" required /></Field>
          <Field label="เวลาออกงานที่ถูกต้อง (ถ้ามี)"><Input type="time" name="fixOut" /></Field>
        </>
      )}
      {kind === "ot" && (
        <>
          <Field label="วันที่ทำ OT"><Input type="date" name="otDate" required /></Field>
          <Field label="จำนวนชั่วโมง"><Input type="number" name="otHours" min={0.5} max={12} step={0.5} defaultValue={1} required /></Field>
          <Field label="เหตุผล / งานที่ทำ" className={s.full}><Input name="note" maxLength={300} placeholder="เช่น ปิดงานลูกค้า" /></Field>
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
        <ButtonLink href={cancelHref} variant="ghost">ยกเลิก</ButtonLink>
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกคำขอ"}</Button>
      </div>
    </form>
  );
}
