import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Table } from "@/components/ui/Table";
import { ROLE_LABEL } from "@/lib/config";
import { DeleteUserButton } from "./DeleteUserButton";
import { UserDialog, type UserRow } from "./UserDialog";
import s from "./Settings.module.css";

export function UserTable({ users, canEdit }: { users: UserRow[]; canEdit: boolean }) {
  return (
    <Table>
      <thead><tr><th>ผู้ใช้</th><th>บทบาท</th>{canEdit && <th />}</tr></thead>
      <tbody>
        {users.map((u) => (
          <tr key={u.id}>
            <td>
              <div className={s.person}>
                <Avatar name={u.name} />
                <div><div className={s.name}>{u.name}{u.isSelf && <span className={s.me}> (คุณ)</span>}</div><div className={s.sub}>{u.id}</div></div>
              </div>
            </td>
            <td data-label="บทบาท"><Badge tone={u.role === "hr" ? "info" : "warning"}>{ROLE_LABEL[u.role]}</Badge></td>
            {canEdit && <td><div className={s.actions}><UserDialog user={u} />{!u.isSelf && <DeleteUserButton id={u.id} name={u.name} />}</div></td>}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
