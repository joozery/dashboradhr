"use client";

import { Plus } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { deleteEmployeeDocument, uploadEmployeeDocument, type EmployeeFormState } from "@/app/(app)/employees/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { EMPLOYEE_DOC_KINDS } from "@/lib/config";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";

const initial: EmployeeFormState = { error: "", saved: 0 };

export function UploadDocumentDialog({ employeeId }: { employeeId: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(uploadEmployeeDocument, initial, close, "อัปโหลดเอกสารแล้ว", { title: "อัปโหลดเอกสารนี้?", description: "ไฟล์จะถูกเก็บในระบบและเห็นเฉพาะ HR กับผู้บริหาร" });
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มเอกสาร</Button>
      <Modal open={open} onClose={close} title="เพิ่มเอกสารพนักงาน">
        <form {...formProps} className={`${f.form} ${hf.form}`}>
          <input type="hidden" name="id" value={employeeId} />
          <Field label="ประเภทเอกสาร"><Select name="kind">{Object.entries(EMPLOYEE_DOC_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select></Field>
          <Field label="ชื่อเอกสาร (ไม่ใส่ก็ได้)"><Input name="title" maxLength={80} placeholder="เช่น สัญญาจ้างปี 2569" /></Field>
          <Field label="ไฟล์ (JPG, PNG, WebP, PDF ไม่เกิน 4 MB)" className={f.full}><Input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></Field>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังอัปโหลด…" : "อัปโหลด"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function DeleteDocumentButton({ employeeId, docId, title }: { employeeId: string; docId: string; title: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const onClick = async () => {
    if (!(await confirm({ title: `ลบเอกสาร "${title}"?`, description: "ไฟล์จะถูกลบออกจากระบบถาวร", confirmLabel: "ลบเอกสาร", tone: "danger" }))) return;
    start(async () => { toast.fromResult(await deleteEmployeeDocument(employeeId, docId), "ลบเอกสารแล้ว"); });
  };
  return <Button variant="danger" size="sm" disabled={pending} onClick={onClick}>ลบ</Button>;
}
