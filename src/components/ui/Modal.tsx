"use client";

import { X } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EASE_OUT } from "@/components/motion/easing";
import s from "./Modal.module.css";

/** Native <dialog>: focus trap, Esc to close and backdrop come from the browser. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opens, setOpens] = useState(0); // new key on every open so the panel animates in again
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) { setOpens((n) => n + 1); el.showModal(); }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog ref={ref} className={s.dialog} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <motion.div key={opens} initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.28, ease: EASE_OUT }}>
      <div className={s.head}>
        <h2 className={s.title}>{title}</h2>
        <button type="button" className={s.close} onClick={onClose} aria-label="ปิด"><X size={18} /></button>
      </div>
      <div className={s.body}>{children}</div>
      </motion.div>
    </dialog>
  );
}
