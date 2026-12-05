"use client";

import { useTransition } from "react";
import { setActive } from "@/app/(app)/employees/actions";
import { Button } from "@/components/ui/Button";

export function ToggleActiveButton({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  const onClick = () => {
    if (active && !confirm("ยืนยันตั้งพนักงานคนนี้เป็นลาออก?")) return;
    start(() => setActive(id, !active));
  };
  return (
    <Button variant={active ? "danger" : "secondary"} onClick={onClick} disabled={pending}>
      {pending ? "กำลังบันทึก…" : active ? "ตั้งเป็นลาออก" : "กลับมาทำงาน"}
    </Button>
  );
}
