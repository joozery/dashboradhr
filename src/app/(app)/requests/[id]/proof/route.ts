import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { signedUrl, storageConfigured } from "@/lib/storage";

/** Transfer slip of a cash advance: HR/executives only, logged, one-minute link. */
export async function GET(_request: Request, { params }: RouteContext<"/requests/[id]/proof">) {
  await requireUser(MANAGERS);
  const { id } = await params;
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { requests } = await collections();
  const req = await requests.findOne({ _id: id }, { projection: { proof: 1, employee: 1 } });
  if (!req?.proof) return new Response("ไม่พบไฟล์", { status: 404 });
  await audit("request.proof", id, `เปิด ${req.employee}`);
  return Response.redirect(await signedUrl(req.proof), 302);
}
