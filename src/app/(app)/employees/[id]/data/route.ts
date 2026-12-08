import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";

/** PDPA data-subject access: everything stored about one employee as JSON (executives only, logged). Password hash and file keys are left out. */
export async function GET(_request: Request, { params }: RouteContext<"/employees/[id]/data">) {
  const user = await requireUser(["executive"]);
  const { id } = await params;
  const { employees, leaves, requests, punches, employeeRecords, tasks, dailyReports } = await collections();
  const e = await employees.findOne({ _id: id });
  if (!e) return new Response("not found", { status: 404 });
  const { passwordHash, documents, photo, ...profile } = e;
  const [l, r, p, rec, t, d] = await Promise.all([
    leaves.find({ employee: id }).toArray(), requests.find({ employee: id }).toArray(), punches.find({ employee: id }).toArray(),
    employeeRecords.find({ employee: id }).toArray(), tasks.find({ employee: id }).toArray(), dailyReports.find({ employee: id }).toArray(),
  ]);
  await audit("pdpa.export", e.code, `โดย ${user.id}`);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), profile: { ...profile, hasPassword: Boolean(passwordHash), photo: photo?.name, documents: (documents ?? []).map((x) => ({ kind: x.kind, title: x.title, file: x.file.name, uploadedAt: x.uploadedAt })) }, leaves: l, requests: r, punches: p, history: rec, tasks: t, dailyReports: d }, null, 2);
  return new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="${e.code}-personal-data.json"`, "Cache-Control": "no-store" } });
}
