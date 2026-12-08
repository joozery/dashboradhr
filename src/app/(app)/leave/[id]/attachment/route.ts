import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { signedUrl, storageConfigured } from "@/lib/storage";

/** Medical certificates are sensitive: only HR/executives, each open is logged, and the bucket link lasts one minute. */
export async function GET(_request: Request, { params }: RouteContext<"/leave/[id]/attachment">) {
  await requireUser(MANAGERS);
  const { id } = await params;
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { leaves } = await collections();
  const leave = await leaves.findOne({ _id: id }, { projection: { attachment: 1, employee: 1 } });
  if (!leave?.attachment) return new Response("ไม่พบไฟล์แนบ", { status: 404 });
  await audit("leave.attachment", id, `${leave.employee} · ${leave.attachment.name}`);
  return Response.redirect(await signedUrl(leave.attachment), 302);
}
