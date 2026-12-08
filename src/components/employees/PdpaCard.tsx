"use client";

import { useTransition } from "react";
import { anonymizeEmployee } from "@/app/(app)/employees/actions";
import { useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function PdpaCard({ id, code, active, consentAt }: { id: string; code: string; active: boolean; consentAt?: string }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <Card title="ข้อมูลส่วนบุคคล (PDPA)" description="เห็นเฉพาะผู้บริหาร · ทุกการดำเนินการบันทึกใน Audit Log">
      <p style={{ margin: "0 0 12px" }}>การยินยอมในแอป: {consentAt ? <Badge tone="success">ยินยอมแล้ว {consentAt.slice(0, 10)}</Badge> : <Badge tone="warning">ยังไม่ได้ยินยอม</Badge>}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <ButtonLink href={`/employees/${id}/data`} variant="secondary" external download>ส่งออกข้อมูลทั้งหมด (JSON)</ButtonLink>
        {!active && (
          <Button variant="danger" disabled={pending} onClick={() => {
            const typed = window.prompt(`การลบไม่สามารถย้อนกลับได้ (ลบชื่อ เลขบัตร บัญชี รูป เอกสาร ประวัติ แต่เก็บข้อมูลเงินเดือนไว้ตามกฎหมาย)\nพิมพ์รหัสพนักงาน ${code} เพื่อยืนยัน`);
            if (typed === null) return;
            start(async () => { toast.fromResult(await anonymizeEmployee(id, typed), "ทำให้ข้อมูลไม่ระบุตัวตนแล้ว"); });
          }}>ลบข้อมูลส่วนบุคคล</Button>
        )}
      </div>
      {active && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>การลบข้อมูลทำได้เมื่อพนักงานลาออกแล้วเท่านั้น</p>}
    </Card>
  );
}
