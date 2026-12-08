"use client";

import { useState } from "react";
import { saveDocumentSettings, type FormState } from "@/app/(app)/settings/documents-actions";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import type { CertText, DocSettings } from "@/lib/doc-settings";
import { fillTemplate, SAMPLE_VARS, TEMPLATE_VARS } from "@/lib/doc-template";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import hf from "@/components/holidays/HolidayForm.module.css";

const initial: FormState = { error: "", saved: 0 };
const area: React.CSSProperties = { width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border-strong)", font: "inherit", lineHeight: 1.7, resize: "vertical" };
const h3: React.CSSProperties = { gridColumn: "1 / -1", fontSize: 15, fontWeight: 700, margin: "12px 0 0", paddingTop: 16, borderTop: "1px solid var(--border)" };
const paper: React.CSSProperties = { background: "#fff", color: "#000", border: "1px solid var(--border)", borderRadius: 6, padding: "18px 22px", fontSize: 13, lineHeight: 1.9, boxShadow: "0 1px 6px #0000001a" };

function Cert({ kind, title, init, canEdit, signer }: { kind: "Work" | "Salary"; title: string; init: CertText; canEdit: boolean; signer: DocSettings["signer"] }) {
  const [t, setT] = useState(init.title);
  const [b, setB] = useState(init.body);
  return (
    <>
      <h3 style={h3}>{title}</h3>
      <Field label="หัวเรื่อง" className={f.full}><Input name={`cert${kind}Title`} value={t} onChange={(e) => setT(e.target.value)} disabled={!canEdit} maxLength={120} required /></Field>
      <Field label="เนื้อหา (ขึ้นบรรทัดใหม่ = ย่อหน้าใหม่ · ใส่ **ข้อความ** เพื่อทำตัวหนา)" className={f.full}>
        <textarea name={`cert${kind}Body`} value={b} onChange={(e) => setB(e.target.value)} rows={9} disabled={!canEdit} maxLength={4000} required style={area} />
      </Field>
      <div className={f.full}>
        <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>ตัวอย่างเอกสาร (ใช้ข้อมูลสมมติ)</div>
        <div style={paper}>
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: 15, margin: "4px 0 10px" }}>{t}</div>
          {fillTemplate(b, SAMPLE_VARS).map((segs, i) => (
            <p key={i} style={{ margin: "0 0 6px", textIndent: 32 }}>{segs.map((s, j) => (s.bold ? <b key={j}>{s.text}</b> : s.text))}</p>
          ))}
          <div style={{ textAlign: "right", marginTop: 18 }}>({signer.name}) · {signer.title}</div>
        </div>
      </div>
    </>
  );
}

