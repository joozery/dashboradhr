"use client";

import { Plus } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import { useCallback, useState } from "react";
import { addEmployeeRecord, type EmployeeFormState } from "@/app/(app)/employees/actions";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { RECORD_KINDS, type RecordKind } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";

const initial: EmployeeFormState = { error: "", saved: 0 };
const TONE: Record<RecordKind, Tone> = { appraisal: "info", warning: "danger", salary: "success", status: "neutral", note: "neutral" };
export type RecordItem = { id: string; kind: RecordKind; date: string; text: string; score?: number };

export function EmployeeRecords({ employeeId, today, records }: { employeeId: string; today: string; records: RecordItem[] }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(addEmployeeRecord, initial, close, "บันทึกประวัติแล้ว", { title: "บันทึกประวัติพนักงาน?", description: "ประวัติถูกเก็บถาวรและเห็นเฉพาะ HR กับผู้บริหาร" });
  const [kind, setKind] = useState("appraisal");
  return (
    <Card title="ประวัติพนักงาน" description="ประเมินผลงาน ใบเตือน ปรับเงินเดือน/ตำแหน่ง และการเปลี่ยนสถานะ (เห็นเฉพาะ HR)">
      <div style={{ marginBottom: 12 }}><Button variant="secondary" size="sm" onClick={() => setOpen(true)}><Plus size={16} />เพิ่มบันทึก</Button></div>
      {records.length === 0 ? <p className="muted">ยังไม่มีประวัติ</p> : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
          {records.map((r) => (
            <li key={r.id} style={{ display: "grid", gap: 2 }}>
              <span><Badge tone={TONE[r.kind]}>{RECORD_KINDS[r.kind]}{r.score ? ` ${r.score}/5` : ""}</Badge> <span className="muted" style={{ fontSize: 13 }}>{r.date}</span></span>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      )}
      <Modal open={open} onClose={close} title="เพิ่มบันทึกประวัติ">
        <form {...formProps} className={f.form}>
          <input type="hidden" name="id" value={employeeId} />
          <Field label="ประเภท"><Select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="appraisal">ประเมินผลงาน</option><option value="warning">ใบเตือน</option><option value="note">บันทึกทั่วไป</option></Select></Field>
          <Field label="วันที่"><DatePicker name="date" defaultValue={today} required /></Field>
          {kind === "appraisal" && <Field label="คะแนน (1-5)" className={f.full}><Input type="number" name="score" min={1} max={5} step={1} defaultValue={3} /></Field>}
          <Field label="รายละเอียด" className={f.full}><Input name="text" maxLength={1000} required /></Field>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
