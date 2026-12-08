"use client";

import { useTransition } from "react";
import { deleteTask } from "@/app/(app)/tasks/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function DeleteTaskButton({ id, title }: { id: string; title: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  return (
    <Button variant="ghost" size="sm" disabled={pending} onClick={async () => {
      if (!(await confirm({ title: `ลบงาน "${title}"?`, description: "พนักงานจะไม่เห็นงานนี้อีก", confirmLabel: "ลบงาน", tone: "danger" }))) return;
      start(async () => { toast.fromResult(await deleteTask(id), "ลบงานแล้ว"); });
    }}>ลบ</Button>
  );
}
