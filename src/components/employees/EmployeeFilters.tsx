import { Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import s from "./EmployeeFilters.module.css";

type Props = { branches: { id: string; name: string }[]; values: { q?: string; branchId?: string; status?: string }; resultCount: number };

export function EmployeeFilters({ branches, values, resultCount }: Props) {
  const filtered = Boolean(values.q || values.branchId || values.status);
  return (
    <form method="get" className={s.bar}>
      <div className={s.search}>
        <Search size={16} className={s.icon} />
        <Input name="q" defaultValue={values.q} placeholder="ค้นหาชื่อ ชื่อเล่น หรือรหัสพนักงาน" aria-label="ค้นหา" style={{ paddingLeft: 36 }} />
      </div>
      <Select name="branchId" defaultValue={values.branchId ?? ""} aria-label="สาขา" className={s.select}>
        <option value="">ทุกสาขา</option>
        {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>
      <Select name="status" defaultValue={values.status ?? ""} aria-label="สถานะ" className={s.select}>
        <option value="">ทุกสถานะ</option>
        <option value="active">ทำงานอยู่</option>
        <option value="inactive">ออกแล้ว</option>
      </Select>
      <Button variant="secondary">ใช้ตัวกรอง</Button>
      {filtered && <ButtonLink href="/employees" variant="ghost">ล้าง</ButtonLink>}
      <span className={s.count}>{resultCount} รายการ</span>
    </form>
  );
}
