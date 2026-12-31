// Mesures de présence : des faits observables (cadrage, regard, mouvement, débit),
// jamais une émotion, une personnalité ou un jugement sur l'apparence.
import { z } from "zod";
import type { Language } from "./options";

const count = z.number().int().min(0).max(100_000);
export const metricsSchema = z.object({
  seconds: count,
  speakingSeconds: count.optional(),
  camera: z
    .object({ samples: count, framed: count, looking: count, moving: count })
    .refine((c) => Math.max(c.framed, c.looking, c.moving) <= c.samples)
    .optional(),
});
export type Metrics = z.infer<typeof metricsSchema>;
export type Camera = NonNullable<Metrics["camera"]>;

type Point = { x: number; y: number };
export type Reading = { framed: boolean; looking: boolean; nose: Point; scale: number };

// Repères du maillage MediaPipe
const NOSE = 1, FOREHEAD = 10, EYE_A = 33, CHIN = 152, EYE_B = 263;

/** Lit une image analysée. `shapes` : intensités des mouvements des yeux (0 à 1). */
export function readFace(face: Point[] | undefined, shapes: Record<string, number>): Reading | null {
  const [nose, top, a, chin, b] = [NOSE, FOREHEAD, EYE_A, CHIN, EYE_B].map((i) => face?.[i]);
  if (!nose || !top || !a || !chin || !b) return null;
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const scale = Math.abs(b.x - a.x) || 0.001;
  const height = chin.y - top.y;
  const framed = middle.x > 0.25 && middle.x < 0.75 && top.y > -0.05 && chin.y < 1.05 && height > 0.2 && height < 0.9;
  const yaw = Math.abs(nose.x - middle.x) / scale;
  const pitch = (nose.y - middle.y) / (chin.y - middle.y || 0.001);
  const eyes = (names: string[]) => Math.max(...names.flatMap((n) => [shapes[`${n}Left`] ?? 0, shapes[`${n}Right`] ?? 0]));
  const looking = yaw < 0.25 && pitch > 0.15 && pitch < 0.7 && eyes(["eyeLookIn", "eyeLookOut", "eyeLookUp"]) < 0.6 && eyes(["eyeLookDown"]) < 0.75;
  return { framed, looking, nose, scale };
}

export const emptyCamera = (): Camera => ({ samples: 0, framed: 0, looking: 0, moving: 0 });

export function addReading(total: Camera, now: Reading | null, before: Reading | null): Camera {
  const moved = now && before && Math.hypot(now.nose.x - before.nose.x, now.nose.y - before.nose.y) / now.scale > 0.15;
  return {
    samples: total.samples + 1,
    framed: total.framed + (now?.framed ? 1 : 0),
    looking: total.looking + (now?.looking ? 1 : 0),
    moving: total.moving + (moved ? 1 : 0),
  };
}

const FILLERS: Record<Language, string[]> = {
  FR: ["euh", "heu", "hum", "ben", "bah", "genre", "du coup", "en fait"],
  EN: ["um", "uh", "er", "hmm", "you know", "basically"],
  AR: ["يعني", "آه", "امم"],
  DARIJA: ["يعني", "زعما", "آه", "امم"],
};

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}'’]+/gu) ?? [];

export function countFillers(text: string, language: Language) {
  const joined = ` ${words(text).join(" ")} `;
  return FILLERS[language].reduce((sum, f) => sum + joined.split(` ${f} `).length - 1, 0);
}

export type Tip = "look" | "frame" | "still" | "fast" | "slow" | "fillers" | "short";
export type Summary = {
  seconds: number;
  camera: { looking: number; framed: number; moving: number } | null;
  speech: { wordsPerMinute: number; fillers: number } | null;
  tips: Tip[];
};

const percent = (part: number, whole: number) => Math.round((part / whole) * 100);
// 5 secondes d'images au minimum : en dessous, un pourcentage ne veut rien dire.
const MIN_SAMPLES = 20;

export function summarize(answers: { content: string; viaVoice: boolean; metrics: unknown }[], language: Language): Summary | null {
  const rows = answers.flatMap((a) => {
    const parsed = metricsSchema.safeParse(a.metrics);
    return parsed.success ? [{ ...a, metrics: parsed.data }] : [];
  });
  if (!rows.length) return null;

  const total = rows.reduce((sum, { metrics: { camera: c } }) => {
    if (!c) return sum;
    return { samples: sum.samples + c.samples, framed: sum.framed + c.framed, looking: sum.looking + c.looking, moving: sum.moving + c.moving };
  }, emptyCamera());
  const camera =
    total.samples >= MIN_SAMPLES
      ? { looking: percent(total.looking, total.samples), framed: percent(total.framed, total.samples), moving: percent(total.moving, total.samples) }
      : null;

  const spoken = rows.filter((r) => r.viaVoice && (r.metrics.speakingSeconds ?? 0) >= 5);
  const speakingSeconds = spoken.reduce((s, r) => s + r.metrics.speakingSeconds!, 0);
  const spokenWords = spoken.reduce((s, r) => s + words(r.content).length, 0);
  const speech = spoken.length
    ? { wordsPerMinute: Math.round((spokenWords / speakingSeconds) * 60), fillers: spoken.reduce((s, r) => s + countFillers(r.content, language), 0) }
    : null;

  const tips: Tip[] = [];
  if (camera && camera.framed < 80) tips.push("frame");
  if (camera && camera.looking < 65) tips.push("look");
  if (camera && camera.moving > 25) tips.push("still");
  // Les repères de débit valent pour le français et l'anglais ; l'arabe découpe les mots autrement.
  if (speech && (language === "FR" || language === "EN")) {
    if (speech.wordsPerMinute > 180) tips.push("fast");
    if (speech.wordsPerMinute < 90) tips.push("slow");
  }
  if (speech && speech.fillers / Math.max(1, spokenWords) > 0.04) tips.push("fillers");
  if (rows.reduce((s, r) => s + words(r.content).length, 0) / rows.length < 30) tips.push("short");
  return { seconds: Math.round(rows.reduce((s, r) => s + r.metrics.seconds, 0) / rows.length), camera, speech, tips };
}
