"use client";

import { Sparkles } from "lucide-react";
import { useTransition } from "react";
import { generateAiReport } from "@/app/(app)/ai/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function AiReportCard({ title, description, kind, reportKey, month, text, meta, configured }: {
  title: string; description: string; kind: "perf" | "payroll"; reportKey: string; month: string; text?: string; meta?: string; configured: boolean;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  return (
    <Card title={title} description={description} action={
      <Button variant="secondary" size="sm" disabled={pending || !configured} onClick={async () => { if (!(await confirm({ title: text ? "สร้างรายงานใหม่ด้วย AI?" : "สร้างรายงานด้วย AI?", description: "ใช้โควตาการเรียก AI ของเดือนนี้ และข้อมูลสรุปจะถูกส่งไปยังผู้ให้บริการ AI ที่ตั้งค่าไว้", confirmLabel: "สร้างรายงาน" }))) return; start(async () => { toast.fromResult(await generateAiReport(kind, reportKey, month), "สร้างรายงานแล้ว"); }); }}>
        <Sparkles size={14} />{pending ? "AI กำลังวิเคราะห์…" : text ? "สร้างใหม่" : "สร้างด้วย AI"}
      </Button>
    }>
      {!configured && <p className="muted" style={{ margin: 0 }}>ยังไม่ได้ตั้งค่า AI — ผู้บริหารตั้งค่า API key ได้ที่ ตั้งค่า › เชื่อมต่อ / API</p>}
      {configured && !text && <p className="muted" style={{ margin: 0 }}>ยังไม่มีรายงานของเดือน {month} กดปุ่มด้านบนเพื่อให้ AI วิเคราะห์ (นับเป็น 1 ครั้งของโควตาเดือนนี้)</p>}
      {text && (
        <>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{text}</p>
          <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>{meta} · เป็นข้อเสนอแนะประกอบการตัดสินใจ โปรดตรวจสอบกับข้อมูลจริงก่อนใช้</p>
        </>
      )}
    </Card>
  );
}
