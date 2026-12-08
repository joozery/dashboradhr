"use client";

import { Plus } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import { useCallback, useState } from "react";
import { createTask, type TaskFormState } from "@/app/(app)/tasks/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { TASK_PRIORITY } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";
import s from "./Tasks.module.css";

const initial: TaskFormState = { error: "", saved: 0 };

export function TaskDialog({ employees, today }: { employees: { id: string; label: string }[]; today: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(createTask, initial, close, "มอบหมายงานแล้ว", (d) => ({ title: `มอบหมายงาน "${String(d.get("title") ?? "").trim()}"?`, description: "พนักงานจะได้รับแจ้งเตือนในแอป" }));
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />มอบหมายงาน</Button>
      <Modal open={open} onClose={close} title="มอบหมายงาน">
        <form {...formProps} className={`${f.form} ${hf.form}`}>
          <Field label="ชื่องาน" className={f.full}><Input name="title" maxLength={120} placeholder="เช่น ตรวจนับสต็อกยางสาขาบางนา" required /></Field>
          <Field label="รายละเอียด" className={f.full}><Input name="description" maxLength={1000} placeholder="ไม่ใส่ก็ได้" /></Field>
          <Field label="ความสำคัญ"><Select name="priority" defaultValue="normal">{Object.entries(TASK_PRIORITY).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select></Field>
          <Field label="กำหนดส่ง"><DatePicker name="dueDate" min={today} defaultValue={today} required /></Field>
          <fieldset className={`${f.full} ${s.pick}`}>
            <legend>มอบให้ (เลือกได้หลายคน)</legend>
            {employees.map((e) => <label key={e.id}><input type="checkbox" name="employee" value={e.id} /> {e.label}</label>)}
          </fieldset>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "มอบหมาย"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
