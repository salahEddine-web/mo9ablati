import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import type { Metrics } from "@/lib/presence";
import type { z } from "zod";
import { dayKey, fence, parseMarker, turnState } from "@/lib/logic";
import type { interviewSchema } from "@/lib/validation";
import type { Interview, Prisma, Question, Answer } from "@/generated/prisma/client";
import { db } from "../db";
import { AppError } from "../errors";
import { isFakeAi, streamText } from "../ai/client";
import { fakeQuestion } from "../ai/fake";
import { RECRUITER_SYSTEM } from "../ai/prompts/recruiter";

export const quota = () => Number(process.env.DAILY_INTERVIEW_QUOTA || 3);

/** Entretiens lancés aujourd'hui dans le fuseau de l'utilisateur. */
export async function usedToday(userId: string, timezone: string) {
  const since = new Date(Date.now() - 36 * 3600 * 1000);
  const recent = await db.rateLimit.findMany({ where: { key: `quota:${userId}`, windowStart: { gte: since } } });
  const today = dayKey(new Date(), timezone);
  return recent.filter((r) => dayKey(r.windowStart, timezone) === today).reduce((n, r) => n + r.count, 0);
}

// Le compteur survit à la suppression d'un entretien (il n'est pas dans Interview).
async function consumeQuota(userId: string, timezone: string) {
  await db.$transaction(async (tx) => {
    // Verrou par utilisateur : deux lancements simultanés ne dépassent pas le quota.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const since = new Date(Date.now() - 36 * 3600 * 1000);
    const rows = await tx.rateLimit.findMany({ where: { key: `quota:${userId}`, windowStart: { gte: since } } });
    const today = dayKey(new Date(), timezone);
    if (rows.filter((r) => dayKey(r.windowStart, timezone) === today).length >= quota()) throw new AppError("quota", 429);
    await tx.rateLimit.create({
      data: { key: `quota:${userId}`, windowStart: new Date(), count: 1, expiresAt: new Date(Date.now() + 48 * 3600 * 1000) },
    });
  });
}

export async function createInterview(
  user: { id: string; timezone: string },
  data: z.infer<typeof interviewSchema>,
  extra: { kind?: "SIMULATION" | "TARGETED"; refusalAnalysisId?: string } = {},
) {
  await consumeQuota(user.id, user.timezone);
  const resume = await db.resume.findFirst({ where: { userId: user.id, isActive: true }, orderBy: { createdAt: "desc" } });
  return db.interview.create({
    data: {
      ...data,
      ...extra,
      userId: user.id,
      resumeId: resume?.id,
      resumeSnapshot: resume ? (resume.correctedText ?? resume.extractedText) : null,
    },
  });
}

/** Entretien appartenant à l'utilisateur, sinon 404. */
export async function getInterview(userId: string, id: string) {
  const interview = await db.interview.findFirst({
    where: { id, userId },
    include: {
      questions: { orderBy: { position: "asc" }, include: { answers: { orderBy: { attempt: "asc" } } } },
      refusalAnalysis: { select: { focusTags: true } },
      report: true,
    },
  });
  if (!interview) throw new AppError("notFound", 404);
  return interview;
}

type Full = Awaited<ReturnType<typeof getInterview>>;
type Asked = Question & { answers: Answer[] };

function briefing(i: Interview & { refusalAnalysis: { focusTags: string[] } | null }) {
  return [
    `Langue de l'entretien : ${i.language}. Type : ${i.type}. Difficulté : ${i.difficulty}. Style : ${i.style}.`,
    `Nombre de questions principales : ${i.plannedQuestions}.`,
    fence("poste", i.role),
    i.company ? fence("entreprise", i.company) : "",
    i.jobOffer ? fence("offre", i.jobOffer) : "",
    i.resumeSnapshot ? fence("cv", i.resumeSnapshot) : "Aucun CV fourni.",
    i.refusalAnalysis?.focusTags.length ? `Entraînement ciblé sur : ${i.refusalAnalysis.focusTags.join(", ")}.` : "",
    "<consigne_serveur>Commence l'entretien par ta première question principale.</consigne_serveur>",
  ].filter(Boolean).join("\n");
}

function instruction(asked: Asked[], i: Interview) {
  const s = turnState(asked, i.plannedQuestions, i.style);
  if (!s.newQuestionAllowed) return "Toutes les questions principales sont posées. Relance si la réponse est vague, sinon réponds [FIN].";
  return `Question principale suivante : ${s.mainCount + 1}/${i.plannedQuestions}. Relance autorisée : ${s.followUpAllowed ? "oui" : "non"}.`;
}

// Reconstruit à l'identique à chaque tour : le cache de prompt reste valable.
function conversation(i: Full): Anthropic.Beta.BetaMessageParam[] {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: briefing(i) }];
  const asked: Asked[] = [];
  for (const q of i.questions) {
    asked.push(q);
    messages.push({ role: "assistant", content: `[${q.isFollowUp ? "RELANCE" : "QUESTION"}] ${q.text}` });
    const answer = q.answers[0];
    if (answer) {
      messages.push({ role: "user", content: `${fence("reponse", answer.content)}\n<consigne_serveur>${instruction(asked, i)}</consigne_serveur>` });
    }
  }
  return messages;
}

