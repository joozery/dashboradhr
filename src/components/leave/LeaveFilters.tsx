import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { ACTIVE_LEAVE_TYPES } from "@/lib/config";
import s from "@/components/employees/EmployeeFilters.module.css";

export function LeaveFilters({ values, resultCount }: { values: { q?: string; type?: string; status?: string }; resultCount: number }) {
  const filtered = Boolean(values.q || values.type);
  return (
    <form method="get" className={s.bar}>
      {values.status && <input type="hidden" name="status" value={values.status} />}
      <div className={s.search}>
        <Search size={16} className={s.icon} />
        <Input name="q" defaultValue={values.q} placeholder="ค้นหาชื่อหรือรหัสพนักงาน" aria-label="ค้นหา" style={{ paddingLeft: 36 }} />
      </div>
      <Select name="type" defaultValue={values.type ?? ""} aria-label="ประเภทการลา" className={s.select}>
        <option value="">ทุกประเภท</option>
        {Object.entries(ACTIVE_LEAVE_TYPES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </Select>
      <Button variant="secondary">ใช้ตัวกรอง</Button>
      {filtered && <ButtonLink href={values.status ? `/leave?status=${values.status}` : "/leave"} variant="ghost">ล้าง</ButtonLink>}
      <span className={s.count}>{resultCount} รายการ</span>
    </form>
  );
}
