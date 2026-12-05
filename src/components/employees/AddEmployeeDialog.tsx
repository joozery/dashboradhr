"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmployeeForm } from "./EmployeeForm";

export function AddEmployeeDialog({ branches }: { branches: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มพนักงาน</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="เพิ่มพนักงานใหม่">
        <EmployeeForm branches={branches} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}
