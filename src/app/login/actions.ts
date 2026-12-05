"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_TTL } from "@/lib/config";
import { collections } from "@/lib/db";
import { verifyPassword } from "@/lib/password";

export async function login(_prev: string, formData: FormData): Promise<string> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const { users } = await collections();
  const user = await users.findOne({ _id: username });
  if (!verifyPassword(password, user?.passwordHash) || !user) return "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";

  (await cookies()).set(SESSION_COOKIE, createSessionToken(user._id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
