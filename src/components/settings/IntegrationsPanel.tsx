"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeAiProvider, removeApns, removeFcm, saveApns, saveAiProvider, saveFcm, setAiOptions } from "@/app/(app)/settings/integrations-actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";

type Provider = { id: string; label: string; keyHint: string; defaultModel: string; saved?: { mask: string; model: string; updatedAt: string } };
export type IntegrationsView = {
  providers: Provider[]; active?: string; limit: number; used: number;
  fcm?: { projectId: string; clientEmail: string }; apns?: { keyId: string; teamId: string; bundleId: string; sandbox: boolean }; origin: string;
};

function useAct() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast.error("ไม่สำเร็จ", r.error); else { toast.success(r.message ?? "บันทึกแล้ว"); after?.(); router.refresh(); }
    });
  return { pending, run };
}

function ProviderRow({ p }: { p: Provider }) {
  const { pending, run } = useAct();
  const confirm = useConfirm();
  const [key, setKey] = useState("");
  const [model, setModel] = useState(p.saved?.model ?? p.defaultModel);
  return (
    <div style={{ display: "grid", gap: 8, padding: "12px 0", borderTop: "1px solid var(--border)" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <strong>{p.label}</strong>
        {p.saved ? <Badge tone="success">เชื่อมต่อแล้ว · {p.saved.mask}</Badge> : <Badge tone="neutral">ยังไม่ตั้งค่า</Badge>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8, alignItems: "end" }}>
        <Field label={p.saved ? "API key ใหม่ (เว้นว่างถ้าไม่เปลี่ยน)" : "API key"}><Input type="password" autoComplete="off" placeholder={p.keyHint} value={key} onChange={(e) => setKey(e.target.value)} /></Field>
        <Field label="โมเดล"><Input value={model} onChange={(e) => setModel(e.target.value)} /></Field>
        <Button disabled={pending || key.length < 20} onClick={async () => { if (await confirm({ title: p.saved ? `เปลี่ยน API key ของ ${p.label}?` : `บันทึก API key ของ ${p.label}?`, description: "ระบบจะทดสอบการเชื่อมต่อก่อนบันทึก key จะถูกเข้ารหัสและไม่แสดงให้เห็นอีก", confirmLabel: "บันทึกและทดสอบ" })) run(() => saveAiProvider(p.id, key, model), () => setKey("")); }}>{pending ? "กำลังทดสอบ…" : "บันทึกและทดสอบ"}</Button>
      </div>
      {p.saved && <div><Button variant="ghost" size="sm" disabled={pending} onClick={async () => { if (await confirm({ title: `ลบ API key ของ ${p.label}?`, confirmLabel: "ลบ", tone: "danger" })) run(() => removeAiProvider(p.id)); }}>ลบ API key</Button></div>}
    </div>
  );
}

export function IntegrationsPanel({ view }: { view: IntegrationsView }) {
  const { pending, run } = useAct();
  const confirm = useConfirm();
  const toast = useToast();
  const [active, setActive] = useState(view.active ?? "");
  const [limit, setLimit] = useState(String(view.limit));
  const [fcm, setFcm] = useState("");
  const [ap, setAp] = useState({ p8: "", keyId: view.apns?.keyId ?? "", teamId: view.apns?.teamId ?? "", bundleId: view.apns?.bundleId ?? "com.tyrespace.hr", sandbox: view.apns?.sandbox ?? false });
  const configured = view.providers.filter((p) => p.saved);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title="AI (วิเคราะห์ผลงาน / สรุปเงินเดือน)" description="ใส่ API key ของผู้ให้บริการที่ใช้ ระบบเข้ารหัสก่อนเก็บและทดสอบการเชื่อมต่อก่อนบันทึก ข้อมูลที่ส่งให้ AI ใช้รหัสพนักงานแทนชื่อ ไม่ส่งเลขบัตรหรือบัญชีธนาคาร">
        {view.providers.map((p) => <ProviderRow key={p.id} p={p} />)}
        {configured.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "end", paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <Field label="ผู้ให้บริการที่ใช้งาน"><Select value={active} onChange={(e) => setActive(e.target.value)}>{configured.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></Field>
            <Field label={`โควตาต่อเดือน (ครั้ง, 0 = ไม่จำกัด) · ใช้ไปแล้ว ${view.used}`}><Input type="number" min={0} value={limit} onChange={(e) => setLimit(e.target.value)} /></Field>
            <Button variant="secondary" disabled={pending} onClick={async () => { if (await confirm({ title: "บันทึกการตั้งค่า AI?", description: "ผู้ให้บริการที่ใช้งานและเพดานการใช้ต่อเดือนจะมีผลทันที" })) run(() => setAiOptions(active || configured[0].id, Number(limit))); }}>บันทึก</Button>
          </div>
        )}
      </Card>

      <Card title="Push Notification · iPhone (Apple APNs)" description="ส่งแจ้งเตือนไป iPhone โดยตรงผ่าน Apple ต้องมีบัญชี Apple Developer และสร้าง Key ที่เปิด Apple Push Notifications service (ไฟล์ .p8)">
        {view.apns ? <p style={{ margin: "0 0 8px" }}><Badge tone="success">เชื่อมต่อแล้ว</Badge> {view.apns.bundleId} · Key {view.apns.keyId} · {view.apns.sandbox ? "Sandbox (ทดสอบ)" : "Production"}</p> : <p className="muted" style={{ margin: "0 0 8px" }}>ยังไม่ได้ตั้งค่า</p>}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <Field label="Key ID (10 ตัว)"><Input value={ap.keyId} onChange={(e) => setAp({ ...ap, keyId: e.target.value })} /></Field>
          <Field label="Team ID (10 ตัว)"><Input value={ap.teamId} onChange={(e) => setAp({ ...ap, teamId: e.target.value })} /></Field>
          <Field label="Bundle ID ของแอป"><Input value={ap.bundleId} onChange={(e) => setAp({ ...ap, bundleId: e.target.value })} /></Field>
        </div>
        <Field label="เนื้อหาไฟล์ .p8 (เปิดด้วย TextEdit แล้ววางทั้งหมด)">
          <textarea value={ap.p8} onChange={(e) => setAp({ ...ap, p8: e.target.value })} rows={4} spellCheck={false} placeholder="-----BEGIN PRIVATE KEY-----" style={{ width: "100%", fontFamily: "monospace", fontSize: 12, padding: 8, borderRadius: 8, border: "1px solid var(--border)" }} />
        </Field>
        <label style={{ display: "flex", gap: 8, margin: "8px 0", fontSize: 14 }}><input type="checkbox" checked={ap.sandbox} onChange={(e) => setAp({ ...ap, sandbox: e.target.checked })} /> โหมดทดสอบ (Sandbox) — ใช้กับแอปที่ติดตั้งจาก Xcode</label>
        <div style={{ display: "flex", gap: 8 }}>
          <Button disabled={pending || ap.p8.length < 50} onClick={async () => { if (await confirm({ title: view.apns ? "เปลี่ยนการเชื่อมต่อ Apple Push?" : "บันทึกการเชื่อมต่อ Apple Push?", description: "กุญแจจะถูกเข้ารหัสก่อนเก็บ การแจ้งเตือนบน iPhone จะใช้ค่านี้ทันที" })) run(() => saveApns(ap.p8, ap.keyId, ap.teamId, ap.bundleId, ap.sandbox), () => setAp({ ...ap, p8: "" })); }}>บันทึก</Button>
          {view.apns && <Button variant="ghost" disabled={pending} onClick={async () => { if (await confirm({ title: "ลบการเชื่อมต่อ Apple Push?", confirmLabel: "ลบ", tone: "danger" })) run(() => removeApns()); }}>ลบ</Button>}
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>ในโปรเจกต์ iOS ต้องเปิด Push Notifications ใน Xcode › Signing &amp; Capabilities ด้วย (ทำครั้งเดียว)</p>
      </Card>

      <Card title="Push Notification · Android (Firebase Cloud Messaging)" description="ใช้ส่งแจ้งเตือนไป Android ต้องมีโปรเจกต์ Firebase และวางไฟล์ google-services.json ในโปรเจกต์ Android">
        {view.fcm ? <p style={{ margin: "0 0 8px" }}><Badge tone="success">เชื่อมต่อแล้ว</Badge> โปรเจกต์ {view.fcm.projectId} · {view.fcm.clientEmail}</p> : <p className="muted" style={{ margin: "0 0 8px" }}>ยังไม่ได้ตั้งค่า</p>}
        <Field label="วางเนื้อหาไฟล์ service account (JSON) จาก Firebase Console › Project settings › Service accounts">
          <textarea value={fcm} onChange={(e) => setFcm(e.target.value)} rows={4} spellCheck={false} placeholder='{"type":"service_account", ...}' style={{ width: "100%", fontFamily: "monospace", fontSize: 12, padding: 8, borderRadius: 8, border: "1px solid var(--border)" }} />
        </Field>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <Button disabled={pending || fcm.length < 50} onClick={async () => { if (await confirm({ title: view.fcm ? "เปลี่ยนการเชื่อมต่อ Firebase?" : "บันทึกการเชื่อมต่อ Firebase?", description: "ไฟล์ service account จะถูกเข้ารหัสก่อนเก็บ การแจ้งเตือนบน Android จะใช้ค่านี้ทันที" })) run(() => saveFcm(fcm), () => setFcm("")); }}>บันทึก</Button>
          {view.fcm && <Button variant="ghost" disabled={pending} onClick={async () => { if (await confirm({ title: "ลบการเชื่อมต่อ Firebase?", confirmLabel: "ลบ", tone: "danger" })) run(() => removeFcm()); }}>ลบ</Button>}
        </div>
      </Card>

      <Card title="เครื่องสแกนลายนิ้วมือ / ใบหน้า" description="จัดการเครื่อง ZKTeco และเครื่องที่เชื่อมต่อผ่าน API ได้ที่หน้าแยก">
        <Link href="/scanners"><Button variant="secondary">ไปที่หน้าเครื่องสแกน</Button></Link>
      </Card>
    </div>
  );
}
