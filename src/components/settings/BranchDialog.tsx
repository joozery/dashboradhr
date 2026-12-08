"use client";

import { Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { saveBranch, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";

const initial: FormState = { error: "", saved: 0 };
export type BranchRow = { id: string; name: string; commissionPercent: number; staff: number };

export function BranchDialog({ branch }: { branch?: BranchRow }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(saveBranch, initial, close, undefined, (d) => ({ title: branch ? `บันทึกการแก้ไขสาขา "${String(d.get("name") ?? "").trim()}"?` : `เพิ่มสาขา "${String(d.get("name") ?? "").trim()}"?`, description: branch ? "อัตราค่าคอมมิชชันใหม่จะใช้กับการคำนวณเงินเดือนที่ยังไม่ปิดงวด" : undefined }));
  return (
    <>
      {branch ? <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>แก้ไข</Button> : <Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มสาขา</Button>}
      <Modal open={open} onClose={() => setOpen(false)} title={branch ? `แก้ไข ${branch.name}` : "เพิ่มสาขา"}>
        <form {...formProps} className={f.form}>
          {branch && <input type="hidden" name="id" value={branch.id} />}
          <Field label="ชื่อสาขา" className={f.full}><Input name="name" defaultValue={branch?.name} maxLength={60} required /></Field>
          <Field label="อัตราค่าคอมมิชชัน (% ของยอดขาย)" className={f.full}><Input type="number" name="commissionPercent" min={0} max={20} step="0.01" defaultValue={branch?.commissionPercent ?? 2} required /></Field>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
