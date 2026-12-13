import { AiChat } from "@/components/ai/AiChat";
import { PageHeader } from "@/components/ui/PageHeader";
import { aiUsageThisMonth } from "@/lib/ai";
import { listChats } from "@/lib/ai-chats";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { getActiveAi } from "@/lib/integrations";

export const metadata = { title: "ถาม AI | HR Dashboard" };

export default async function AskAiPage() {
  const user = await requireUser(MANAGERS);
  const [cfg, used, chats] = await Promise.all([getActiveAi(), aiUsageThisMonth(), listChats(user.id)]);
  return (
    <>
      <PageHeader title="ถามข้อมูลพนักงานด้วย AI" description="ถามเป็นภาษาไทยได้เลย เช่น ใครมาสายบ่อยที่สุดเดือนนี้ ระบบส่งให้ AI เฉพาะข้อมูลสรุปที่อ้างด้วยรหัสพนักงาน (ไม่ส่งชื่อ เลขบัตร บัญชีธนาคาร เบอร์โทร) แล้วใส่ชื่อกลับในคำตอบให้" />
      <AiChat configured={Boolean(cfg)} used={used} limit={cfg?.limit ?? 0} chats={chats} />
    </>
  );
}
