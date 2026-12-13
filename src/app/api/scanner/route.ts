import { createHash, timingSafeEqual } from "node:crypto";
import { recordScan } from "@/lib/scan";
import { collections } from "@/lib/db";
import { getIntegrations } from "@/lib/integrations";

/**
 * Fingerprint/face scanner → attendance. Auth: header `X-Device-Key: <deviceId>.<secret>` (created in settings › เชื่อมต่อ/API; only a hash is stored).
 * Body: {"employeeCode":"EMP001","timestamp":"ISO-8601 (optional, default now)"}. First scan of the day = check-in, later scans = check-out.
 */
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const [id, secret] = (request.headers.get("x-device-key") ?? "").split(".");
  if (!id || !secret) return json({ ok: false, error: "missing device key" }, 401);
  const integrations = await getIntegrations();
  const device = integrations.scanners?.find((d) => d.id === id && d.secretHash);
  const given = Buffer.from(createHash("sha256").update(secret).digest("hex"));
  const expected = Buffer.from(device?.secretHash ?? "0".repeat(64));
  if (!device || given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ ok: false, error: "invalid device key" }, 401);

  const body = (await request.json().catch(() => null)) as { employeeCode?: unknown; timestamp?: unknown } | null;
  const code = typeof body?.employeeCode === "string" ? body.employeeCode : "";
  const at = typeof body?.timestamp === "string" ? new Date(body.timestamp) : new Date();
  const result = await recordScan(code, at, { id, name: device.name, branchId: device.branchId });
  const { settings } = await collections();
  await settings.updateOne({ _id: "integrations" }, { $set: { [`scanners.$[d].lastSeen`]: new Date().toISOString() } } as never, { arrayFilters: [{ "d.id": id }] });
  return result.ok ? json({ ok: true, kind: result.kind }) : json({ ok: false, error: result.error }, result.status);
}
