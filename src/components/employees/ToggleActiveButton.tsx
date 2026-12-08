"use client";

import { useTransition } from "react";
import { setActive } from "@/app/(app)/employees/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function ToggleActiveButton({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const confirm = useConfirm();
  const onClick = async () => {
    if (active && !(await confirm({ title: "ตั้งพนักงานคนนี้เป็นลาออก?", description: "พนักงานจะไม่ถูกนับในรายชื่อที่ทำงานอยู่ และกลับมาทำงานได้ภายหลัง", confirmLabel: "ตั้งเป็นลาออก", tone: "danger" }))) return;
    start(async () => { await setActive(id, !active); toast.success(active ? "ตั้งเป็นลาออกแล้ว" : "ตั้งเป็นกลับมาทำงานแล้ว"); });
  };
  return (
    <Button variant={active ? "danger" : "secondary"} onClick={onClick} disabled={pending}>
      {pending ? "กำลังบันทึก…" : active ? "ตั้งเป็นลาออก" : "กลับมาทำงาน"}
    </Button>
  );
}
