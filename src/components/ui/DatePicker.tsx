"use client";

import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/lib/cx";
import { bangkokDate } from "@/lib/format";
import s from "./DatePicker.module.css";

const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const WEEK = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (v: string) => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(v); return m ? { y: +m[1], m: +m[2] - 1, d: m[3] ? +m[3] : 1 } : null; };

type Props = {
  name?: string;
  /** "date" → YYYY-MM-DD (default), "month" → YYYY-MM. */
  mode?: "date" | "month";
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
};

/**
 * Thai-language (Buddhist era) date / month picker. Drop-in for <input type="date|month">: the value travels
 * in a hidden input, so native forms, FormData and form.reset() keep working.
 */
export function DatePicker({ name, mode = "date", value, defaultValue = "", onChange, min, max, required, disabled, placeholder, className, style, "aria-label": ariaLabel }: Props) {
  const initial = defaultValue;
  const [inner, setInner] = useState(initial);
  const current = value !== undefined ? value : inner;
  const sel = parse(current);
  const today = bangkokDate();
  const t = parse(today)!;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: sel?.y ?? t.y, m: sel?.m ?? t.m });
  const [months, setMonths] = useState(mode === "month"); // month grid instead of the day grid
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const id = useId();

  const emit = useCallback((v: string) => {
    setInner(v);
    onChange?.({ target: { value: v, name } } as unknown as ChangeEvent<HTMLInputElement>);
  }, [name, onChange]);

  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onReset = () => setInner(initial);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  const toggle = () => {
    if (disabled) return;
    if (!open) {
      const p = parse(current) ?? t;
      setView({ y: p.y, m: p.m });
      setMonths(mode === "month");
      setContainer(trigger.current?.closest("dialog") ?? document.body);
    }
    setOpen(!open);
  };

  // Place the panel under the field (or above when there is no room); follow scroll/resize while open.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = trigger.current?.getBoundingClientRect();
      const h = panel.current?.offsetHeight ?? 340;
      if (!r) return;
      const below = window.innerHeight - r.bottom;
      const top = below >= h + 12 || r.top < h + 12 ? r.bottom + 6 : r.top - h - 6;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - 300 - 8));
      setPos({ top: Math.max(8, top), left });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open, months, view]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const el = e.target as Node;
      if (!panel.current?.contains(el) && !trigger.current?.contains(el)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key, true); };
  }, [open]);

  const outOfRange = (v: string) => (min !== undefined && v < min.slice(0, v.length)) || (max !== undefined && v > max.slice(0, v.length));
  const pick = (v: string) => { emit(v); setOpen(false); trigger.current?.focus(); };
  const shiftMonth = (delta: number) => { const d = new Date(view.y, view.m + delta, 1); setView({ y: d.getFullYear(), m: d.getMonth() }); };

  const label = sel
    ? mode === "month" ? `${MONTHS[sel.m]} ${sel.y + 543}` : `${sel.d} ${MONTHS_SHORT[sel.m]} ${sel.y + 543}`
    : "";

  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <span className={s.wrap}>
      <button ref={trigger} type="button" className={cx(s.trigger, className)} style={style} onClick={toggle} disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={ariaLabel}>
        <CalendarDays size={16} className={s.icon} />
        <span className={label ? s.value : s.placeholder}>{label || placeholder || (mode === "month" ? "เลือกเดือน" : "เลือกวันที่")}</span>
      </button>
      {required
        ? <input ref={hidden} name={name} value={current} onChange={() => {}} required tabIndex={-1} aria-hidden className={s.proxy} />
        : <input ref={hidden} type="hidden" name={name} value={current} readOnly />}
      {open && container && createPortal(
        <div ref={panel} id={id} role="dialog" aria-label={mode === "month" ? "เลือกเดือน" : "เลือกวันที่"} className={s.panel} style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? "visible" : "hidden" }}>
          <div className={s.head}>
            <button type="button" className={s.nav} onClick={() => (months ? setView({ ...view, y: view.y - 1 }) : shiftMonth(-1))} aria-label="ก่อนหน้า"><ChevronLeft size={16} /></button>
            <button type="button" className={s.title} onClick={() => mode === "date" && setMonths(!months)} aria-live="polite">
              {months ? `${view.y + 543}` : `${MONTHS[view.m]} ${view.y + 543}`}
            </button>
            <button type="button" className={s.nav} onClick={() => (months ? setView({ ...view, y: view.y + 1 }) : shiftMonth(1))} aria-label="ถัดไป"><ChevronRight size={16} /></button>
          </div>
          {months ? (
            <div className={s.months}>
              {MONTHS_SHORT.map((m, i) => {
                const v = iso(view.y, i, 1).slice(0, 7);
                const chosen = sel?.y === view.y && sel.m === i;
                return (
                  <button key={m} type="button" disabled={outOfRange(v)} className={cx(s.cell, chosen && mode === "month" && s.selected, !chosen && t.y === view.y && t.m === i && s.today)}
                    onClick={() => (mode === "month" ? pick(v) : (setView({ ...view, m: i }), setMonths(false)))}>{m}</button>
                );
              })}
            </div>
          ) : (
            <>
              <div className={s.week}>{WEEK.map((w, i) => <span key={w} className={i === 0 ? s.sun : undefined}>{w}</span>)}</div>
              <div className={s.days}>
                {cells.map((d, i) => {
                  if (d === null) return <span key={`e${i}`} />;
                  const v = iso(view.y, view.m, d);
                  const chosen = v === current;
                  return (
                    <button key={v} type="button" disabled={outOfRange(v)} className={cx(s.cell, chosen && s.selected, !chosen && v === today && s.today)} onClick={() => pick(v)} aria-label={`${d} ${MONTHS[view.m]} ${view.y + 543}`} aria-pressed={chosen}>{d}</button>
                  );
                })}
              </div>
            </>
          )}
          <div className={s.foot}>
            <button type="button" className={s.link} disabled={outOfRange(mode === "month" ? today.slice(0, 7) : today)} onClick={() => pick(mode === "month" ? today.slice(0, 7) : today)}>{mode === "month" ? "เดือนนี้" : "วันนี้"}</button>
            {!required && current && <button type="button" className={s.link} onClick={() => pick("")}><X size={12} /> ล้าง</button>}
          </div>
        </div>,
        container,
      )}
    </span>
  );
}
