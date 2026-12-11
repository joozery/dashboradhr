import "server-only";
import { SHIFT_START } from "./config";
import { collections } from "./db";

/** Working hours, advance limit and alert thresholds. Stored in `settings` as _id "work"; defaults apply until HR saves their own. */
export type WorkSettings = { shiftStart: string; shiftEnd: string; advanceLimitPct: number; lateAlert: number; absentAlert: number; staleDays: number; latePenalty: number; lateGraceMinutes: number; lateFreeCount: number };
export const DEFAULT_WORK: WorkSettings = { shiftStart: SHIFT_START, shiftEnd: "17:30", advanceLimitPct: 50, lateAlert: 3, absentAlert: 2, staleDays: 3, latePenalty: 0, lateGraceMinutes: 0, lateFreeCount: 0 };
export const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const num = (v: unknown, min: number, max: number, fallback: number) => (typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : fallback);

export async function getWorkSettings(): Promise<WorkSettings> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "work" });
  return {
    shiftStart: isTime(doc?.shiftStart) ? doc.shiftStart : DEFAULT_WORK.shiftStart,
    shiftEnd: isTime(doc?.shiftEnd) ? doc.shiftEnd : DEFAULT_WORK.shiftEnd,
    advanceLimitPct: typeof doc?.advanceLimitPct === "number" && doc.advanceLimitPct >= 0 && doc.advanceLimitPct <= 100 ? doc.advanceLimitPct : DEFAULT_WORK.advanceLimitPct,
    lateAlert: num(doc?.lateAlert, 0, 31, DEFAULT_WORK.lateAlert),
    absentAlert: num(doc?.absentAlert, 0, 31, DEFAULT_WORK.absentAlert),
    staleDays: num(doc?.staleDays, 0, 60, DEFAULT_WORK.staleDays),
    latePenalty: typeof doc?.latePenalty === "number" && doc.latePenalty >= 0 && doc.latePenalty <= 100000 ? doc.latePenalty : DEFAULT_WORK.latePenalty,
    lateGraceMinutes: num(doc?.lateGraceMinutes, 0, 120, DEFAULT_WORK.lateGraceMinutes),
    lateFreeCount: num(doc?.lateFreeCount, 0, 31, DEFAULT_WORK.lateFreeCount),
  };
}

/** Baht an employee may still request this month: limit % of salary minus advances already requested (pending or approved) this month. */
export async function advanceHeadroom(employee: { _id: string; salary: number }, limitPct: number, month: string) {
  const { requests } = await collections();
  const rows = await requests.find({ employee: employee._id, kind: "advance", status: { $in: ["pending", "approved"] }, createdAt: { $gte: `${month}-01`, $lt: `${month}-32` } }, { projection: { amount: 1 } }).toArray();
  const used = rows.reduce((s, r) => s + (r.amount ?? 0), 0);
  return Math.max(0, Math.floor((employee.salary * limitPct) / 100) - used);
}
