"use client";

import { Plus } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import { useCallback, useState } from "react";
import { saveHoliday, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "./HolidayForm.module.css";

const initial: FormState = { error: "", saved: 0 };
export type HolidayRow = { date: string; name: string };

export function HolidayDialog({ holiday, defaultYear }: { holiday?: HolidayRow; defaultYear?: number }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(saveHoliday, initial, close, holiday ? "แก้ไขวันหยุดแล้ว" : "เพิ่มวันหยุดแล้ว", (d) => ({ title: holiday ? `บันทึกการแก้ไขวันหยุด "${String(d.get("name") ?? "").trim()}"?` : `เพิ่มวันหยุด "${String(d.get("name") ?? "").trim()}"?`, description: "ปฏิทินของพนักงานทุกคนจะเปลี่ยนตาม และไม่นับเป็นวันขาดงาน" }));
  return (
    <>
      {holiday ? <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>แก้ไข</Button> : <Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มวันหยุด</Button>}
      <Modal open={open} onClose={() => setOpen(false)} title={holiday ? `แก้ไข ${holiday.name}` : "เพิ่มวันหยุดบริษัท"}>
        <form {...formProps} className={`${f.form} ${hf.form}`}>
          {holiday && <input type="hidden" name="id" value={holiday.date} />}
          <Field label="วันที่" className={f.full}><DatePicker name="date" defaultValue={holiday?.date ?? (defaultYear ? `${defaultYear}-01-01` : undefined)} required /></Field>
          <Field label="ชื่อวันหยุด" className={f.full}><Input name="name" defaultValue={holiday?.name} maxLength={80} placeholder="เช่น วันสงกรานต์" required /></Field>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
