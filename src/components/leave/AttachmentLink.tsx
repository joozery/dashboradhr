"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import s from "./LeaveTable.module.css";

/** Shows a leave attachment (medical certificate) in a modal instead of a new tab. The file is only requested once opened, so each view is logged once. */
export function AttachmentLink({ src, name, type, className = s.note }: { src: string; name: string; type: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false); // portal only after hydration
  useEffect(() => setMounted(true), []);
  return (
    <>
      <button type="button" className={className} style={{ display: "block", background: "none", border: 0, padding: 0, cursor: "pointer", textAlign: "left", textDecoration: "underline", font: "inherit", fontSize: 12 }} onClick={() => setOpen(true)}>
        📎 {name}
      </button>
      {/* Rendered on <body>: inside a table cell the dialog would inherit the cell's nowrap/flex styles. */}
      {mounted && createPortal(<Modal open={open} onClose={() => setOpen(false)} title={name}>
        {open && (type === "application/pdf"
          // eslint-disable-next-line @next/next/no-img-element
          ? <iframe src={src} title={name} style={{ width: "100%", height: "70dvh", border: 0, borderRadius: 8 }} />
          : <img src={src} alt={name} style={{ display: "block", maxWidth: "100%", maxHeight: "70dvh", margin: "0 auto", borderRadius: 8 }} />)}
        <p style={{ marginTop: 12, fontSize: 13 }}><a href={src} target="_blank" rel="noreferrer">เปิดในแท็บใหม่</a></p>
      </Modal>, document.body)}
    </>
  );
}
