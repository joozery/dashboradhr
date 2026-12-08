"use client";

import { Download, Eye } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ProofUpload } from "./ProofUpload";
import s from "./Requests.module.css";

/** Transfer slip of an approved advance: view it in a modal (image or PDF), download or replace it. */
export function ProofViewer({ id, proof, who, amount }: { id: string; proof?: { name: string; type: string }; who: string; amount: string }) {
  const [open, setOpen] = useState(false);
  const src = `/requests/${id}/proof`;
  if (!proof) return <ProofUpload id={id} hasProof={false} />;
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}><Eye size={14} />ดูสลิปโอน</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="สลิปการโอนเงินเบิก">
        <div className={s.proofModal}>
          <div className={s.proofMeta}><strong>{who}</strong><span>฿{amount}</span><span className={s.file}>{proof.name}</span></div>
          <div className={s.proofStage}>
            {open && (proof.type === "application/pdf"
              ? <iframe src={src} title="สลิปโอน" className={s.proofPdf} />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={src} alt={`สลิปโอนของ ${who}`} className={s.proofImg} />)}
          </div>
          <div className={s.proofActions}>
            <ProofUpload id={id} hasProof />
            <ButtonLink href={`${src}?download=1`} variant="secondary" size="sm" external download><Download size={14} />ดาวน์โหลด</ButtonLink>
          </div>
        </div>
      </Modal>
    </>
  );
}
