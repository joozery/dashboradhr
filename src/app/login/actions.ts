"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { startSession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/config";
import { collections, mongo } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

type AttemptDoc = { _id: string; count: number; lockedUntil?: Date; expiresAt: Date };

export async function login(_prev: string, formData: FormData): Promise<string> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase().slice(0, 60);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const db = await mongo();
  const attempts = db.collection<AttemptDoc>("loginAttempts");
  await attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  // Throttle per username (including unknown ones, so this doesn't reveal which accounts exist).
  const prior = await attempts.findOne({ _id: username });
  if (prior?.lockedUntil && prior.lockedUntil > new Date()) return `ลองผิดหลายครั้งเกินไป กรุณารอ ${LOCK_MINUTES} นาทีแล้วลองใหม่`;

  const { users } = await collections();
  const user = await users.findOne({ _id: username });
  if (!verifyPassword(password, user?.passwordHash) || !user) {
    const count = (prior?.lockedUntil && prior.lockedUntil <= new Date() ? 0 : prior?.count ?? 0) + 1;
    const lockedUntil = count >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : undefined;
    await attempts.updateOne(
      { _id: username },
      { $set: { count: lockedUntil ? 0 : count, expiresAt: new Date(Date.now() + 60 * 60_000), ...(lockedUntil ? { lockedUntil } : {}) } },
      { upsert: true },
    );
    return "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";
  }

  await attempts.deleteOne({ _id: username });
  await startSession(user._id, user.passwordHash);
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
