import "server-only";
import { randomBytes } from "node:crypto";
import { getCurrentUser } from "./auth";
import type { AuditAction } from "./audit-labels";
import { mongo } from "./db";

export type AuditDoc = { _id: string; at: string; userId: string; userName: string; action: AuditAction; target?: string; detail?: string };

/**
 * Append one entry to the audit trail ("who did what, when"). Reads the signed-in user from the session unless `actor` is given
 * (login/logout, where there is no session yet). It never throws: a logging failure must not block the action itself.
 */
export async function audit(action: AuditAction, target?: string, detail?: string, actor?: { id: string; name: string }) {
  try {
    const who = actor ?? (await getCurrentUser());
    const db = await mongo();
    await db.collection<AuditDoc>("auditLogs").insertOne({
      _id: `${Date.now().toString(36)}${randomBytes(3).toString("hex")}`,
      at: new Date().toISOString(),
      userId: who?.id ?? "unknown",
      userName: who?.name ?? "ไม่ทราบผู้ใช้",
      action,
      ...(target ? { target: target.slice(0, 120) } : {}),
      ...(detail ? { detail: detail.slice(0, 300) } : {}),
    });
  } catch (error) {
    console.error("audit log failed", error);
  }
}
