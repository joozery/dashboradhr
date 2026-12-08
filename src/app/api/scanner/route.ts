import { createHash, timingSafeEqual } from "node:crypto";
import { audit } from "@/lib/audit";
import { collections } from "@/lib/db";
import { getIntegrations } from "@/lib/integrations";
import { bangkokDate } from "@/lib/format";

/**
 * Fingerprint/face scanner → attendance. Auth: header `X-Device-Key: <deviceId>.<secret>` (created in settings › เชื่อมต่อ/API; only a hash is stored).
 * Body: {"employeeCode":"EMP001","timestamp":"ISO-8601 (optional, default now)"}. First scan of the day = check-in, later scans = check-out.
 */
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const DUPLICATE_MS = 2 * 60_000;

export async function POST(request: Request) {
  const [id, secret] = (request.headers.get("x-device-key") ?? "").split(".");
  if (!id || !secret) return json({ ok: false, error: "missing device key" }, 401);
  const integrations = await getIntegrations();
  const device = integrations.scanners?.find((d) => d.id === id);
  const given = Buffer.from(createHash("sha256").update(secret).digest("hex"));
  const expected = Buffer.from(device?.secretHash ?? "0".repeat(64));
  if (!device || given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ ok: false, error: "invalid device key" }, 401);

  const body = (await request.json().catch(() => null)) as { employeeCode?: unknown; timestamp?: unknown } | null;
  const code = typeof body?.employeeCode === "string" ? body.employeeCode.trim().toUpperCase().slice(0, 40) : "";
  if (!code) return json({ ok: false, error: "employeeCode required" }, 400);
  const at = typeof body?.timestamp === "string" ? new Date(body.timestamp) : new Date();
  if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000 || at.getTime() < Date.now() - 7 * 86400_000) return json({ ok: false, error: "timestamp must be within the last 7 days" }, 400);

  const { employees, punches, settings } = await collections();
  const employee = await employees.findOne({ code, active: true }, { projection: { _id: 1 } });
  if (!employee) return json({ ok: false, error: "unknown employee" }, 404);

  const date = bangkokDate(at);
  const iso = at.toISOString();
  const existing = await punches.findOne({ employee: employee._id, date });
  let kind: "check-in" | "check-out" | "duplicate";
  if (!existing) {
    await punches.insertOne({ employee: employee._id, date, checkIn: iso, checkOut: null });
    kind = "check-in";
  } else {
    const t = at.getTime();
    const inT = new Date(existing.checkIn).getTime();
    const outT = existing.checkOut ? new Date(existing.checkOut).getTime() : undefined;
    if (Math.abs(t - inT) < DUPLICATE_MS || (outT !== undefined && Math.abs(t - outT) < DUPLICATE_MS)) kind = "duplicate";
    else if (t < inT) { await punches.updateOne({ _id: existing._id } as never, { $set: { checkIn: iso, ...(outT === undefined ? { checkOut: existing.checkIn } : {}) } }); kind = "check-in"; }
    else if (outT === undefined || t > outT) { await punches.updateOne({ _id: existing._id } as never, { $set: { checkOut: iso } }); kind = "check-out"; }
    else kind = "duplicate";
  }
  await settings.updateOne({ _id: "integrations" }, { $set: { [`scanners.$[d].lastSeen`]: new Date().toISOString() } } as never, { arrayFilters: [{ "d.id": id }] });
  if (kind !== "duplicate") await audit("scanner.punch", code, `${device.name} · ${kind} ${iso}`, { id: `scanner:${id}`, name: device.name });
  return json({ ok: true, kind });
}
