import "server-only";
import { SHIFT_START } from "./config";
import { collections } from "./db";

/** Working hours and overtime rules. Stored in `settings` as _id "work"; defaults apply until HR saves their own. */
export type WorkSettings = { shiftStart: string; shiftEnd: string; otMultiplier: number; advanceLimitPct: number };
export const DEFAULT_WORK: WorkSettings = { shiftStart: SHIFT_START, shiftEnd: "17:30", otMultiplier: 1.5, advanceLimitPct: 50 };
export const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export async function getWorkSettings(): Promise<WorkSettings> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "work" });
  return {
    shiftStart: isTime(doc?.shiftStart) ? doc.shiftStart : DEFAULT_WORK.shiftStart,
    shiftEnd: isTime(doc?.shiftEnd) ? doc.shiftEnd : DEFAULT_WORK.shiftEnd,
    otMultiplier: typeof doc?.otMultiplier === "number" && doc.otMultiplier >= 1 && doc.otMultiplier <= 5 ? doc.otMultiplier : DEFAULT_WORK.otMultiplier,
    advanceLimitPct: typeof doc?.advanceLimitPct === "number" && doc.advanceLimitPct >= 0 && doc.advanceLimitPct <= 100 ? doc.advanceLimitPct : DEFAULT_WORK.advanceLimitPct,
  };
}

/** Baht an employee may still request this month: limit % of salary minus advances already requested (pending or approved) this month. */
export async function advanceHeadroom(employee: { _id: string; salary: number }, limitPct: number, month: string) {
  const { requests } = await collections();
  const rows = await requests.find({ employee: employee._id, kind: "advance", status: { $in: ["pending", "approved"] }, createdAt: { $gte: `${month}-01`, $lt: `${month}-32` } }, { projection: { amount: 1 } }).toArray();
  const used = rows.reduce((s, r) => s + (r.amount ?? 0), 0);
  return Math.max(0, Math.floor((employee.salary * limitPct) / 100) - used);
}
