import "server-only";
import { LEAVE_TYPES, type LeaveType } from "./config";
import { collections } from "./db";

/** Yearly leave days per type. 0 means unlimited. Stored in `settings` as _id "leaveQuota"; these are the defaults until HR saves their own. */
export type LeaveQuota = Record<LeaveType, number>;
export const DEFAULT_QUOTA: LeaveQuota = { annual: 6, sick: 30, personal: 3, other: 0 };

export async function getLeaveQuota(): Promise<LeaveQuota> {
  const { settings } = await collections();
  const doc = await settings.findOne({ _id: "leaveQuota" });
  const quota = { ...DEFAULT_QUOTA };
  for (const k of Object.keys(LEAVE_TYPES) as LeaveType[]) {
    const v = doc?.[k];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) quota[k] = v;
  }
  return quota;
}

/** remaining = null when unlimited. `low` flags 20% or less (or <= 1 day) left; `out` means none left. */
export function leaveBalance(quota: number, used: number) {
  if (quota === 0) return { quota, used, remaining: null as number | null, low: false, out: false };
  const remaining = Math.max(0, quota - used);
  return { quota, used, remaining, out: remaining === 0, low: remaining > 0 && (remaining <= 1 || remaining / quota <= 0.2) };
}
