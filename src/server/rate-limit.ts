import "server-only";
import { db } from "./db";
import { AppError } from "./errors";

/** Fenêtre fixe, atomique grâce à l'upsert. */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const size = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / size) * size);
  const row = await db.rateLimit.upsert({
    where: { key_windowStart: { key, windowStart } },
    create: { key, windowStart, count: 1, expiresAt: new Date(windowStart.getTime() + size) },
    update: { count: { increment: 1 } },
  });
  if (row.count === 1) await db.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  if (row.count > max) throw new AppError("rate", 429);
}
