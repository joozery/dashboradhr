import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { REQUEST_KINDS } from "@/lib/config";
import s from "@/components/employees/EmployeeFilters.module.css";

export function RequestFilters({ values, resultCount }: { values: { q?: string; kind?: string; status?: string }; resultCount: number }) {
  const filtered = Boolean(values.q || values.kind);
  return (
    <form method="get" className={s.bar}>
      {values.status && <input type="hidden" name="status" value={values.status} />}
      <div className={s.search}>
        <Search size={16} className={s.icon} />
        <Input name="q" defaultValue={values.q} placeholder="ค้นหาชื่อหรือรหัสพนักงาน" aria-label="ค้นหา" style={{ paddingLeft: 36 }} />
      </div>
      <Select name="kind" defaultValue={values.kind ?? ""} aria-label="ประเภทคำขอ" className={s.select}>
        <option value="">ทุกประเภท</option>
        {Object.entries(REQUEST_KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </Select>
      <Button variant="secondary">ใช้ตัวกรอง</Button>
      {filtered && <ButtonLink href={values.status ? `/requests?status=${values.status}` : "/requests"} variant="ghost">ล้าง</ButtonLink>}
      <span className={s.count}>{resultCount} รายการ</span>
    </form>
  );
}
