"use client";

import { useState, useTransition } from "react";
import { useConfirm } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import s from "./DecisionActions.module.css";

/** `decide` is a server action returning an error message, or "" on success. */
export type DecideAction = (id: string, decision: "approved" | "rejected", note: string) => Promise<string>;

export function DecisionActions({ id, decide, rejectTitle = "ไม่อนุมัติ" }: { id: string; decide: DecideAction; rejectTitle?: string }) {
  const [pending, start] = useTransition();
  const confirm = useConfirm();
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState("");

  const run = (decision: "approved" | "rejected", note = "") =>
    start(async () => {
      const result = await decide(id, decision, note);
      if (result) setError(result);
      else setRejecting(false);
    });

  return (
    <div className={s.actions}>
      <Button size="sm" disabled={pending} onClick={async () => { if (await confirm({ title: "อนุมัติรายการนี้?", description: "พนักงานจะได้รับแจ้งผลทันที และตัดสินใหม่ไม่ได้", confirmLabel: "อนุมัติ" })) run("approved"); }}>อนุมัติ</Button>
      <Button size="sm" variant="danger" disabled={pending} onClick={() => { setError(""); setRejecting(true); }}>ไม่อนุมัติ</Button>
      {error && !rejecting && <span className={s.error} role="alert">{error}</span>}
      <Modal open={rejecting} onClose={() => setRejecting(false)} title={rejectTitle}>
        <form className={s.form} action={(fd) => run("rejected", String(fd.get("note") ?? ""))}>
          <Field label="เหตุผลที่ไม่อนุมัติ (ไม่บังคับ)"><Input name="note" maxLength={300} autoFocus /></Field>
          {error && <p className={s.error} role="alert">{error}</p>}
          <div className={s.footer}>
            <Button type="button" variant="ghost" onClick={() => setRejecting(false)}>ยกเลิก</Button>
            <Button variant="danger" disabled={pending}>{pending ? "กำลังบันทึก…" : "ยืนยันไม่อนุมัติ"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
