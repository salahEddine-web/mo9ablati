import { CRITERIA, type Criterion } from "./options";

// ── Score et décision (calculés par le serveur, pas par le modèle) ──

export type Scores = Record<Criterion, number | null>;

const WEIGHTS: Record<Criterion, number> = { relevance: 25, clarity: 15, structure: 15, examples: 20, motivation: 10, technical: 15 };

export function globalScore(scores: Scores): number {
  let total = 0;
  let weight = 0;
  for (const c of CRITERIA) {
    const value = scores[c];
    if (value === null) continue;
    total += value * WEIGHTS[c];
    weight += WEIGHTS[c];
  }
  return weight ? Math.round(total / weight) : 0;
}

export function decisionFor(score: number) {
  return score >= 70 ? ("RETENU" as const) : score >= 50 ? ("A_REVOIR" as const) : ("REFUSE" as const);
}

// ── Garde-fous sur les retours de l'évaluateur ──

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** La citation doit être un extrait exact de la réponse. */
export function checkQuote(quote: string, answer: string): string {
  const q = squash(quote.replace(/^["«“\s]+|["»”\s]+$/g, ""));
  return q && squash(answer).includes(q) ? q : "";
}

/** Masque les nombres absents du vécu fourni (CV + réponses), pour ne rien inventer. */
export function maskInventedNumbers(improved: string, sources: string, placeholder = "[à compléter]"): string {
  const known = new Set(sources.match(/\d+/g) ?? []);
  return improved.replace(/\d+(?:[.,]\d+)?/g, (n) => (known.has(n.split(/[.,]/)[0]!) ? n : placeholder));
}

// ── Données non fiables placées dans un prompt ──

export function fence(tag: string, text: string): string {
  return `<${tag}>\n${text.replace(/</g, "‹").replace(/>/g, "›")}\n</${tag}>`;
}

// ── Déroulement de l'entretien ──

export function maxFollowUps(style: string): number {
  return style === "EXIGEANT" ? 2 : 1;
}

export type TurnState = { followUpAllowed: boolean; newQuestionAllowed: boolean; mainCount: number };

/** `questions` : toutes les questions déjà posées, dans l'ordre. */
export function turnState(questions: { isFollowUp: boolean }[], planned: number, style: string): TurnState {
  const mainCount = questions.filter((q) => !q.isFollowUp).length;
  let trailing = 0;
  for (let i = questions.length - 1; i >= 0 && questions[i]!.isFollowUp; i--) trailing++;
  return {
    mainCount,
    followUpAllowed: questions.length > 0 && trailing < maxFollowUps(style),
    newQuestionAllowed: mainCount < planned,
  };
}

export type Marker = "QUESTION" | "RELANCE" | "FIN";

/** Retire le marqueur de tête. Renvoie null tant que le début du flux est ambigu. */
export function parseMarker(buffer: string, final = false): { marker: Marker; text: string } | null {
  const s = buffer.trimStart();
  const match = /^\[(QUESTION|RELANCE|FIN)\]\s*/.exec(s);
  if (match) return { marker: match[1] as Marker, text: s.slice(match[0].length) };
  if (!final && (s === "" || (s.startsWith("[") && s.length < 11 && !s.includes("]")))) return null;
  return { marker: "QUESTION", text: s };
}

export function elapsedSeconds(i: { startedAt: Date; pausedAt: Date | null; pausedSeconds: number; completedAt: Date | null }, now = new Date()): number {
  const end = i.completedAt ?? i.pausedAt ?? now;
  return Math.max(0, Math.floor((end.getTime() - i.startedAt.getTime()) / 1000) - i.pausedSeconds);
}

// ── Série de jours ──

export function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Jours consécutifs d'entraînement ; la série tient encore si le dernier jour est hier. */
export function streak(dates: Date[], timeZone: string, now = new Date()): number {
  const days = new Set(dates.map((d) => dayKey(d, timeZone)));
  const cursor = new Date(`${dayKey(now, timeZone)}T12:00:00Z`);
  const key = () => cursor.toISOString().slice(0, 10);
  if (!days.has(key())) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let count = 0;
  while (days.has(key())) {
    count++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return count;
}
