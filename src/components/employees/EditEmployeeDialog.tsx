"use client";

import { Pencil } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmployeeForm, type EmployeeFormValues } from "./EmployeeForm";

export function EditEmployeeDialog({ branches, values }: { branches: { id: string; name: string }[]; values: EmployeeFormValues }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><Pencil size={16} />แก้ไขข้อมูล</Button>
      <Modal open={open} onClose={close} title={`แก้ไขข้อมูล ${values.firstName} (${values.code})`}>
        <EmployeeForm branches={branches} values={values} onSaved={close} />
      </Modal>
    </>
  );
}
