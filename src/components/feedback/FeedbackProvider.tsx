"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, CircleX, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import s from "./Feedback.module.css";

/**
 * One place for feedback to the user. Mounted once in the root layout.
 *   const toast = useToast();      toast.success("บันทึกแล้ว"); toast.error("ไม่สำเร็จ", "รายละเอียด");
 *   toast.fromResult(await action(), "ลบแล้ว")   // action returns an error string, "" = ok
 *   const confirm = useConfirm();  if (await confirm({ title: "ลบรายการนี้?", tone: "danger" })) { … }
 */

type Tone = "success" | "error" | "warning" | "info";
type ToastItem = { id: number; tone: Tone; title: string; description?: string; duration: number };
type ToastOptions = { description?: string; duration?: number };

export type ConfirmOptions = { title: string; description?: string; confirmLabel?: string; cancelLabel?: string; tone?: "default" | "danger" };

export type Toaster = {
  show: (tone: Tone, title: string, options?: ToastOptions) => number;
  success: (title: string, description?: string) => number;
  error: (title: string, description?: string) => number;
  warning: (title: string, description?: string) => number;
  info: (title: string, description?: string) => number;
  /** Server actions here return "" on success or an error message. Shows the matching toast; returns true when ok. */
  fromResult: (error: string, successTitle: string) => boolean;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<Toaster | null>(null);
const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <FeedbackProvider>");
  return ctx;
};
export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside <FeedbackProvider>");
  return ctx;
};

const ICONS = { success: CircleCheck, error: CircleX, warning: TriangleAlert, info: Info } as const;

function Toast({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const Icon = ICONS[item.tone];
  const left = useRef(item.duration);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = useCallback(() => { startedAt.current = Date.now(); timer.current = setTimeout(onClose, left.current); }, [onClose]);
  const pause = () => { clearTimeout(timer.current); left.current -= Date.now() - startedAt.current; };
  useEffect(() => { start(); return () => clearTimeout(timer.current); }, [start]);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={cx(s.toast, s[item.tone])}
      role={item.tone === "error" ? "alert" : "status"}
      onMouseEnter={pause}
      onMouseLeave={start}
    >
      <span className={s.icon}><Icon size={18} /></span>
      <div>
        <p className={s.title}>{item.title}</p>
        {item.description && <p className={s.desc}>{item.description}</p>}
      </div>
      <button type="button" className={s.close} onClick={onClose} aria-label="ปิดการแจ้งเตือน"><X size={16} /></button>
      <span className={s.bar} style={{ animationDuration: `${item.duration}ms` }} aria-hidden />
    </motion.li>
  );
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const viewport = useRef<HTMLDivElement>(null);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const show = useCallback<Toaster["show"]>((tone, title, options) => {
    const id = nextId.current++;
    const duration = options?.duration ?? (tone === "error" ? 7000 : 4000);
    setToasts((list) => [...list.slice(-3), { id, tone, title, description: options?.description, duration }]);
    return id;
  }, []);
  const toaster = useMemo<Toaster>(() => ({
    show,
    success: (title, description) => show("success", title, { description }),
    error: (title, description) => show("error", title, { description }),
    warning: (title, description) => show("warning", title, { description }),
    info: (title, description) => show("info", title, { description }),
    fromResult: (error, successTitle) => { if (error) { show("error", error); return false; } show("success", successTitle); return true; },
    dismiss,
  }), [show, dismiss]);

  // The viewport is a popover so it sits in the browser's top layer: toasts stay visible above an open <dialog>.
  useEffect(() => {
    const el = viewport.current;
    if (!el || toasts.length === 0 || typeof el.showPopover !== "function") return;
    try { if (el.matches(":popover-open")) el.hidePopover(); el.showPopover(); } catch { /* unsupported: falls back to normal stacking */ }
  }, [toasts.length]);

  // ---- confirm ----
  const [asking, setAsking] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setAsking(options);
  }), []);
  useEffect(() => {
    const el = dialog.current;
    if (asking && el && !el.open) el.showModal();
  }, [asking]);
  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = undefined;
    dialog.current?.close();
    setAsking(null);
  };
  const danger = asking?.tone === "danger";

  return (
    <ToastContext.Provider value={toaster}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <dialog ref={dialog} className={s.dialog} onCancel={(e) => { e.preventDefault(); answer(false); }} onClick={(e) => e.target === dialog.current && answer(false)} aria-labelledby="confirm-title">
          {asking && (
            <div className={s.confirm}>
              <div className={s.confirmHead}>
                <span className={cx(s.confirmIcon, danger && s.dangerIcon)}>{danger ? <TriangleAlert size={22} /> : <Info size={22} />}</span>
                <div>
                  <h2 id="confirm-title" className={s.confirmTitle}>{asking.title}</h2>
                  {asking.description && <p className={s.confirmDesc}>{asking.description}</p>}
                </div>
              </div>
              <div className={s.actions}>
                <Button type="button" variant="secondary" onClick={() => answer(false)} autoFocus>{asking.cancelLabel ?? "ยกเลิก"}</Button>
                <Button type="button" className={danger ? s.dangerBtn : undefined} onClick={() => answer(true)}>{asking.confirmLabel ?? "ยืนยัน"}</Button>
              </div>
            </div>
          )}
        </dialog>
        <div ref={viewport} popover="manual" className={s.viewport} aria-live="polite">
          <ul className={s.list}>
            <AnimatePresence initial={false}>
              {toasts.map((t) => <Toast key={t.id} item={t} onClose={() => dismiss(t.id)} />)}
            </AnimatePresence>
          </ul>
        </div>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}
