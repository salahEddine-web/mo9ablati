import "server-only";
import { notFound } from "next/navigation";
import { AppError } from "./errors";

/** Convertit un « introuvable » métier (ou une ressource d'autrui) en page 404. */
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof AppError && error.code === "notFound") notFound();
    throw error;
  }
}