export function DocumentSettingsForm({ docs, canEdit }: { docs: DocSettings; canEdit: boolean }) {
  const { state, pending, formProps } = useServerForm(saveDocumentSettings, initial, undefined, "บันทึกการตั้งค่าเอกสารแล้ว");
  const [signerName, setSignerName] = useState(docs.signer.name);
  const [signerTitle, setSignerTitle] = useState(docs.signer.title);
  const [v] = useState(() => Date.now()); // cache-bust the previews after a save (the page remounts this form)
  return (
    <form {...formProps} className={`${f.form} ${hf.form}`} style={{ maxWidth: 760, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
      <h3 style={{ ...h3, borderTop: 0, paddingTop: 0, marginTop: 0 }}>หัวกระดาษ</h3>
      <Field label="ชื่อบริษัท" className={f.full}><Input name="companyName" defaultValue={docs.company.name} disabled={!canEdit} maxLength={160} required /></Field>
      <Field label="ที่อยู่" className={f.full}><Input name="companyAddress" defaultValue={docs.company.address} disabled={!canEdit} maxLength={400} /></Field>
      <Field label="เลขประจำตัวผู้เสียภาษี"><Input name="taxId" defaultValue={docs.company.taxId} disabled={!canEdit} maxLength={40} /></Field>
      <Field label="เบอร์โทร"><Input name="phone" defaultValue={docs.company.phone} disabled={!canEdit} maxLength={40} /></Field>
      <div className={f.full} style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        {docs.logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/doc-asset/logo?v=${v}`} alt="โลโก้ปัจจุบัน" style={{ maxHeight: 64, maxWidth: 200, objectFit: "contain", border: "1px solid var(--border)", borderRadius: 6, padding: 6, background: "#fff" }} />}
        <Field label={docs.logo ? "เปลี่ยนโลโก้ (JPG / PNG / WebP ไม่เกิน 4 MB)" : "โลโก้บริษัท (JPG / PNG / WebP ไม่เกิน 4 MB)"}><input type="file" name="logoFile" accept="image/png,image/jpeg,image/webp" disabled={!canEdit} /></Field>
        {docs.logo && canEdit && <label className={f.check}><input type="checkbox" name="removeLogo" /> ลบโลโก้</label>}
      </div>

      <h3 style={h3}>ผู้ลงนามและลายเซ็น</h3>
      <Field label="ชื่อผู้ลงนาม"><Input name="signerName" value={signerName} onChange={(e) => setSignerName(e.target.value)} disabled={!canEdit} maxLength={120} required /></Field>
      <Field label="ตำแหน่ง"><Input name="signerTitle" value={signerTitle} onChange={(e) => setSignerTitle(e.target.value)} disabled={!canEdit} maxLength={120} /></Field>
      <div className={f.full} style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        {docs.signer.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/doc-asset/signature?v=${v}`} alt="ลายเซ็นปัจจุบัน" style={{ maxHeight: 64, maxWidth: 200, objectFit: "contain", border: "1px solid var(--border)", borderRadius: 6, padding: 6, background: "#fff" }} />}
        <Field label={docs.signer.image ? "เปลี่ยนรูปลายเซ็น" : "รูปลายเซ็น (แนะนำ PNG พื้นหลังโปร่งใส)"}><input type="file" name="signatureFile" accept="image/png,image/jpeg,image/webp" disabled={!canEdit} /></Field>
        {docs.signer.image && canEdit && <label className={f.check}><input type="checkbox" name="removeSignature" /> ลบลายเซ็น</label>}
      </div>
      <p className={`${f.full} muted`} style={{ fontSize: 13, margin: 0 }}>รูปลายเซ็นจะแสดงเหนือชื่อผู้ลงนามในหนังสือรับรอง และเหนือช่อง “ผู้จ่ายเงิน” ในสลิป ถ้าไม่อัปโหลดจะเว้นเป็นเส้นประให้เซ็นเอง</p>

      <Cert kind="Work" title="หนังสือรับรองการทำงาน" init={docs.certificate.work} canEdit={canEdit} signer={{ ...docs.signer, name: signerName, title: signerTitle }} />
      <Cert kind="Salary" title="หนังสือรับรองเงินเดือน" init={docs.certificate.salary} canEdit={canEdit} signer={{ ...docs.signer, name: signerName, title: signerTitle }} />
      <details className={f.full} style={{ fontSize: 13 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>ตัวแทนข้อมูลที่ใส่ในเนื้อหาได้ (พิมพ์ในวงเล็บปีกกา)</summary>
        <ul style={{ margin: "8px 0 0", paddingLeft: 18, lineHeight: 1.8 }}>
          {TEMPLATE_VARS.map((x) => <li key={x.key}><code>{`{${x.key}}`}</code> — {x.label}</li>)}
        </ul>
      </details>

      <h3 style={h3}>สลิปเงินเดือน</h3>
      <Field label="หัวเอกสาร" className={f.full}><Input name="slipTitle" defaultValue={docs.slip.title} disabled={!canEdit} maxLength={120} required /></Field>
      <Field label="ป้ายช่องลายเซ็นซ้าย"><Input name="receiverLabel" defaultValue={docs.slip.receiverLabel} disabled={!canEdit} maxLength={60} required /></Field>
      <Field label="ป้ายช่องลายเซ็นขวา"><Input name="payerLabel" defaultValue={docs.slip.payerLabel} disabled={!canEdit} maxLength={60} required /></Field>
      <Field label="ข้อความท้ายเอกสาร" className={f.full}><Input name="slipFooter" defaultValue={docs.slip.footer} disabled={!canEdit} maxLength={300} /></Field>
      <p className={`${f.full} muted`} style={{ fontSize: 13, margin: 0 }}>รายการรายได้/รายการหักในสลิปมาจากการปิดงวดเงินเดือนโดยอัตโนมัติ แก้ที่หน้าเงินเดือน สลิปที่ปิดงวดไปแล้วจะแสดงหัวกระดาษและข้อความล่าสุดนี้</p>

      {canEdit && (
        <div className={`${f.full} ${f.footer}`}>
          {state.error && <p className={f.error} role="alert">{state.error}</p>}
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      )}
    </form>
  );
}
