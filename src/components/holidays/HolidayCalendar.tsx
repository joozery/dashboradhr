"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import Link from "next/link";
import { useCallback, useState } from "react";
import { deleteHoliday, saveHoliday, type FormState } from "@/app/(app)/settings/actions";
import { useConfirm, useToast } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { cx } from "@/lib/cx";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";
import s from "./HolidayCalendar.module.css";
import hf from "./HolidayForm.module.css";
import type { HolidayRow } from "./HolidayDialog";

const initial: FormState = { error: "", saved: 0 };
const DOW = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const iso = (d: Date) => d.toISOString().slice(0, 10);
const shiftMonth = (ym: string, n: number) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return iso(d).slice(0, 7); };

/** Weeks (Sunday first) covering the month, each day as YYYY-MM-DD. */
function weeks(ym: string) {
  const first = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1));
  const start = new Date(first); start.setUTCDate(1 - first.getUTCDay());
  const last = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0));
  const count = Math.ceil((first.getUTCDay() + last.getUTCDate()) / 7);
  return Array.from({ length: count * 7 }, (_, i) => iso(new Date(start.getTime() + i * 86400e3)));
}

type Target = { date: string; holiday?: HolidayRow };

function Editor({ target, onDone }: { target: Target; onDone: () => void }) {
  const { state, pending, formProps } = useServerForm(saveHoliday, initial, onDone, target.holiday ? "แก้ไขวันหยุดแล้ว" : "เพิ่มวันหยุดแล้ว", (d) => ({ title: target.holiday ? `บันทึกการแก้ไขวันหยุด "${String(d.get("name") ?? "").trim()}"?` : `เพิ่มวันหยุด "${String(d.get("name") ?? "").trim()}"?`, description: "ปฏิทินของพนักงานทุกคนจะเปลี่ยนตาม และไม่นับเป็นวันขาดงาน" }));
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const h = target.holiday;
  return (
    <form {...formProps} className={`${f.form} ${hf.form}`}>
      {h && <input type="hidden" name="id" value={h.date} />}
      <Field label="วันที่" className={f.full}><DatePicker name="date" defaultValue={target.date} required /></Field>
      <Field label="ชื่อวันหยุด" className={f.full}><Input name="name" defaultValue={h?.name} maxLength={80} placeholder="เช่น วันสงกรานต์" autoFocus required /></Field>
      <div className={`${f.full} ${s.footer}`}>
        {state.error && <p className={`${f.error} ${s.error}`} role="alert">{state.error}</p>}
        {h && (
          <Button type="button" variant="danger" disabled={pending || deleting} onClick={async () => {
            if (!(await confirm({ title: `ลบวันหยุด "${h.name}"?`, description: `วันที่ ${h.date} จะถูกลบออกจากวันหยุดบริษัท`, confirmLabel: "ลบ", tone: "danger" }))) return;
            setDeleting(true);
            const ok = toast.fromResult(await deleteHoliday(h.date), "ลบวันหยุดแล้ว");
            setDeleting(false);
            if (ok) onDone();
          }}>ลบ</Button>
        )}
        <Button disabled={pending || deleting}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
      </div>
    </form>
  );
}

export function HolidayCalendar({ month, holidays, today, canEdit }: { month: string; holidays: HolidayRow[]; today: string; canEdit: boolean }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [opens, setOpens] = useState(0);
  const byDate = new Map(holidays.map((h) => [h.date, h]));
  const close = useCallback(() => setTarget(null), []);
  const open = (t: Target) => { setOpens((n) => n + 1); setTarget(t); };
  const title = new Date(`${month}-01T12:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", month: "long", year: "numeric" });
  const href = (ym: string) => `/holidays?view=calendar&month=${ym}`;

  return (
    <section className={s.card} aria-label={`ปฏิทิน ${title}`}>
      <div className={s.bar}>
        <h2 className={s.title}>{title}</h2>
        <div className={s.nav}>
          <Link className={s.todayBtn} href={href(today.slice(0, 7))}>วันนี้</Link>
          <Link className={s.iconBtn} href={href(shiftMonth(month, -1))} aria-label="เดือนก่อนหน้า"><ChevronLeft size={18} /></Link>
          <Link className={s.iconBtn} href={href(shiftMonth(month, 1))} aria-label="เดือนถัดไป"><ChevronRight size={18} /></Link>
        </div>
      </div>
      <div className={s.grid}>
        {DOW.map((d, i) => <div key={d} className={cx(s.dow, (i === 0 || i === 6) && s.we)}>{d}</div>)}
        {weeks(month).map((date, i) => {
          const h = byDate.get(date);
          const we = i % 7 === 0 || i % 7 === 6;
          const cls = cx(s.cell, date.slice(0, 7) !== month && s.out, we && s.weekend, date === today && s.isToday, date < today && s.past, canEdit && s.editable);
          const day = <span className={s.num}>{Number(date.slice(8))}</span>;
          const chip = h && (canEdit
            ? <button type="button" className={s.chip} title={h.name} onClick={(e) => { e.stopPropagation(); open({ date, holiday: h }); }}>{h.name}</button>
            : <span className={s.chip} title={h.name}>{h.name}</span>);
          return canEdit ? (
            <div key={date} className={cls} role="button" tabIndex={0} aria-label={h ? `${h.name} ${date}` : `เพิ่มวันหยุด ${date}`}
              onClick={() => open(h ? { date, holiday: h } : { date })}
              onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); open(h ? { date, holiday: h } : { date }); } }}>
              {day}{chip}{!h && <span className={s.plus} aria-hidden><Plus size={14} /></span>}
            </div>
          ) : <div key={date} className={cls}>{day}{chip}</div>;
        })}
      </div>
      <div className={s.legend}>
        <span><i />วันหยุดบริษัท</span><span><i className="grey" style={{ background: "#eceef2" }} />ผ่านไปแล้ว</span><span><i className="dark" style={{ background: "var(--ink)", borderRadius: "50%" }} />วันนี้</span>
        {canEdit && <span>คลิกที่วันที่เพื่อเพิ่มวันหยุด · คลิกที่ชื่อเพื่อแก้ไขหรือลบ</span>}
      </div>
      <Modal open={target !== null} onClose={close} title={target?.holiday ? `แก้ไข ${target.holiday.name}` : "เพิ่มวันหยุดบริษัท"}>
        {target && <Editor key={opens} target={target} onDone={close} />}
      </Modal>
    </section>
  );
}
