import "server-only";
import { collections } from "@/lib/db";
import { getIntegrations } from "@/lib/integrations";

const text = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "no-store" } });
export { text };

/** The device is trusted only if its serial number was registered in settings (ADMS has no other credential). */
export async function admsDevice(request: Request) {
  const sn = (new URL(request.url).searchParams.get("SN") ?? "").trim().slice(0, 40);
  if (!sn) return null;
  const device = (await getIntegrations()).scanners?.find((d) => d.sn && d.sn.toLowerCase() === sn.toLowerCase());
  if (!device) return null;
  const { settings } = await collections();
  await settings.updateOne({ _id: "integrations" }, { $set: { "scanners.$[d].lastSeen": new Date().toISOString() } } as never, { arrayFilters: [{ "d.id": device.id }] });
  const branch = device.branchId ? await (await collections()).branches.findOne({ _id: device.branchId }, { projection: { name: 1 } }) : null;
  return { id: device.id, name: branch ? `${branch.name} · ${device.name}` : device.name, branchId: device.branchId };
}

/** "2026-12-08 08:31:00" in the device's local time (Thailand) → Date. */
export function admsTime(s: string) {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})$/.exec(s.trim());
  return m ? new Date(`${m[1]}T${m[2]}+07:00`) : new Date(NaN);
}
