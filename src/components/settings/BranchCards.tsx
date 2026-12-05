import { Percent, Users } from "lucide-react";
import { BranchDialog, type BranchRow } from "./BranchDialog";
import s from "./BranchCards.module.css";

export function BranchCards({ branches, canEdit }: { branches: BranchRow[]; canEdit: boolean }) {
  return (
    <div className={s.grid}>
      {branches.map((b) => (
        <article key={b.id} className={s.card}>
          <header className={s.head}>
            <div><h3 className={s.name}>{b.name}</h3><p className={s.id}>รหัส {b.id}</p></div>
            {canEdit && <BranchDialog branch={b} />}
          </header>
          <dl className={s.stats}>
            <div><dt><Users size={16} />พนักงาน</dt><dd>{b.staff} <span>คน</span></dd></div>
            <div><dt><Percent size={16} />ค่าคอมมิชชัน</dt><dd>{b.commissionPercent}<span>%</span></dd></div>
          </dl>
        </article>
      ))}
    </div>
  );
}
