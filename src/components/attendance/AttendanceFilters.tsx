import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import s from "@/components/employees/EmployeeFilters.module.css";

type Props = { branches: { id: string; name: string }[]; values: { q?: string; branch?: string; status?: string; date?: string; range?: string }; resultCount: number };

export function AttendanceFilters({ branches, values, resultCount }: Props) {
  const filtered = Boolean(values.q || values.branch);
  return (
    <form method="get" className={s.bar}>
      {values.date && <input type="hidden" name="date" value={values.date} />}
      {values.status && <input type="hidden" name="status" value={values.status} />}
      {values.range && <input type="hidden" name="range" value={values.range} />}
      <div className={s.search}>
        <Search size={16} className={s.icon} />
        <Input name="q" defaultValue={values.q} placeholder="ค้นหาชื่อ ชื่อเล่น หรือรหัสพนักงาน" aria-label="ค้นหา" style={{ paddingLeft: 36 }} />
      </div>
      <Select name="branch" defaultValue={values.branch ?? ""} aria-label="สาขา" className={s.select}>
        <option value="">ทุกสาขา</option>
        {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>
      <Button variant="secondary">ใช้ตัวกรอง</Button>
      {filtered && <ButtonLink href={`/attendance${[values.date && `date=${values.date}`, values.status && `status=${values.status}`].filter(Boolean).length ? `?${[values.date && `date=${values.date}`, values.status && `status=${values.status}`].filter(Boolean).join("&")}` : ""}`} variant="ghost">ล้าง</ButtonLink>}
      <span className={s.count}>{resultCount} รายการ</span>
    </form>
  );
}