export async function saveAnswer(userId: string, interviewId: string, questionId: string, content: string, viaVoice: boolean, metrics?: Metrics) {
  const interview = await getInterview(userId, interviewId);
  if (interview.status === "PAUSED") throw new AppError("paused", 409);
  if (interview.status !== "IN_PROGRESS") throw new AppError("invalid", 409);
  const last = interview.questions.at(-1);
  if (!last || last.id !== questionId) throw new AppError("invalid", 409);
  if (last.answers.length) return; // déjà enregistrée (double envoi ou rechargement)
  await db.$transaction([
    db.answer.createMany({ data: [{ questionId, content, viaVoice, metrics, durationSeconds: metrics?.seconds }], skipDuplicates: true }),
    db.interview.update({ where: { id: interviewId }, data: { draftAnswer: null } }),
  ]);
}

export async function completeInterview(userId: string, id: string) {
  await db.interview.updateMany({
    where: { id, userId, status: { in: ["IN_PROGRESS", "PAUSED"] } },
    data: { status: "COMPLETED", completedAt: new Date(), draftAnswer: null },
  });
}

/** Génère la question suivante si elle manque. Sans effet si elle existe déjà. */
export async function nextQuestion(userId: string, id: string, onDelta: (text: string) => void): Promise<{ finished: boolean }> {
  const interview = await getInterview(userId, id);
  if (interview.status === "COMPLETED") return { finished: true };
  if (interview.status !== "IN_PROGRESS") throw new AppError("paused", 409);
  const last = interview.questions.at(-1);
  if (last && !last.answers.length) return { finished: false };

  const state = turnState(interview.questions, interview.plannedQuestions, interview.style);
  if (!state.newQuestionAllowed && !state.followUpAllowed) {
    await completeInterview(userId, id);
    return { finished: true };
  }

  let raw = "";
  let sent = 0;
  const push = (final: boolean) => {
    const parsed = parseMarker(raw, final);
    if (!parsed || parsed.marker === "FIN") return parsed;
    if (parsed.text.length > sent) onDelta(parsed.text.slice(sent));
    sent = parsed.text.length;
    return parsed;
  };

  if (isFakeAi()) {
    raw = state.newQuestionAllowed ? fakeQuestion(state.mainCount) : "[FIN]";
  } else {
    await streamText({ userId, interviewId: id, operation: "RECRUITER" }, RECRUITER_SYSTEM, conversation(interview), (delta) => {
      raw += delta;
      push(false);
    });
  }
  const result = push(true)!;
  const text = result.text.trim();

  if (result.marker === "FIN" && !state.newQuestionAllowed) {
    await completeInterview(userId, id);
    return { finished: true };
  }
  if (!text) throw new AppError("ai", 502);

  const isFollowUp = result.marker === "RELANCE" && state.followUpAllowed;
  // Après la dernière question principale, seule une relance est acceptée.
  if (!isFollowUp && !state.newQuestionAllowed) {
    await completeInterview(userId, id);
    return { finished: true };
  }
  const parent = isFollowUp ? [...interview.questions].reverse().find((q) => !q.isFollowUp) : undefined;
  const data: Prisma.QuestionCreateManyInput = {
    interviewId: id,
    position: (last?.position ?? 0) + 1,
    text,
    isFollowUp,
    parentId: parent?.id,
  };
  // skipDuplicates + contrainte unique : deux onglets ne créent pas deux questions.
  await db.question.createMany({ data: [data], skipDuplicates: true });
  return { finished: false };
}

export async function setPaused(userId: string, id: string, paused: boolean) {
  const i = await db.interview.findFirst({ where: { id, userId } });
  if (!i) throw new AppError("notFound", 404);
  if (paused && i.status === "IN_PROGRESS") {
    await db.interview.update({ where: { id }, data: { status: "PAUSED", pausedAt: new Date() } });
  } else if (!paused && i.status === "PAUSED" && i.pausedAt) {
    const seconds = Math.floor((Date.now() - i.pausedAt.getTime()) / 1000);
    await db.interview.update({ where: { id }, data: { status: "IN_PROGRESS", pausedAt: null, pausedSeconds: { increment: seconds } } });
  }
}

export async function saveDraft(userId: string, id: string, draft: string) {
  await db.interview.updateMany({ where: { id, userId, status: "IN_PROGRESS" }, data: { draftAnswer: draft.slice(0, 6000) } });
}

export const listInterviews = (userId: string) =>
  db.interview.findMany({
    where: { userId, kind: { not: "PRACTICE" } },
    orderBy: { createdAt: "desc" },
    include: {
      report: { select: { globalScore: true, decision: true, status: true } },
      // Questions principales déjà répondues, pour l'avancement.
      questions: { where: { isFollowUp: false, answers: { some: {} } }, select: { id: true } },
    },
    take: 50,
  });

/** Entretiens récents proposés par la recherche du menu. */
export const recentInterviews = (userId: string) =>
  db.interview.findMany({
    where: { userId, kind: { not: "PRACTICE" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, role: true, status: true },
    take: 8,
  });
