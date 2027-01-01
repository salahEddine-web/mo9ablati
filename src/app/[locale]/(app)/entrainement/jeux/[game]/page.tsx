import { notFound } from "next/navigation";
import { GameRoom } from "@/components/app/games";
import { GAME_IDS, gamePool } from "@/lib/games";
import { requireUser } from "@/server/guard";
import { bestScores } from "@/server/services/games";

export default async function GamePage({ params }: { params: Promise<{ locale: string; game: string }> }) {
  const { locale, game: slug } = await params;
  const user = await requireUser(locale);
  const game = GAME_IDS.find((id) => id === slug);
  if (!game) notFound();
  const best = await bestScores(user.id);
  // « key » : passer au jeu suivant repart de l'accueil du jeu.
  return <GameRoom key={game} game={game} pool={gamePool(game, locale)} best={best[game] ?? null} />;
}
