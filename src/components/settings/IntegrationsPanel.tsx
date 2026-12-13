"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addScanner, addZkDevice, removeAiProvider, removeApns, removeFcm, saveApns, removeScanner, saveAiProvider, saveFcm, setAiOptions } from "@/app/(app)/settings/integrations-actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";

type Provider = { id: string; label: string; keyHint: string; defaultModel: string; saved?: { mask: string; model: string; updatedAt: string } };
export type IntegrationsView = {
  providers: Provider[]; active?: string; limit: number; used: number;
  fcm?: { projectId: string; clientEmail: string }; apns?: { keyId: string; teamId: string; bundleId: string; sandbox: boolean }; scanners: { id: string; name: string; lastSeen?: string; sn?: string; branchId?: string }[]; branches: { id: string; name: string }[]; origin: string;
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
  const [scanName, setScanName] = useState("");
  const [zkName, setZkName] = useState("");
  const [zkSn, setZkSn] = useState("");
  const [zkBranch, setZkBranch] = useState("");
  const [newSecret, setNewSecret] = useState<{ id: string; secret: string } | null>(null);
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

      <Card title="เครื่องสแกนลายนิ้วมือ / ใบหน้า" description="เครื่องที่ส่ง HTTP ได้ (หรือบริดจ์ของเครื่อง) ส่งเวลาสแกนมาที่ระบบ โดยใช้รหัสพนักงานเป็น User ID ของเครื่อง ระบบจะบันทึกเข้า-ออกงานให้อัตโนมัติ">
        <p className="muted" style={{ fontSize: 13, margin: "0 0 8px" }}>Endpoint: <code>{view.origin}/api/scanner</code> · วิธีเรียกดูที่คู่มือท้ายหน้า</p>
        {view.scanners.map((d) => (
          <div key={d.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderTop: "1px solid var(--border)" }}>
            <strong>{d.name}</strong><code style={{ fontSize: 12 }}>{d.sn ? `ZKTeco · SN ${d.sn}` : d.id}</code>{d.branchId && <span className="muted" style={{ fontSize: 13 }}>สาขา{view.branches.find((b) => b.id === d.branchId)?.name ?? "?"}</span>}
            <span className="muted" style={{ fontSize: 13 }}>{d.lastSeen ? `ใช้ล่าสุด ${d.lastSeen.slice(0, 16).replace("T", " ")}` : "ยังไม่เคยเชื่อมต่อ"}</span>
            <span style={{ marginLeft: "auto" }}><Button variant="ghost" size="sm" disabled={pending} onClick={async () => { if (await confirm({ title: `ลบเครื่อง "${d.name}"?`, description: "เครื่องนี้จะส่งข้อมูลเข้าระบบไม่ได้อีก", confirmLabel: "ลบ", tone: "danger" })) run(() => removeScanner(d.id)); }}>ลบ</Button></span>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, alignItems: "end", marginTop: 8 }}>
          <Field label="ชื่อเครื่องใหม่"><Input value={scanName} onChange={(e) => setScanName(e.target.value)} placeholder="เช่น เครื่องสแกนสาขาลาดพร้าว" /></Field>
          <Button disabled={pending || !scanName.trim()} onClick={() => { void (async () => { const r = await addScanner(scanName); if (r.error) toast.error("ไม่สำเร็จ", r.error); else { setNewSecret({ id: r.id!, secret: r.secret! }); setScanName(""); toast.success(r.message ?? ""); } })(); }}>เพิ่มเครื่อง</Button>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "end", marginTop: 12, flexWrap: "wrap" }}>
          <Field label="เครื่อง ZKTeco (ชื่อ)"><Input value={zkName} onChange={(e) => setZkName(e.target.value)} placeholder="เช่น SpeedFace สาขาลาดพร้าว" /></Field>
          <Field label="Serial Number ของเครื่อง"><Input value={zkSn} onChange={(e) => setZkSn(e.target.value)} placeholder="เช่น CKPG123456789" /></Field>
          <Field label="สาขาที่ติดตั้ง">
            <select value={zkBranch} onChange={(e) => setZkBranch(e.target.value)} style={{ height: 36, borderRadius: 8, padding: "0 8px", border: "1px solid var(--border)" }}>
              <option value="">— ไม่ระบุ —</option>
              {view.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Button disabled={pending || !zkName.trim() || !zkSn.trim()} onClick={() => run(() => addZkDevice(zkName, zkSn, zkBranch), () => { setZkName(""); setZkSn(""); setZkBranch(""); })}>เพิ่มเครื่อง ZKTeco</Button>
        </div>
        {newSecret && (
          <p style={{ marginTop: 10, padding: 10, borderRadius: 8, background: "var(--warning-bg, #fff6d6)", wordBreak: "break-all" }}>
            รหัสเครื่อง (แสดงครั้งเดียว): <code>{newSecret.id}.{newSecret.secret}</code>
          </p>
        )}
        <details style={{ marginTop: 12 }}>
          <summary>คู่มือเชื่อมต่อเครื่อง ZKTeco (ADMS / Push)</summary>
          <pre style={{ fontSize: 12, whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{`1) ลงทะเบียนเครื่องด้านบนด้วย Serial Number (เมนูเครื่อง › System Info › Device Info)
2) ที่เครื่อง: เมนู COMM. › Cloud Server Setting
   Server Address = 187.77.129.183   Server Port = 8099   (ใช้ HTTP ไม่ใช่ HTTPS) เปิด Proxy = ปิด
3) ลงทะเบียนนิ้ว/ใบหน้าในเครื่องโดยตั้ง User ID = รหัสพนักงานในระบบ (หรือเลขท้ายของรหัส เช่น EMP012 ใช้ 12 ได้ ถ้าไม่ซ้ำกัน)
4) ตั้งเวลาเครื่องให้ตรง (เขตเวลา UTC+7) แล้วสแกนทดสอบ ดูคอลัมน์ "ใช้ล่าสุด" ด้านบน
เข้างาน = สแกนครั้งแรกของวัน ออกงาน = สแกนล่าสุดของวัน ส่งซ้ำภายใน 2 นาทีระบบข้ามให้`}</pre>
          <p className="muted" style={{ fontSize: 13, margin: "12px 0 0" }}>ส่วนล่างเป็นวิธีเชื่อมต่อแบบ HTTP API ทั่วไป (สำหรับเครื่องหรือบริดจ์อื่น)</p>
          <pre style={{ fontSize: 12, whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{`ส่งเวลาสแกนแต่ละครั้งเป็น POST ไปที่ ${view.origin}/api/scanner
Header:  X-Device-Key: <รหัสเครื่อง ที่แสดงตอนสร้าง>
Body JSON: {"employeeCode":"EMP001","timestamp":"2026-12-08T08:31:00+07:00"}   (timestamp ไม่ใส่ = เวลาปัจจุบัน)
ครั้งแรกของวัน = เข้างาน ครั้งถัดไป = ออกงาน (อัปเดตเวลาออกล่าสุด) ส่งซ้ำภายใน 2 นาทีระบบข้ามให้
ตอบกลับ: {"ok":true,"kind":"check-in"|"check-out"|"duplicate"}`}</pre>
        </details>
      </Card>
    </div>
  );
}
