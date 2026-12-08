import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { signedUrl, storageConfigured } from "@/lib/storage";

/** Attachment of a daily report (id = `${employee}|${date}`). HR/executives only; each open is logged. */
export async function GET(_request: Request, { params }: RouteContext<"/tasks/report/[id]">) {
  await requireUser(MANAGERS);
  const id = decodeURIComponent((await params).id);
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { dailyReports } = await collections();
  const report = await dailyReports.findOne({ _id: id }, { projection: { attachment: 1 } });
  if (!report?.attachment) return new Response("ไม่พบไฟล์แนบ", { status: 404 });
  await audit("report.file", id, report.attachment.name);
  return Response.redirect(await signedUrl(report.attachment), 302);
}
