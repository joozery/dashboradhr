import "server-only";
import { collections } from "./db";
import type { Role } from "./config";

/**
 * Executives always see pay figures. Whether HR does is the executive's choice (settings › เวลาทำงาน / OT › สิทธิ์การมองเห็น,
 * stored as settings _id "permissions"). Default: visible, so nothing changes until an executive turns it off.
 */
export async function hrSeesSalary(): Promise<boolean> {
  const { settings } = await collections();
  return ((await settings.findOne({ _id: "permissions" })) as { hrSeesSalary?: boolean } | null)?.hrSeesSalary !== false;
}
export async function canSeeSalary(role: Role): Promise<boolean> {
  return role === "executive" || (await hrSeesSalary());
}
export const MASK = "••••••";
