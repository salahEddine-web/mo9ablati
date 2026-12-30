import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { db } from "./db";
import { AppError } from "./errors";

/** Utilisateur courant, relu en base à chaque requête (rôle, désactivation, révocation). */
export const currentUser = cache(async () => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await db.user.findUnique({ where: { id } });
  const version = (session.user as { v?: number }).v ?? 0;
  return user && !user.disabledAt && user.sessionVersion === version ? user : null;
});

export async function requireUser(locale = "fr") {
  return (await currentUser()) ?? redirect(`/${locale}/connexion`);
}

/** Pour les routes API : erreur 401 au lieu d'une redirection. */
export async function apiUser() {
  const user = await currentUser();
  if (!user) throw new AppError("credentials", 401);
  return user;
}

export async function requireAdmin(locale = "fr") {
  const user = await requireUser(locale);
  if (user.role !== "ADMIN") redirect(`/${locale}/tableau-de-bord`);
  return user;
}
