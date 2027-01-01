import "server-only";
import type { GameId } from "@/lib/games";
import { db } from "../db";
import { rateLimit } from "../rate-limit";

export async function saveGame(userId: string, game: GameId, score: number) {
  await rateLimit(`game:${userId}`, 200, 86400);
  await db.gameScore.create({ data: { userId, game, score } });
}

/** Meilleur score par jeu, absent si le jeu n'a jamais été terminé. */
export async function bestScores(userId: string): Promise<Partial<Record<GameId, number>>> {
  const rows = await db.gameScore.groupBy({ by: ["game"], where: { userId }, _max: { score: true } });
  return Object.fromEntries(rows.map((r) => [r.game, r._max.score ?? 0]));
}
