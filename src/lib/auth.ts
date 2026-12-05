import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL, type Role } from "./config";
import { collections } from "./db";

const secret = () => {
  const s = process.env.DASHBOARD_SESSION_SECRET;
  if (!s) throw new Error("DASHBOARD_SESSION_SECRET is not set");
  return s;
};
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createSessionToken(userId: string) {
  const payload = `${Buffer.from(userId).toString("base64url")}.${Math.floor(Date.now() / 1000) + SESSION_TTL}`;
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined) {
  const [id, exp, sig] = token?.split(".") ?? [];
  if (!id || !exp || !sig) return undefined;
  const expected = Buffer.from(sign(`${id}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;
  if (Number(exp) < Date.now() / 1000) return undefined;
  return Buffer.from(id, "base64url").toString();
}

export type CurrentUser = { id: string; name: string; role: Role };

/** Reads the session and re-checks the user in the DB, so deleting a user logs them out. */
export async function getCurrentUser(): Promise<CurrentUser | undefined> {
  const id = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!id) return undefined;
  const { users } = await collections();
  const user = await users.findOne({ _id: id }, { projection: { name: 1, role: 1 } });
  return user ? { id: user._id, name: user.name, role: user.role } : undefined;
}

/** Use in every page and Server Action: the UI hiding a button is not authorization. */
export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
