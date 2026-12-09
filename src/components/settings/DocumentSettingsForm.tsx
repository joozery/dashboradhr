"use client";

import { Building2, FileText, PenLine, ReceiptText, RotateCcw, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetBranchDocumentSettings, saveDocumentSettings, type FormState } from "@/app/(app)/documents/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { DEFAULT_DOCS, type DocSettings } from "@/lib/doc-settings";
import { fillTemplate, SAMPLE_VARS, TEMPLATE_VARS } from "@/lib/doc-template";
import { useServerForm } from "@/lib/use-server-form";
import { CertificatePreview, SlipPreview } from "./DocumentPreview";
import s from "./DocumentSettings.module.css";

const initial: FormState = { error: "", saved: 0 };

type V = {
  companyName: string; companyAddress: string; taxId: string; phone: string;
  signerName: string; signerTitle: string;
  certWorkTitle: string; certWorkBody: string; certSalaryTitle: string; certSalaryBody: string;
  slipTitle: string; slipFooter: string; receiverLabel: string; payerLabel: string;
};
const toV = (d: DocSettings): V => ({
  companyName: d.company.name, companyAddress: d.company.address, taxId: d.company.taxId, phone: d.company.phone,
  signerName: d.signer.name, signerTitle: d.signer.title,
  certWorkTitle: d.certificate.work.title, certWorkBody: d.certificate.work.body, certSalaryTitle: d.certificate.salary.title, certSalaryBody: d.certificate.salary.body,
  slipTitle: d.slip.title, slipFooter: d.slip.footer, receiverLabel: d.slip.receiverLabel, payerLabel: d.slip.payerLabel,
});
const DEFAULTS = toV(DEFAULT_DOCS);

type TabKey = "letterhead" | "signature" | "work" | "salary" | "slip";
const TABS: { key: TabKey; label: string; icon: typeof FileText; fields: (keyof V)[]; blurb: string }[] = [
  { key: "letterhead", label: "หัวกระดาษ", icon: Building2, fields: ["companyName", "companyAddress", "taxId", "phone"], blurb: "ข้อมูลบริษัทที่แสดงบนหัวเอกสารทุกฉบับ" },
  { key: "signature", label: "ผู้ลงนาม", icon: PenLine, fields: ["signerName", "signerTitle"], blurb: "ชื่อ ตำแหน่ง และรูปลายเซ็นของผู้ลงนาม" },
  { key: "work", label: "รับรองการทำงาน", icon: FileText, fields: ["certWorkTitle", "certWorkBody"], blurb: "หัวเรื่องและเนื้อความของหนังสือรับรองการทำงาน" },
  { key: "salary", label: "รับรองเงินเดือน", icon: FileText, fields: ["certSalaryTitle", "certSalaryBody"], blurb: "หัวเรื่องและเนื้อความของหนังสือรับรองเงินเดือน" },
  { key: "slip", label: "สลิป", icon: ReceiptText, fields: ["slipTitle", "receiverLabel", "payerLabel", "slipFooter"], blurb: "หัวเอกสาร ป้ายช่องลายเซ็น และข้อความท้ายสลิป" },
];

