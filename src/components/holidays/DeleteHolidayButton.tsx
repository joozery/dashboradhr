"use client";

import { useTransition } from "react";
import { deleteHoliday } from "@/app/(app)/settings/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function DeleteHolidayButton({ date, name }: { date: string; name: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const confirm = useConfirm();
  const onClick = async () => {
    if (!(await confirm({ title: `ลบวันหยุด "${name}"?`, description: `วันที่ ${date} จะถูกลบออกจากวันหยุดบริษัท`, confirmLabel: "ลบ", tone: "danger" }))) return;
    start(async () => { toast.fromResult(await deleteHoliday(date), "ลบวันหยุดแล้ว"); });
  };
  return (
    <>
      <Button variant="danger" size="sm" disabled={pending} onClick={onClick}>ลบ</Button>
    </>
  );
}
