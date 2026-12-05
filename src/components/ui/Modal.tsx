"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import s from "./Modal.module.css";

/** Native <dialog>: focus trap, Esc to close and backdrop come from the browser. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={ref} className={s.dialog} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className={s.head}>
        <h2 className={s.title}>{title}</h2>
        <button type="button" className={s.close} onClick={onClose} aria-label="ปิด"><X size={18} /></button>
      </div>
      <div className={s.body}>{children}</div>
    </dialog>
  );
}
