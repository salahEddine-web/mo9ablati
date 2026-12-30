import "server-only";
import { AppError } from "./errors";

/** Refuse les requêtes provenant d'un autre site (défense contre le CSRF). */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && new URL(origin).host !== host) throw new AppError("invalid", 403);
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) return Response.json({ error: error.code }, { status: error.status });
  console.error(error);
  return Response.json({ error: "generic" }, { status: 500 });
}
