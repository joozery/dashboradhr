import { Table } from "@/components/ui/Table";
import { BranchDialog, type BranchRow } from "./BranchDialog";
import s from "./Settings.module.css";

export function BranchTable({ branches, canEdit }: { branches: BranchRow[]; canEdit: boolean }) {
  return (
    <Table>
      <thead><tr><th>สาขา</th><th className="num">ค่าคอมมิชชัน</th><th className="num">พนักงาน</th>{canEdit && <th />}</tr></thead>
      <tbody>
        {branches.map((b) => (
          <tr key={b.id}>
            <td><div className={s.name}>{b.name}</div><div className={s.sub}>{b.id}</div></td>
            <td className="num" data-label="ค่าคอมมิชชัน">{b.commissionPercent}%</td>
            <td className="num" data-label="พนักงาน">{b.staff} คน</td>
            {canEdit && <td><div className={s.actions}><BranchDialog branch={b} /></div></td>}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
