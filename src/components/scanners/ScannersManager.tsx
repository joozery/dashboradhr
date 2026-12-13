"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addZkDevice, removeScanner } from "@/app/(app)/settings/integrations-actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";

export type ScannerRow = { id: string; name: string; sn?: string; branch: string; lastSeen?: string; todayScans: number; online: boolean };

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "ยังไม่เคยเชื่อมต่อ");

export function ScannersManager({ rows, branches, canEdit }: { rows: ScannerRow[]; branches: { id: string; name: string }[]; canEdit: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sn, setSn] = useState("");
  const [branch, setBranch] = useState("");

  const add = () => start(async () => {
    const r = await addZkDevice(name, sn, branch);
    if (r.error) { toast.error("ไม่สำเร็จ", r.error); return; }
    toast.success(r.message ?? "เพิ่มเครื่องแล้ว");
    setOpen(false); setName(""); setSn(""); setBranch("");
    router.refresh();
  });

  return (
    <>
      {canEdit && <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}><Button onClick={() => setOpen(true)}><Plus size={16} />เพิ่มเครื่องสแกน</Button></div>}
      {rows.length === 0 ? <EmptyState title="ยังไม่มีเครื่องสแกน" description={canEdit ? "กด “เพิ่มเครื่องสแกน” แล้วใส่ Serial Number ของเครื่อง ZKTeco" : "ผู้บริหารเป็นผู้เพิ่มเครื่อง"} /> : (
        <Table>
          <thead><tr><th>เครื่อง</th><th>สาขา</th><th data-priority="low">Serial Number</th><th>สถานะ</th><th>ใช้ล่าสุด</th><th className="num">สแกนวันนี้</th><th /></tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.name}</strong></td>
                <td data-label="สาขา">{d.branch || <span className="muted">–</span>}</td>
                <td data-label="Serial Number" data-priority="low"><code>{d.sn ?? "–"}</code></td>
                <td data-label="สถานะ">{!d.lastSeen ? <Badge tone="neutral">ยังไม่เชื่อมต่อ</Badge> : d.online ? <Badge tone="success">ออนไลน์</Badge> : <Badge tone="warning">ไม่ได้ติดต่อ</Badge>}</td>
                <td data-label="ใช้ล่าสุด">{when(d.lastSeen)}</td>
                <td className="num" data-label="สแกนวันนี้">{d.todayScans}</td>
                <td>{canEdit && <Button variant="ghost" size="sm" disabled={pending} onClick={async () => { if (await confirm({ title: `ลบเครื่อง "${d.name}"?`, description: "เครื่องนี้จะส่งข้อมูลเข้าระบบไม่ได้อีก ข้อมูลลงเวลาที่บันทึกไปแล้วไม่ถูกลบ", confirmLabel: "ลบ", tone: "danger" })) start(async () => { const r = await removeScanner(d.id); if (r.error) toast.error("ไม่สำเร็จ", r.error); else { toast.success(r.message ?? "ลบแล้ว"); router.refresh(); } }); }}><Trash2 size={15} />ลบ</Button>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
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
