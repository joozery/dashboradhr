import "server-only";
import { audit } from "@/lib/audit";
import { collections } from "@/lib/db";
import { bangkokDate } from "@/lib/format";

const DUPLICATE_MS = 2 * 60_000;

export type ScanResult = { ok: true; kind: "check-in" | "check-out" | "duplicate" } | { ok: false; error: string; status: number };

/** Finds the employee for a scanner user ID: the "scan ID" set on the employee, else the employee code, or (when unique) the code's digits, e.g. device PIN 12 → EMP012. */
async function employeeForCode(code: string, branchId?: string) {
  const { employees } = await collections();
  // Each machine numbers its users from 1, so the same scan ID can exist in several branches: prefer the machine's own branch.
  const mappedAll = await employees.find({ scanId: code, active: true }, { projection: { _id: 1, branchId: 1 } }).toArray();
  const mapped = (branchId && mappedAll.find((e) => e.branchId === branchId)) || (mappedAll.length === 1 ? mappedAll[0] : undefined);
  if (mapped) return mapped;
  if (mappedAll.length > 1) return null; // ambiguous: same ID in several branches and the machine has no branch
  const exact = await employees.findOne({ code, active: true }, { projection: { _id: 1 } });
  if (exact) return exact;
  if (!/^\d{1,9}$/.test(code)) return null;
  const all = await employees.find({ active: true }, { projection: { _id: 1, code: 1 } }).toArray();
  const hits = all.filter((e) => /\d/.test(e.code) && Number(e.code.replace(/\D/g, "")) === Number(code));
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Records one scan as attendance: the first scan of the day is check-in, later scans move check-out to the latest time;
 * a scan within 2 minutes of an existing one, or between check-in and check-out, is a duplicate (so a device re-sending logs is harmless).
 */
export async function recordScan(codeRaw: string, at: Date, device: { id: string; name: string; branchId?: string }, maxAgeMs = 7 * 86400_000): Promise<ScanResult> {
  const code = codeRaw.trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, error: "employeeCode required", status: 400 };
  if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 5 * 60_000 || at.getTime() < Date.now() - maxAgeMs) return { ok: false, error: "timestamp out of range", status: 400 };
  const employee = await employeeForCode(code, device.branchId);
  if (!employee) return { ok: false, error: "unknown employee", status: 404 };

  const { punches } = await collections();
  const date = bangkokDate(at);
  const iso = at.toISOString();
  const existing = await punches.findOne({ employee: employee._id, date });
  let kind: "check-in" | "check-out" | "duplicate";
  if (!existing) {
    await punches.insertOne({ employee: employee._id, date, checkIn: iso, checkOut: null, inVia: device.name });
    kind = "check-in";
  } else {
    const t = at.getTime();
    const inT = new Date(existing.checkIn).getTime();
    const outT = existing.checkOut ? new Date(existing.checkOut).getTime() : undefined;
    if (Math.abs(t - inT) < DUPLICATE_MS || (outT !== undefined && Math.abs(t - outT) < DUPLICATE_MS)) kind = "duplicate";
    else if (t < inT) { await punches.updateOne({ _id: existing._id } as never, { $set: { checkIn: iso, inVia: device.name, ...(outT === undefined ? { checkOut: existing.checkIn, ...(existing.inVia ? { outVia: existing.inVia } : {}) } : {}) } }); kind = "check-in"; }
    else if (outT === undefined || t > outT) { await punches.updateOne({ _id: existing._id } as never, { $set: { checkOut: iso, outVia: device.name } }); kind = "check-out"; }
    else kind = "duplicate";
  }
  if (kind !== "duplicate") await audit("scanner.punch", code, `${device.name} · ${kind} ${iso}`, { id: `scanner:${device.id}`, name: device.name });
  return { ok: true, kind };
}
