"use client";

import { Dices } from "lucide-react";
import { DatePicker } from "@/components/ui/DatePicker";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { createEmployee, updateEmployee, type EmployeeFormState } from "@/app/(app)/employees/actions";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { BANK_LIST, bankBrand } from "@/lib/config";
import { DAY_NAMES } from "@/lib/format";
import { randomPassword } from "@/lib/random-password";
import { useServerForm } from "@/lib/use-server-form";
import s from "./EmployeeForm.module.css";

const initial: EmployeeFormState = { error: "", saved: 0 };

export type EmployeeFormValues = {
  id: string; code: string; prefix: string; firstName: string; lastName: string; nickname: string; phone: string; idCard: string;
  shiftStart: string; shiftEnd: string; department: string; emergencyName: string; emergencyPhone: string; emergencyRelation: string; position: string; branchId: string; startDate: string; dayOff: number; salary: number; positionAllowance: number; diligenceAllowance: number; bankName: string; bankAccount: string;
};

/** Create (no `values`) or edit (`values`). Creating also sets the employee-app login; editing never touches it. */
export function EmployeeForm({ branches, values, successHref, cancelHref, hidePay = false }: { branches: { id: string; name: string }[]; values?: EmployeeFormValues; successHref: string; cancelHref: string; hidePay?: boolean }) {
  const router = useRouter();
  const { state, pending, formProps } = useServerForm(values ? updateEmployee : createEmployee, initial, () => router.push(successHref), undefined, (d) => { const who = `${String(d.get("firstName") ?? "").trim()} ${String(d.get("lastName") ?? "").trim()}`; return values ? { title: `บันทึกการแก้ไขข้อมูลของ ${who}?`, description: "การเปลี่ยนเงินเดือนหรือสาขามีผลกับการคำนวณเงินเดือนที่ยังไม่ปิดงวด" } : { title: `เพิ่มพนักงาน ${who}?`, description: "ระบบจะสร้างบัญชีเข้าใช้แอปให้พนักงานตามรหัสผ่านที่ตั้งไว้" }; });
  const passwordRef = useRef<HTMLInputElement>(null);
  const v = values;

  return (
    <form {...formProps} className={s.form}>
      {v && <input type="hidden" name="id" value={v.id} />}

      {!v && (
        <fieldset className={s.group}>
          <legend>บัญชีเข้าใช้แอปพนักงาน</legend>
          <Field label="ชื่อผู้ใช้ (= รหัสพนักงาน)"><Input name="code" placeholder="EMP007" autoCapitalize="characters" autoComplete="off" required /></Field>
          <Field label="รหัสผ่านเริ่มต้น (8 ตัวอักษรขึ้นไป)">
            <div className={s.pw}>
              <Input ref={passwordRef} name="password" autoComplete="off" minLength={8} maxLength={100} required />
              <Button type="button" variant="secondary" onClick={() => { if (passwordRef.current) passwordRef.current.value = randomPassword(); }}><Dices size={16} />สุ่ม</Button>
            </div>
          </Field>
          <p className={`${s.full} muted`}>จดรหัสนี้แจ้งพนักงานก่อนกดบันทึก ระบบเก็บแบบเข้ารหัสและดูย้อนหลังไม่ได้ (ตั้งใหม่ได้ภายหลัง) พนักงานจะถูกบังคับเปลี่ยนรหัสเมื่อเข้าใช้ครั้งแรก</p>
        </fieldset>
      )}

      <fieldset className={s.group}>
        <legend>ข้อมูลส่วนตัว</legend>
        <Field label="คำนำหน้า"><Select name="prefix" defaultValue={v?.prefix ?? "นาย"}><option>นาย</option><option>นางสาว</option><option>นาง</option></Select></Field>
        <Field label="ชื่อเล่น"><Input name="nickname" defaultValue={v?.nickname} maxLength={30} /></Field>
        <Field label="ชื่อ"><Input name="firstName" defaultValue={v?.firstName} maxLength={60} required /></Field>
        <Field label="นามสกุล"><Input name="lastName" defaultValue={v?.lastName} maxLength={60} required /></Field>
        <Field label="เบอร์โทร"><Input name="phone" defaultValue={v?.phone} inputMode="tel" maxLength={30} /></Field>
        <Field label="เลขบัตรประชาชน (13 หลัก)"><Input name="idCard" defaultValue={v?.idCard} inputMode="numeric" maxLength={17} autoComplete="off" /></Field>
      </fieldset>

      <fieldset className={s.group}>
        <legend>ข้อมูลการทำงาน</legend>
        <Field label="ตำแหน่ง"><Input name="position" defaultValue={v?.position ?? "พนักงานขาย"} maxLength={60} required /></Field>
        <Field label="เวลาเข้ากะ (เว้นว่าง = ตามค่าบริษัท)"><Input type="time" name="shiftStart" defaultValue={v?.shiftStart} /></Field>
        <Field label="เวลาออกกะ"><Input type="time" name="shiftEnd" defaultValue={v?.shiftEnd} /></Field>
        <Field label="แผนก"><Input name="department" defaultValue={v?.department} maxLength={60} /></Field>
        <Field label="สาขา"><Select name="branchId" defaultValue={v?.branchId}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></Field>
        <Field label="วันเริ่มงาน"><DatePicker name="startDate" defaultValue={v?.startDate} required /></Field>
        <Field label="วันหยุดประจำสัปดาห์"><Select name="dayOff" defaultValue={v?.dayOff ?? 0}>{DAY_NAMES.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Field>
      </fieldset>

      <fieldset className={s.group}>
        <legend>ผู้ติดต่อฉุกเฉิน</legend>
        <Field label="ชื่อ-นามสกุล"><Input name="emergencyName" defaultValue={v?.emergencyName} maxLength={80} /></Field>
        <Field label="ความสัมพันธ์"><Input name="emergencyRelation" defaultValue={v?.emergencyRelation} maxLength={40} /></Field>
        <Field label="เบอร์โทร"><Input name="emergencyPhone" defaultValue={v?.emergencyPhone} inputMode="tel" maxLength={30} /></Field>
      </fieldset>

      <fieldset className={s.group}>
        <legend>เงินเดือนและบัญชีธนาคาร</legend>
        {!hidePay && <Field label="เงินเดือน (บาท)"><Input type="number" name="salary" min={0} defaultValue={v?.salary} required /></Field>}
        {!hidePay && <Field label="ค่าตำแหน่ง (บาท)"><Input type="number" name="positionAllowance" min={0} defaultValue={v?.positionAllowance ?? 0} /></Field>}
        {!hidePay && <Field label="เบี้ยขยัน (บาท)"><Input type="number" name="diligenceAllowance" min={0} step="0.01" defaultValue={v?.diligenceAllowance ?? 0} /></Field>}
        <Field label="ธนาคาร"><Select name="bankName" defaultValue={v?.bankName ?? ""}><option value="">ไม่ระบุ</option>{BANK_LIST.map((b) => <option key={b.name} value={b.name} data-logo={bankBrand(b.name)?.src} data-color={bankBrand(b.name)?.color}>{b.name}</option>)}</Select></Field>
        <Field label="เลขบัญชี"><Input name="bankAccount" defaultValue={v?.bankAccount} inputMode="numeric" maxLength={20} autoComplete="off" /></Field>
      </fieldset>

      <div className={s.footer}>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <ButtonLink href={cancelHref} variant="ghost">ยกเลิก</ButtonLink>
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : v ? "บันทึกการแก้ไข" : "เพิ่มพนักงาน"}</Button>
      </div>
    </form>
  );
}
