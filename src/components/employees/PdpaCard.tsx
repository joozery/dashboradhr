"use client";

import { useState, useTransition } from "react";
import { anonymizeEmployee } from "@/app/(app)/employees/actions";
import { useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

export function PdpaCard({ id, code, active, consentAt }: { id: string; code: string; active: boolean; consentAt?: string }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  return (
    <Card title="ข้อมูลส่วนบุคคล (PDPA)" description="เห็นเฉพาะผู้บริหาร · ทุกการดำเนินการบันทึกใน Audit Log">
      <p style={{ margin: "0 0 12px" }}>การยินยอมในแอป: {consentAt ? <Badge tone="success">ยินยอมแล้ว {consentAt.slice(0, 10)}</Badge> : <Badge tone="warning">ยังไม่ได้ยินยอม</Badge>}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <ButtonLink href={`/employees/${id}/data`} variant="secondary" external download>ส่งออกข้อมูลทั้งหมด (JSON)</ButtonLink>
        {!active && (
          <Button variant="danger" disabled={pending} onClick={() => { setTyped(""); setError(""); setOpen(true); }}>ลบข้อมูลส่วนบุคคล</Button>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="ลบข้อมูลส่วนบุคคลถาวร?">
        <div style={{ display: "grid", gap: 14 }}>
          <p style={{ margin: 0, lineHeight: 1.7 }}>จะลบชื่อ เลขบัตรประชาชน บัญชีธนาคาร รูป เอกสาร และประวัติของพนักงานคนนี้ แต่เก็บข้อมูลเงินเดือนไว้ตามกฎหมาย <strong>การกระทำนี้ย้อนกลับไม่ได้</strong></p>
          <Field label={`พิมพ์รหัสพนักงาน ${code} เพื่อยืนยัน`}><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" /></Field>
          {error && <p role="alert" style={{ margin: 0, color: "var(--danger)", fontSize: 14 }}>{error}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>ยกเลิก</Button>
            <Button type="button" variant="danger" disabled={pending || typed.trim() !== code}
              onClick={() => start(async () => { const err = await anonymizeEmployee(id, typed.trim()); if (err) setError(err); else { setOpen(false); toast.success("ทำให้ข้อมูลไม่ระบุตัวตนแล้ว"); } })}>
              {pending ? "กำลังลบ…" : "ลบถาวร"}
            </Button>
          </div>
        </div>
      </Modal>
      {active && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>การลบข้อมูลทำได้เมื่อพนักงานลาออกแล้วเท่านั้น</p>}
    </Card>
  );
}
