"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { loginSchema, registerSchema } from "@/lib/validation";
import { signIn, signOut } from "@/server/auth";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { hashPassword } from "@/server/password";
import { rateLimit } from "@/server/rate-limit";
import { run, type State } from "./run";

async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

async function credentials(email: string, password: string) {
  const locale = await getLocale();
  try {
    await signIn("credentials", { email, password, redirectTo: `/${locale}/tableau-de-bord` });
  } catch (error) {
    if (error instanceof AuthError) throw new AppError("credentials", 401);
    throw error;
  }
}

export async function login(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { email, password } = loginSchema.parse(Object.fromEntries(form));
    await rateLimit(`login-ip:${await clientIp()}`, 30, 900);
    await credentials(email, password);
  });
}

export async function register(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const data = registerSchema.parse(Object.fromEntries(form));
    await rateLimit(`register:${await clientIp()}`, 10, 3600);
    if (await db.user.findUnique({ where: { email: data.email } })) throw new AppError("exists", 409);
    await db.user.create({ data: { name: data.name, email: data.email, passwordHash: await hashPassword(data.password) } });
    await credentials(data.email, data.password);
  });
}

export async function google() {
  await signIn("google", { redirectTo: `/${await getLocale()}/tableau-de-bord` });
}

export async function logout() {
  await signOut({ redirectTo: `/${await getLocale()}` });
}
