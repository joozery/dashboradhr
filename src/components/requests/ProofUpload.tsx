"use client";

import { Paperclip } from "lucide-react";
import { useRef, useTransition } from "react";
import { attachTransferProof } from "@/app/(app)/requests/actions";
import { useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";

export function ProofUpload({ id, hasProof }: { id: string; hasProof: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const data = new FormData();
        data.set("id", id);
        data.set("file", file);
        start(async () => {
          const result = await attachTransferProof({ error: "", saved: 0 }, data);
          if (result.error) toast.error("แนบหลักฐานไม่สำเร็จ", result.error); else toast.success("แนบหลักฐานการโอนแล้ว");
        });
      }} />
      <Button variant="secondary" size="sm" disabled={pending} onClick={() => input.current?.click()}><Paperclip size={14} />{pending ? "กำลังอัปโหลด…" : hasProof ? "เปลี่ยนสลิปโอน" : "แนบสลิปโอน"}</Button>
    </>
  );
}
