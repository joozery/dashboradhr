import { AnnouncementDialog, DeleteAnnouncementButton } from "@/components/tasks/AnnouncementDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { requireUser } from "@/lib/auth";
import { canManage } from "@/lib/config";
import { collections } from "@/lib/db";
import { thaiDate } from "@/lib/format";

export const metadata = { title: "ข่าวสาร | HR Dashboard" };

export default async function AnnouncementsPage() {
  const user = await requireUser();
  const canEdit = canManage(user.role);
  const { announcements } = await collections();
  const rows = await announcements.find({}).sort({ createdAt: -1 }).limit(50).toArray();
  return (
    <>
      <PageHeader title="ข่าวสารบริษัท" description="ประกาศถึงพนักงานทุกคน แสดงในหน้าหลักและการแจ้งเตือนของแอป" actions={canEdit ? <AnnouncementDialog /> : undefined} />
      {rows.length === 0 ? <EmptyState title="ยังไม่มีข่าวสาร" description="กด “ประกาศข่าวสาร” เพื่อส่งถึงพนักงาน" /> : (
        <div style={{ display: "grid", gap: 12 }}>
          {rows.map((a) => (
            <Card key={a._id} title={a.title} description={thaiDate(a.createdAt.slice(0, 10))}>
              <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{a.body}</p>
              {canEdit && <div style={{ marginTop: 8 }}><DeleteAnnouncementButton id={a._id} title={a.title} /></div>}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
