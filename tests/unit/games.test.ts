import { describe, expect, it } from "vitest";
import { bestStreak, deal, GAME_IDS, GAMES, gamePool, gameScore, readingTime, storyPoints } from "@/lib/games";
import { gameSchema } from "@/lib/validation";

const LOCALES = ["fr", "ar", "en"];

describe("contenu des jeux", () => {
  it.each(LOCALES)("est complet et sans doublon (%s)", (locale) => {
    for (const game of GAME_IDS) {
      const pool = gamePool(game, locale);
      expect(pool).toHaveLength(gamePool(game, "fr").length);
      expect(pool.length).toBeGreaterThanOrEqual(GAMES[game].rounds * 2);
      expect(new Set(pool.map((i) => i.text)).size).toBe(pool.length);
      for (const item of pool) {
        expect(new Set(item.options).size).toBe(game === "precis" ? 1 : 4);
        expect([item.text, item.note, ...item.options].every((s) => s.trim())).toBe(true);
      }
    }
  });
  it("compte autant de phrases vagues que précises", () => {
    expect(gamePool("precis", "fr").filter((i) => i.options[0] === "vague")).toHaveLength(10);
  });
});

describe("partie", () => {
  it("tire le bon nombre de manches, différentes", () => {
    for (const game of GAME_IDS) expect(new Set(deal(gamePool(game, "fr"), game).map((r) => r.text)).size).toBe(GAMES[game].rounds);
  });
  it("ne donne jamais une histoire déjà dans l'ordre", () => {
    // 0,999 laisse chaque liste telle quelle : le pire cas.
    for (const round of deal(gamePool("star", "fr"), "star", () => 0.999)) expect(round.shown).not.toEqual(round.options);
  });
  it("calcule le score et la meilleure série", () => {
    expect(gameScore([1, 1, 0, 1])).toBe(75);
    expect(gameScore([])).toBe(0);
    expect([0, 1, 4, 9].map(storyPoints)).toEqual([1, 0.75, 0, 0]);
    expect(bestStreak([1, 1, 0.75, 1, 1, 1, 0])).toBe(3);
  });
  it("laisse toujours au moins 4 secondes de lecture", () => {
    for (const locale of LOCALES) for (const item of gamePool("eclair", locale)) expect(readingTime(item.text, 4)).toBeGreaterThanOrEqual(4);
  });
  it("refuse un score ou un jeu inconnu", () => {
    expect(gameSchema.safeParse({ game: "star", score: 100 }).success).toBe(true);
    for (const bad of [{ game: "star", score: 101 }, { game: "star", score: 7.5 }, { game: "autre", score: 10 }]) expect(gameSchema.safeParse(bad).success).toBe(false);
  });
});
