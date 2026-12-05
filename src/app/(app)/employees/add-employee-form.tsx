"use client";

import { useActionState } from "react";
import { addEmployee } from "./actions";

export function AddEmployeeForm({ branches }: { branches: { id: string; name: string }[] }) {
  const [error, action, pending] = useActionState(addEmployee, "");
  return (
    <form action={action} className="form">
      <label>รหัสพนักงาน<input name="code" placeholder="EMP007" required /></label>
      <label>คำนำหน้า<select name="prefix"><option>นาย</option><option>นางสาว</option><option>นาง</option></select></label>
      <label>ชื่อ<input name="firstName" required /></label>
      <label>นามสกุล<input name="lastName" required /></label>
      <label>ชื่อเล่น<input name="nickname" /></label>
      <label>ตำแหน่ง<input name="position" defaultValue="พนักงานขาย" required /></label>
      <label>สาขา<select name="branchId">{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <label>วันเริ่มงาน<input type="date" name="startDate" required /></label>
      <label>เงินเดือน<input type="number" name="salary" min={0} required /></label>
      <label>เบอร์โทร<input name="phone" /></label>
      <label>วันหยุดประจำสัปดาห์
        <select name="dayOff">{["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"].map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
      </label>
      <button disabled={pending}>{pending ? "กำลังบันทึก…" : "เพิ่มพนักงาน"}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
