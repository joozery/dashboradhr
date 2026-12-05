import { GrowIn } from "@/components/motion/GrowIn";
import { Card } from "@/components/ui/Card";
import s from "./BranchHeadcount.module.css";

export function BranchHeadcount({ branches }: { branches: { id: string; name: string; count: number }[] }) {
  const max = Math.max(1, ...branches.map((b) => b.count));
  return (
    <Card title="พนักงานแยกตามสาขา">
      <ul className={s.list}>
        {branches.map((b, i) => (
          <li key={b.id}>
            <div className={s.row}><span>{b.name}</span><strong>{b.count} คน</strong></div>
            <div className={s.track}><GrowIn axis="x" delay={0.2 + i * 0.1} className={s.bar} style={{ width: `${(b.count / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
