"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { RequestForm } from "./RequestForm";

export function AddRequestDialog({ employees }: { employees: { id: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />บันทึกคำขอ</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="บันทึกคำขอแทนพนักงาน">
        <RequestForm employees={employees} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}
