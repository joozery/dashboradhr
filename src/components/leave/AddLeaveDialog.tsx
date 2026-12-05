"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { LeaveForm } from "./LeaveForm";

export function AddLeaveDialog({ employees }: { employees: { id: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />บันทึกใบลา</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="บันทึกใบลาแทนพนักงาน">
        <LeaveForm employees={employees} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}
