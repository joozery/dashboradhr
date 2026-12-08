"use client";

import { Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { createAnnouncement, deleteAnnouncement, type AnnounceState } from "@/app/(app)/announcements/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";

const initial: AnnounceState = { error: "", saved: 0 };

export function AnnouncementDialog() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, pending, formProps } = useServerForm(createAnnouncement, initial, close, "ประกาศข่าวสารแล้ว", { title: "ประกาศข่าวสารถึงพนักงานทุกคน?", description: "ข่าวจะแสดงในแอปและส่งแจ้งเตือนถึงพนักงานทุกคนทันที" });
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus size={16} />ประกาศข่าวสาร</Button>
      <Modal open={open} onClose={close} title="ประกาศข่าวสารถึงพนักงานทุกคน">
        <form {...formProps} className={`${f.form} ${hf.form}`}>
          <Field label="หัวข้อ" className={f.full}><Input name="title" maxLength={100} required /></Field>
          <Field label="รายละเอียด" className={f.full}><Input name="body" maxLength={2000} required /></Field>
          <div className={`${f.full} ${f.footer}`}>
            {state.error && <p className={f.error} role="alert">{state.error}</p>}
            <Button disabled={pending}>{pending ? "กำลังส่ง…" : "ประกาศ"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function DeleteAnnouncementButton({ id, title }: { id: string; title: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  return (
    <Button variant="ghost" size="sm" onClick={async () => {
      if (!(await confirm({ title: `ลบข่าว "${title}"?`, description: "พนักงานจะไม่เห็นข่าวนี้อีก", confirmLabel: "ลบ", tone: "danger" }))) return;
      toast.fromResult(await deleteAnnouncement(id), "ลบข่าวแล้ว");
    }}>ลบ</Button>
  );
}
