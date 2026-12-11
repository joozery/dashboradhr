import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { signedUrl, storageConfigured } from "@/lib/storage";

/** A photo/PDF an employee attached when handing in a task. HR/executives only; each open is logged and the bucket link lasts one minute. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  await requireUser(MANAGERS);
  const { id, n } = await params;
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { tasks } = await collections();
  const task = await tasks.findOne({ _id: id }, { projection: { submitFiles: 1, employee: 1 } });
  const file = task?.submitFiles?.[Number(n)];
  if (!file) return new Response("ไม่พบไฟล์แนบ", { status: 404 });
  await audit("task.file", id, `${task!.employee} · ${file.name}`);
  return Response.redirect(await signedUrl(file), 302);
}