function ImageField({ title, hint, current, nameFile, nameRemove, onPreview, remove, setRemove, disabled }: {
  title: string; hint: string; current?: string; nameFile: string; nameRemove: string; onPreview: (url: string | undefined) => void; remove: boolean; setRemove: (v: boolean) => void; disabled: boolean;
}) {
  const [picked, setPicked] = useState<string | undefined>();
  const [fileName, setFileName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shown = remove ? undefined : picked ?? current;
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked); }, [picked]);
  useEffect(() => { onPreview(shown); }, [shown, onPreview]);
  return (
    <div className={s.upload}>
      <div className={s.thumb}>{shown ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={shown} alt="" /> : "ยังไม่มีรูป"}</div>
      <div className={s.uploadBody}>
        <div className={s.uploadTitle}>{title}</div>
        <p className={s.hint}>{hint}</p>
        <div className={s.uploadActions}>
          <input ref={input} className={s.file} type="file" name={nameFile} accept="image/png,image/jpeg,image/webp" disabled={disabled}
            onChange={(e) => { const f = e.target.files?.[0]; setPicked(f ? URL.createObjectURL(f) : undefined); setFileName(f?.name ?? ""); if (f) setRemove(false); }} />
          <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => input.current?.click()}><Upload size={14} />{shown ? "เปลี่ยนรูป" : "เลือกรูป"}</Button>
          {fileName && <span className={s.hint}>{fileName}</span>}
          {(current || picked) && !disabled && (
            <label className={s.check}>
              <input type="checkbox" name={nameRemove} checked={remove} onChange={(e) => { setRemove(e.target.checked); if (e.target.checked) { setPicked(undefined); setFileName(""); if (input.current) input.current.value = ""; } }} /> ลบรูปนี้
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

export function DocumentSettingsForm({ docs, branchId, hasOverride, canEdit, assetVersion }: { docs: DocSettings; branchId: string; hasOverride: boolean; canEdit: boolean; assetVersion: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [resetPending, startReset] = useTransition();
  const { state, pending, formProps } = useServerForm(saveDocumentSettings, initial, undefined, "บันทึกการตั้งค่าเอกสารแล้ว", { title: "บันทึกการตั้งค่าเอกสาร?", description: "พนักงานจะเห็นหัวกระดาษ ลายเซ็น และข้อความใหม่ทันที รวมถึงสลิปที่ปิดงวดไปแล้ว" });
  const saved = useMemo(() => toV(docs), [docs]);
  const [v, setV] = useState<V>(saved);
  const [tab, setTab] = useState<TabKey>("letterhead");
  const ver = `?${new URLSearchParams({ v: assetVersion, ...(branchId ? { branch: branchId } : {}) })}`;
  const curLogo = docs.logo ? `/api/doc-asset/logo${ver}` : undefined;
  const curSig = docs.signer.image ? `/api/doc-asset/signature${ver}` : undefined;
  const [logo, setLogo] = useState<string | undefined>(curLogo);
  const [sig, setSig] = useState<string | undefined>(curSig);
  const [rmLogo, setRmLogo] = useState(false);
  const [rmSig, setRmSig] = useState(false);
  const [uploadKey, setUploadKey] = useState(0); // remount the image fields to drop picked files
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const set = (k: keyof V) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));
  const dirty = (Object.keys(v) as (keyof V)[]).some((k) => v[k] !== saved[k]) || logo !== curLogo || sig !== curSig;
  const active = TABS.find((t) => t.key === tab)!;
  const savedChanged = (t: (typeof TABS)[number]) => t.fields.some((k) => v[k] !== saved[k]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const resetSection = async () => {
    if (!(await confirm({ title: `คืนค่าเริ่มต้น "${active.label}"?`, description: "ข้อความในส่วนนี้จะกลับเป็นค่าเริ่มต้นของระบบ (ยังไม่บันทึกจนกว่าจะกดบันทึก)", confirmLabel: "คืนค่าเริ่มต้น", tone: "danger" }))) return;
    setV((p) => ({ ...p, ...Object.fromEntries(active.fields.map((k) => [k, DEFAULTS[k]])) }));
    toast.success("คืนค่าเริ่มต้นแล้ว กดบันทึกเพื่อยืนยัน");
  };
  const revert = () => { setV(saved); setRmLogo(false); setRmSig(false); setUploadKey((n) => n + 1); };
  const resetBranch = async () => {
    if (!(await confirm({ title: "กลับไปใช้เทมเพลตกลาง?", description: "เทมเพลตเฉพาะสาขานี้จะถูกลบ และเอกสารของพนักงานสาขานี้จะใช้แบบกลาง", confirmLabel: "ใช้เทมเพลตกลาง", tone: "danger" }))) return;
    startReset(async () => {
      const error = await resetBranchDocumentSettings(branchId);
      if (error) toast.error("คืนค่าไม่สำเร็จ", error);
      else { toast.success("สาขานี้กลับไปใช้เทมเพลตกลางแล้ว"); router.refresh(); }
    });
  };
  const insertVar = (key: string) => {
    const field = tab === "salary" ? "certSalaryBody" : "certWorkBody";
    const el = bodyRef.current;
    const text = `{${key}}`;
    const cur = v[field];
    const [a, b] = el ? [el.selectionStart, el.selectionEnd] : [cur.length, cur.length];
    setV((p) => ({ ...p, [field]: cur.slice(0, a) + text + cur.slice(b) }));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(a + text.length, a + text.length); });
  };

  const head = { name: v.companyName, address: v.companyAddress, taxId: v.taxId, phone: v.phone, logo };
  const signature = sig;
  const certKind = tab === "salary" ? "salary" : "work";
  const certTitle = certKind === "salary" ? v.certSalaryTitle : v.certWorkTitle;
  const certBody = certKind === "salary" ? v.certSalaryBody : v.certWorkBody;
  const previewName = tab === "slip" ? "สลิปเงินเดือน" : certTitle;
  const ro = !canEdit;

  return (
    <form {...formProps} className={s.shell} onReset={(e) => e.preventDefault()}>
      <input type="hidden" name="branchId" value={branchId} />
      <div className={s.editor}>
        <div className={s.tabs} role="tablist" aria-label="ส่วนของเอกสาร">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" id={`tab-${t.key}`} aria-selected={tab === t.key} aria-controls={`panel-${t.key}`} className={s.tab} onClick={() => setTab(t.key)}>
              <t.icon size={16} />{t.label}{savedChanged(t) && <span className={s.dot} style={{ background: "#f59e0b" }} title="มีการแก้ไขที่ยังไม่บันทึก" />}
            </button>
          ))}
        </div>

        <section id="panel-letterhead" role="tabpanel" aria-labelledby="tab-letterhead" className={s.panel} hidden={tab !== "letterhead"}>
          <div className={s.sectionHead}><div><h3>หัวกระดาษ</h3><p>{TABS[0].blurb}</p></div>{canEdit && <Button type="button" variant="ghost" size="sm" onClick={resetSection}><RotateCcw size={14} />คืนค่าเริ่มต้น</Button>}</div>
          <div className={s.grid2}>
            <label className={s.full}><span className={s.chipLabel}>ชื่อบริษัท</span><input className={s.control} name="companyName" value={v.companyName} onChange={set("companyName")} maxLength={160} disabled={ro} /></label>
            <label className={s.full}><span className={s.chipLabel}>ที่อยู่</span><input className={s.control} name="companyAddress" value={v.companyAddress} onChange={set("companyAddress")} maxLength={400} disabled={ro} /></label>
            <label><span className={s.chipLabel}>เลขประจำตัวผู้เสียภาษี</span><input className={s.control} name="taxId" value={v.taxId} onChange={set("taxId")} maxLength={40} disabled={ro} placeholder="เช่น 0-1055-xxxxx-xx-x" /></label>
            <label><span className={s.chipLabel}>เบอร์โทร</span><input className={s.control} name="phone" value={v.phone} onChange={set("phone")} maxLength={40} disabled={ro} /></label>
          </div>
          <ImageField key={`logo${uploadKey}`} title="โลโก้บริษัท" hint="JPG / PNG / WebP ไม่เกิน 4 MB · แสดงเหนือชื่อบริษัท" current={curLogo} nameFile="logoFile" nameRemove="removeLogo" onPreview={setLogo} remove={rmLogo} setRemove={setRmLogo} disabled={ro} />
        </section>

        <section id="panel-signature" role="tabpanel" aria-labelledby="tab-signature" className={s.panel} hidden={tab !== "signature"}>
          <div className={s.sectionHead}><div><h3>ผู้ลงนามและลายเซ็น</h3><p>{TABS[1].blurb}</p></div>{canEdit && <Button type="button" variant="ghost" size="sm" onClick={resetSection}><RotateCcw size={14} />คืนค่าเริ่มต้น</Button>}</div>
          <div className={s.grid2}>
            <label><span className={s.chipLabel}>ชื่อผู้ลงนาม</span><input className={s.control} name="signerName" value={v.signerName} onChange={set("signerName")} maxLength={120} disabled={ro} /></label>
            <label><span className={s.chipLabel}>ตำแหน่ง</span><input className={s.control} name="signerTitle" value={v.signerTitle} onChange={set("signerTitle")} maxLength={120} disabled={ro} /></label>
          </div>
          <ImageField key={`sig${uploadKey}`} title="รูปลายเซ็น" hint="แนะนำ PNG พื้นหลังโปร่งใส · แสดงเหนือชื่อผู้ลงนามและเหนือช่อง “ผู้จ่ายเงิน” ในสลิป ถ้าไม่ใส่จะเป็นเส้นประให้เซ็นเอง" current={curSig} nameFile="signatureFile" nameRemove="removeSignature" onPreview={setSig} remove={rmSig} setRemove={setRmSig} disabled={ro} />
        </section>

        {(["work", "salary"] as const).map((k) => {
          const T = TABS.find((x) => x.key === k)!;
          const tk = k === "work" ? "certWorkTitle" : "certSalaryTitle";
          const bk = k === "work" ? "certWorkBody" : "certSalaryBody";
          return (
            <section key={k} id={`panel-${k}`} role="tabpanel" aria-labelledby={`tab-${k}`} className={s.panel} hidden={tab !== k}>
              <div className={s.sectionHead}><div><h3>{k === "work" ? "หนังสือรับรองการทำงาน" : "หนังสือรับรองเงินเดือน"}</h3><p>{T.blurb}</p></div>{canEdit && <Button type="button" variant="ghost" size="sm" onClick={resetSection}><RotateCcw size={14} />คืนค่าเริ่มต้น</Button>}</div>
              <label><span className={s.chipLabel}>หัวเรื่อง</span><input className={s.control} name={tk} value={v[tk]} onChange={set(tk)} maxLength={120} disabled={ro} /></label>
              <label>
                <span className={s.chipLabel}>เนื้อหา</span>
                <textarea ref={tab === k ? bodyRef : undefined} className={s.area} name={bk} value={v[bk]} onChange={set(bk)} maxLength={4000} rows={10} disabled={ro} />
                <p className={s.hint} style={{ marginTop: 6 }}>ขึ้นบรรทัดใหม่ = ย่อหน้าใหม่ · ใส่ <code>**ข้อความ**</code> เพื่อทำตัวหนา</p>
              </label>
              {canEdit && (
                <div>
                  <div className={s.chipLabel}>แทรกข้อมูลอัตโนมัติ (คลิกเพื่อแทรกที่ตำแหน่งเคอร์เซอร์)</div>
                  <div className={s.chips}>{TEMPLATE_VARS.map((x) => <button key={x.key} type="button" className={s.chip} title={x.label} onClick={() => insertVar(x.key)}>{x.label.replace(/ \(.*\)$/, "")}</button>)}</div>
                </div>
              )}
            </section>
          );
        })}

        <section id="panel-slip" role="tabpanel" aria-labelledby="tab-slip" className={s.panel} hidden={tab !== "slip"}>
          <div className={s.sectionHead}><div><h3>สลิปเงินเดือน</h3><p>{TABS[4].blurb}</p></div>{canEdit && <Button type="button" variant="ghost" size="sm" onClick={resetSection}><RotateCcw size={14} />คืนค่าเริ่มต้น</Button>}</div>
          <div className={s.grid2}>
            <label className={s.full}><span className={s.chipLabel}>หัวเอกสาร</span><input className={s.control} name="slipTitle" value={v.slipTitle} onChange={set("slipTitle")} maxLength={120} disabled={ro} /></label>
            <label><span className={s.chipLabel}>ป้ายช่องลายเซ็นซ้าย</span><input className={s.control} name="receiverLabel" value={v.receiverLabel} onChange={set("receiverLabel")} maxLength={60} disabled={ro} /></label>
            <label><span className={s.chipLabel}>ป้ายช่องลายเซ็นขวา</span><input className={s.control} name="payerLabel" value={v.payerLabel} onChange={set("payerLabel")} maxLength={60} disabled={ro} /></label>
            <label className={s.full}><span className={s.chipLabel}>ข้อความท้ายเอกสาร</span><input className={s.control} name="slipFooter" value={v.slipFooter} onChange={set("slipFooter")} maxLength={300} disabled={ro} /></label>
          </div>
          <p className={s.hint}>รายการรายได้/รายการหักมาจากการปิดงวดเงินเดือนอัตโนมัติ (แก้ที่หน้าเงินเดือน) สลิปที่ปิดงวดไปแล้วจะแสดงหัวกระดาษและข้อความล่าสุดนี้</p>
        </section>

        {canEdit && (
          <div className={s.bar}>
            {state.error ? <p className={s.error} role="alert">{state.error}</p> : <span className={`${s.status} ${dirty ? s.dirty : ""}`}><i className={s.dot} />{dirty ? "มีการแก้ไขที่ยังไม่บันทึก" : branchId && !hasOverride ? "ยังไม่ได้สร้างเทมเพลตเฉพาะสาขา" : "ไม่มีการแก้ไข"}</span>}
            {branchId && hasOverride && <Button type="button" variant="ghost" disabled={resetPending || pending} onClick={resetBranch}>ใช้แบบกลาง</Button>}
            <Button type="button" variant="ghost" disabled={!dirty || pending} onClick={revert}><RotateCcw size={16} />ยกเลิกการแก้ไข</Button>
            <Button disabled={pending || resetPending || (!dirty && !(branchId && !hasOverride))}>{pending ? "กำลังบันทึก…" : branchId && !hasOverride ? "สร้างเทมเพลตสาขา" : "บันทึก"}</Button>
          </div>
        )}
      </div>

      <aside className={s.preview} aria-label="ตัวอย่างเอกสาร">
        <div className={s.previewHead}><strong>ตัวอย่าง · {previewName}</strong><span>ข้อมูลสมมติ</span></div>
        <div className={s.stage}>
          {tab === "slip"
            ? <SlipPreview head={head} title={v.slipTitle} footer={v.slipFooter} receiver={v.receiverLabel} payer={v.payerLabel} signature={signature} />
            : <CertificatePreview head={head} title={certTitle} paragraphs={fillTemplate(certBody, { ...SAMPLE_VARS, company: v.companyName })} signerName={v.signerName} signerTitle={v.signerTitle} signature={signature} />}
        </div>
      </aside>
    </form>
  );
}
