"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { bankSchema } from "@/lib/validation";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { requireAdmin } from "@/server/guard";

// Chaque action revérifie le rôle en base.
const admin = async () => requireAdmin(await getLocale());
const refresh = () => revalidatePath("/[locale]/admin", "layout");

async function target(form: FormData) {
  const me = await admin();
  const id = String(form.get("id"));
  if (id === me.id) throw new AppError("invalid"); // ne pas se retirer ses propres droits
  return db.user.findUniqueOrThrow({ where: { id } });
}

export async function toggleRole(form: FormData) {
  const user = await target(form);
  await db.user.update({ where: { id: user.id }, data: { role: user.role === "ADMIN" ? "USER" : "ADMIN" } });
  refresh();
}

export async function toggleDisabled(form: FormData) {
  const user = await target(form);
  await db.user.update({ where: { id: user.id }, data: { disabledAt: user.disabledAt ? null : new Date(), sessionVersion: { increment: 1 } } });
  refresh();
}

export async function addQuestion(form: FormData) {
  await admin();
  const parsed = bankSchema.safeParse(Object.fromEntries(form));
  if (parsed.success) await db.questionBank.create({ data: parsed.data });
  refresh();
}

export async function toggleQuestion(form: FormData) {
  await admin();
  const item = await db.questionBank.findUniqueOrThrow({ where: { id: String(form.get("id")) } });
  await db.questionBank.update({ where: { id: item.id }, data: { isActive: !item.isActive } });
  refresh();
}

export async function deleteQuestion(form: FormData) {
  await admin();
  await db.questionBank.delete({ where: { id: String(form.get("id")) } });
  refresh();
}
