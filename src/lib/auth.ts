import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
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
/** Short fingerprint of the password hash: changing or resetting a password invalidates every existing session. */
const pwTag = (passwordHash: string) => createHash("sha256").update(passwordHash).digest("base64url").slice(0, 12);

export function createSessionToken(userId: string, passwordHash: string) {
  const payload = `${Buffer.from(userId).toString("base64url")}.${Math.floor(Date.now() / 1000) + SESSION_TTL}.${pwTag(passwordHash)}`;
  return `${payload}.${sign(payload)}`;
}

function readSessionToken(token: string | undefined) {
  const [id, exp, tag, sig] = token?.split(".") ?? [];
  if (!id || !exp || !tag || !sig) return undefined;
  const expected = Buffer.from(sign(`${id}.${exp}.${tag}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;
  if (Number(exp) < Date.now() / 1000) return undefined;
  return { id: Buffer.from(id, "base64url").toString(), tag };
}

/** Sets the session cookie. Call after login and after the user's own password changes. */
export async function startSession(userId: string, passwordHash: string) {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(userId, passwordHash), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL,
  });
}

export type CurrentUser = { id: string; name: string; role: Role };

/** Reads the session and re-checks the user in the DB, so deleting a user or changing their password logs them out. */
export async function getCurrentUser(): Promise<CurrentUser | undefined> {
  const session = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return undefined;
  const { users } = await collections();
  const user = await users.findOne({ _id: session.id }, { projection: { name: 1, role: 1, passwordHash: 1 } });
  if (!user || pwTag(user.passwordHash) !== session.tag) return undefined;
  return { id: user._id, name: user.name, role: user.role };
}

/** Use in every page and Server Action: the UI hiding a button is not authorization. */
export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
