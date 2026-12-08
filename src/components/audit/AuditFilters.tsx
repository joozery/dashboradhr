import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { AUDIT_ACTIONS } from "@/lib/audit-labels";
import s from "@/components/employees/EmployeeFilters.module.css";

export function AuditFilters({ values, resultCount }: { values: { action?: string; user?: string }; resultCount: number }) {
  return (
    <form method="get" className={s.bar}>
      <div className={s.search}>
        <Search size={16} className={s.icon} />
        <Input name="user" defaultValue={values.user} placeholder="ชื่อผู้ใช้ เช่น hr" aria-label="ผู้ใช้" style={{ paddingLeft: 36 }} />
      </div>
      <Select name="action" defaultValue={values.action ?? ""} aria-label="การกระทำ" className={s.select}>
        <option value="">ทุกการกระทำ</option>
        {Object.entries(AUDIT_ACTIONS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </Select>
      <Button variant="secondary">ใช้ตัวกรอง</Button>
      {(values.action || values.user) && <ButtonLink href="/audit" variant="ghost">ล้าง</ButtonLink>}
      <span className={s.count}>{resultCount} รายการ</span>
    </form>
  );
}
