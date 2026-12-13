"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addScanner, addZkDevice, removeScanner, updateScanner } from "@/app/(app)/settings/integrations-actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";

export type ScannerRow = { id: string; name: string; sn?: string; branchId?: string; kind: "zkteco" | "api"; branch: string; lastSeen?: string; todayScans: number; online: boolean };

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "ยังไม่เคยเชื่อมต่อ");

export function ScannersManager({ rows, branches, canEdit, origin }: { rows: ScannerRow[]; branches: { id: string; name: string }[]; canEdit: boolean; origin: string }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sn, setSn] = useState("");
  const [branch, setBranch] = useState("");
  const [edit, setEdit] = useState<ScannerRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editBranch, setEditBranch] = useState("");
  const startEdit = (d: ScannerRow) => { setEdit(d); setEditName(d.name); setEditBranch(d.branchId ?? ""); };
  const saveEdit = () => start(async () => {
    if (!edit) return;
    const r = await updateScanner(edit.id, editName, editBranch);
    if (r.error) { toast.error("ไม่สำเร็จ", r.error); return; }
    toast.success(r.message ?? "บันทึกแล้ว"); setEdit(null); router.refresh();
  });
  const [apiOpen, setApiOpen] = useState(false);
  const [apiName, setApiName] = useState("");
  const [secret, setSecret] = useState<string | null>(null);

  const addApi = () => start(async () => {
    const r = await addScanner(apiName);
    if (r.error) { toast.error("ไม่สำเร็จ", r.error); return; }
    setSecret(`${r.id}.${r.secret}`); setApiName(""); router.refresh();
  });

  const add = () => start(async () => {
    const r = await addZkDevice(name, sn, branch);
    if (r.error) { toast.error("ไม่สำเร็จ", r.error); return; }
    toast.success(r.message ?? "เพิ่มเครื่องแล้ว");
    setOpen(false); setName(""); setSn(""); setBranch("");
    router.refresh();
  });

  return (
    <>
      {canEdit && <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 12 }}><Button variant="secondary" onClick={() => { setSecret(null); setApiOpen(true); }}>เพิ่มเครื่องแบบ API</Button><Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มเครื่อง ZKTeco</Button></div>}
      {rows.length === 0 ? <EmptyState title="ยังไม่มีเครื่องสแกน" description={canEdit ? "กด “เพิ่มเครื่องสแกน” แล้วใส่ Serial Number ของเครื่อง ZKTeco" : "ผู้บริหารเป็นผู้เพิ่มเครื่อง"} /> : (
        <Table>
          <thead><tr><th>เครื่อง</th><th>ประเภท</th><th>สาขา</th><th data-priority="low">Serial Number / รหัส</th><th>สถานะ</th><th>ใช้ล่าสุด</th><th className="num">สแกนวันนี้</th><th /></tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.name}</strong></td>
                <td data-label="ประเภท">{d.kind === "zkteco" ? "ZKTeco" : "API"}</td>
                <td data-label="สาขา">{d.branch || <span className="muted">–</span>}</td>
                <td data-label="Serial Number" data-priority="low"><code>{d.sn ?? d.id}</code></td>
                <td data-label="สถานะ">{!d.lastSeen ? <Badge tone="neutral">ยังไม่เชื่อมต่อ</Badge> : d.online ? <Badge tone="success">ออนไลน์</Badge> : <Badge tone="warning">ไม่ได้ติดต่อ</Badge>}</td>
                <td data-label="ใช้ล่าสุด">{when(d.lastSeen)}</td>
                <td className="num" data-label="สแกนวันนี้">{d.todayScans}</td>
                <td>{canEdit && <Button variant="secondary" size="sm" disabled={pending} onClick={() => startEdit(d)}>แก้ไข</Button>}{canEdit && <Button variant="ghost" size="sm" disabled={pending} onClick={async () => { if (await confirm({ title: `ลบเครื่อง "${d.name}"?`, description: "เครื่องนี้จะส่งข้อมูลเข้าระบบไม่ได้อีก ข้อมูลลงเวลาที่บันทึกไปแล้วไม่ถูกลบ", confirmLabel: "ลบ", tone: "danger" })) start(async () => { const r = await removeScanner(d.id); if (r.error) toast.error("ไม่สำเร็จ", r.error); else { toast.success(r.message ?? "ลบแล้ว"); router.refresh(); } }); }}><Trash2 size={15} />ลบ</Button>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Modal open={edit !== null} onClose={() => setEdit(null)} title={`แก้ไขเครื่อง ${edit?.name ?? ""}`}>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="ชื่อเครื่อง"><Input value={editName} onChange={(e) => setEditName(e.target.value)} maxLength={60} /></Field>
          <Field label="สาขาที่ติดตั้ง">
            <Select value={editBranch} onChange={(e) => setEditBranch(e.target.value)} aria-label="สาขาที่ติดตั้ง">
              <option value="">— ไม่ระบุ —</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>การสแกนที่บันทึกไปแล้วยังแสดงชื่อ/สาขาเดิม การสแกนใหม่จะใช้ค่าที่แก้</p>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><Button disabled={pending || !editName.trim()} onClick={saveEdit}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button></div>
        </div>
      </Modal>
      <Modal open={apiOpen} onClose={() => setApiOpen(false)} title="เพิ่มเครื่องแบบ API">
        <div style={{ display: "grid", gap: 12 }}>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>สำหรับเครื่องหรือบริดจ์ที่ส่ง HTTP เองได้ ระบบจะออกรหัสเครื่องให้ แสดงครั้งเดียว</p>
          <Field label="ชื่อเครื่อง"><Input value={apiName} onChange={(e) => setApiName(e.target.value)} placeholder="เช่น บริดจ์สาขาลาดพร้าว" maxLength={60} /></Field>
          {secret && <p style={{ margin: 0, padding: 10, borderRadius: 8, background: "var(--warning-bg, #fff6d6)", wordBreak: "break-all" }}>รหัสเครื่อง (แสดงครั้งเดียว): <code>{secret}</code></p>}
          <pre style={{ fontSize: 12, whiteSpace: "pre-wrap", margin: 0 }}>{`POST ${origin}/api/scanner
X-Device-Key: <รหัสเครื่อง>
{"employeeCode":"EMP001","timestamp":"2026-12-08T08:31:00+07:00"}  (ไม่ใส่เวลา = ตอนนี้)
สแกนแรกของวัน = เข้างาน ครั้งถัดไป = ออกงาน ซ้ำภายใน 2 นาทีข้าม`}</pre>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><Button disabled={pending || !apiName.trim() || secret !== null} onClick={addApi}>{pending ? "กำลังบันทึก…" : "สร้างเครื่อง"}</Button></div>
        </div>
      </Modal>
      <Modal open={open} onClose={() => setOpen(false)} title="เพิ่มเครื่องสแกน ZKTeco">
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="ชื่อเครื่อง"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น SpeedFace หน้าร้าน" maxLength={60} /></Field>
          <Field label="Serial Number (เมนูเครื่อง › System Info › Device Info)"><Input value={sn} onChange={(e) => setSn(e.target.value)} placeholder="เช่น UDP3264400291" /></Field>
          <Field label="สาขาที่ติดตั้ง">
            <Select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="สาขาที่ติดตั้ง">
              <option value="">— ไม่ระบุ —</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end" }}><Button disabled={pending || !name.trim() || !sn.trim()} onClick={add}>{pending ? "กำลังบันทึก…" : "เพิ่มเครื่อง"}</Button></div>
        </div>
      </Modal>
    </>
  );
}
