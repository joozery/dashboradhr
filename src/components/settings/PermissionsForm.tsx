"use client";

import { saveSalaryVisibility, type FormState } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/Button";
import { useServerForm } from "@/lib/use-server-form";
import f from "@/components/leave/LeaveForm.module.css";

const initial: FormState = { error: "", saved: 0 };

export function PermissionsForm({ hrSeesSalary }: { hrSeesSalary: boolean }) {
  const { state, pending, formProps } = useServerForm(saveSalaryVisibility, initial, undefined, "บันทึกสิทธิ์แล้ว", { title: "เปลี่ยนสิทธิ์การมองเห็นเงินเดือนของ HR?", description: "มีผลทันทีกับผู้ใช้ HR ทุกคน" });
  return (
    <form {...formProps} style={{ display: "grid", gap: 12, maxWidth: 560 }}>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
        <input type="checkbox" name="hrSeesSalary" defaultChecked={hrSeesSalary} style={{ marginTop: 4 }} />
        <span><strong>ให้ HR เห็นตัวเลขเงินเดือน</strong><br /><span className="muted" style={{ fontSize: 13 }}>ปิด = ในหน้าพนักงานและภาพรวม HR จะเห็นเป็น ●●●●●● และแก้เงินเดือนไม่ได้ (ผู้บริหารเห็นและแก้ได้เสมอ) หน้าเงินเดือนยังใช้งานได้ตามปกติ เพราะ HR ต้องใช้ทำงวดเงินเดือน</span></span>
      </label>
      <div className={f.footer}>
        {state.error && <p className={f.error} role="alert">{state.error}</p>}
        <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
      </div>
    </form>
  );
}
