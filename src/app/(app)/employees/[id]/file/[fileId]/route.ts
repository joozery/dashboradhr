import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { signedUrl, storageConfigured } from "@/lib/storage";

/** `fileId` is "photo" (any signed-in user) or a document id (HR/executive only; each open is logged). Redirects to a one-minute bucket link. */
export async function GET(_request: Request, { params }: RouteContext<"/employees/[id]/file/[fileId]">) {
  const { id, fileId } = await params;
  const user = await requireUser();
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { employees } = await collections();
  const e = await employees.findOne({ _id: id }, { projection: { photo: 1, documents: 1 } });
  if (fileId === "photo") {
    if (!e?.photo) return new Response("ไม่พบรูป", { status: 404 });
    return Response.redirect(await signedUrl(e.photo), 302);
  }
  await requireUser(MANAGERS);
  const doc = e?.documents?.find((d) => d.id === fileId);
  if (!doc) return new Response("ไม่พบเอกสาร", { status: 404 });
  await audit("employee.file", id, `${doc.title} (${doc.file.name})`, { id: user.id, name: user.name });
  return Response.redirect(await signedUrl(doc.file), 302);
}
