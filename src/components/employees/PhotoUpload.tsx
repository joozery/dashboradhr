"use client";

import { Camera } from "lucide-react";
import { useRef, useTransition } from "react";
import { uploadEmployeePhoto } from "@/app/(app)/employees/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function PhotoUpload({ employeeId }: { employeeId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!(await confirm({ title: "เปลี่ยนรูปโปรไฟล์พนักงาน?", description: `ใช้ไฟล์ "${file.name}" แทนรูปเดิม`, confirmLabel: "เปลี่ยนรูป" }))) return;
        const data = new FormData();
        data.set("id", employeeId);
        data.set("file", file);
        start(async () => {
          const result = await uploadEmployeePhoto({ error: "", saved: 0 }, data);
          if (result.error) toast.error("เปลี่ยนรูปไม่สำเร็จ", result.error); else toast.success("เปลี่ยนรูปพนักงานแล้ว");
        });
      }} />
      <Button variant="secondary" disabled={pending} onClick={() => input.current?.click()}><Camera size={16} />{pending ? "กำลังอัปโหลด…" : "เปลี่ยนรูป"}</Button>
    </>
  );
}
