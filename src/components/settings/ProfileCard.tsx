import { Clock, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { CurrentUser } from "@/lib/auth";
import { canManage, ROLE_LABEL, SESSION_TTL } from "@/lib/config";
import s from "./ProfileCard.module.css";

export function ProfileCard({ user }: { user: CurrentUser }) {
  return (
    <Card>
      <div className={s.top}>
        <Avatar name={user.name} size="lg" />
        <div className={s.who}>
          <h3 className={s.name}>{user.name}</h3>
          <p className={s.username}>@{user.id}</p>
        </div>
        <Badge tone={user.role === "hr" ? "info" : "warning"}>{ROLE_LABEL[user.role]}</Badge>
      </div>
      <dl className={s.facts}>
        <div><dt><ShieldCheck size={16} />สิทธิ์การใช้งาน</dt><dd>{canManage(user.role) ? "จัดการข้อมูลได้ทุกส่วน" : "ดูข้อมูลอย่างเดียว"}</dd></div>
        <div><dt><Clock size={16} />การเข้าสู่ระบบ</dt><dd>หมดอายุอัตโนมัติใน {SESSION_TTL / 3600} ชั่วโมง</dd></div>
      </dl>
    </Card>
  );
}
