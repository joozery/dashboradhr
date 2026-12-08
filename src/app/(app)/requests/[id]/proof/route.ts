import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { collections } from "@/lib/db";
import { readFile, storageConfigured } from "@/lib/storage";

/** Transfer slip of a cash advance: HR/executives only, logged. Served from our own origin so the modal can show it inline (`?download=1` saves it). */
export async function GET(request: Request, { params }: RouteContext<"/requests/[id]/proof">) {
  await requireUser(MANAGERS);
  const { id } = await params;
  if (!storageConfigured()) return new Response("ยังไม่ได้ตั้งค่าที่เก็บไฟล์", { status: 503 });
  const { requests } = await collections();
  const req = await requests.findOne({ _id: id }, { projection: { proof: 1, employee: 1 } });
  if (!req?.proof) return new Response("ไม่พบไฟล์", { status: 404 });
  await audit("request.proof", id, `เปิด ${req.employee}`);
  const { body } = await readFile(req.proof.key);
  const download = new URL(request.url).searchParams.has("download");
  return new Response(Buffer.from(body), {
    headers: {
      "Content-Type": req.proof.type,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(req.proof.name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
