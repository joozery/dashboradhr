"use client";

import { Download, Lock, LockOpen, ShieldCheck, Send } from "lucide-react";
import { useTransition } from "react";
import { approvePayroll, closeMonth, reopenMonth, requestApproval } from "@/app/(app)/payroll/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import s from "./CloseMonthBar.module.css";

export type ApprovalState = { status: "none" | "requested" | "approved" | "stale"; by?: string };

export function CloseMonthBar({ month, closed, canEdit, isExecutive, approval }: { month: string; closed: boolean; canEdit: boolean; isExecutive: boolean; approval: ApprovalState }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const confirm = useConfirm();
  const run = async (fn: (m: string) => Promise<string>, ask: { title: string; description: string; confirmLabel: string }, done: string) => {
    if (!(await confirm(ask))) return;
    start(async () => { toast.fromResult(await fn(month), done); });
  };
  return (
    <div className={s.bar}>
      <ButtonLink href={`/payroll/export?month=${month}`} variant="secondary" external download><Download size={16} />ดาวน์โหลด CSV</ButtonLink>
      <ButtonLink href={`/payroll/export?month=${month}&format=xlsx`} variant="secondary" external download><Download size={16} />ดาวน์โหลด Excel</ButtonLink>
      <ButtonLink href={`/payroll/print?month=${month}`} variant="secondary" external><Download size={16} />PDF</ButtonLink>
      {canEdit && !closed && approval.status === "approved" && <span className={s.note}><ShieldCheck size={16} />อนุมัติแล้วโดย {approval.by}</span>}
      {canEdit && !closed && approval.status === "requested" && !isExecutive && <span className={s.note}>รอผู้บริหารอนุมัติ</span>}
      {canEdit && !closed && approval.status === "stale" && <span className={s.note}>ตัวเลขเปลี่ยนหลังขออนุมัติ — ต้องขออนุมัติใหม่</span>}
      {canEdit && !closed && !isExecutive && approval.status !== "approved" && (
        <Button variant="secondary" disabled={pending} onClick={() => run(requestApproval, { title: "ส่งขออนุมัติงวดนี้?", description: "ผู้บริหารจะเห็นยอดสุทธิรวมปัจจุบันและอนุมัติก่อนปิดงวด", confirmLabel: "ส่งขออนุมัติ" }, "ส่งขออนุมัติแล้ว")}><Send size={16} />ส่งขออนุมัติ</Button>
      )}
      {canEdit && !closed && isExecutive && approval.status !== "approved" && (
        <Button variant="secondary" disabled={pending} onClick={() => run(approvePayroll, { title: "อนุมัติยอดเงินเดือนงวดนี้?", description: "อนุมัติตามยอดสุทธิรวมที่แสดงอยู่ตอนนี้", confirmLabel: "อนุมัติ" }, "อนุมัติแล้ว")}><ShieldCheck size={16} />อนุมัติยอด</Button>
      )}
      {canEdit && (closed
        ? isExecutive && <Button variant="ghost" disabled={pending} onClick={() => run(reopenMonth, { title: "เปิดงวดนี้อีกครั้ง?", description: "สลิปที่ปิดไว้จะถูกคำนวณใหม่จากข้อมูลล่าสุด", confirmLabel: "เปิดงวด" }, "เปิดงวดอีกครั้งแล้ว")}><LockOpen size={16} />เปิดงวดอีกครั้ง</Button>
        : (isExecutive || approval.status === "approved") && <Button disabled={pending} onClick={() => run(closeMonth, { title: "ปิดงวดเงินเดือนนี้?", description: "ตัวเลขทั้งหมดจะถูกบันทึกเป็นสลิปที่แก้ไขไม่ได้ (เปิดงวดอีกครั้งได้ภายหลัง)", confirmLabel: "ปิดงวด" }, "ปิดงวดเงินเดือนแล้ว")}><Lock size={16} />{pending ? "กำลังปิดงวด…" : "ปิดงวด"}</Button>)}
    </div>
  );
}
