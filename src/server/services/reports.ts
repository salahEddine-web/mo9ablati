import "server-only";
import { checkQuote, decisionFor, fence, globalScore, maskInventedNumbers } from "@/lib/logic";
import { db } from "../db";
import { AppError } from "../errors";
import { isFakeAi, structured } from "../ai/client";
import { fakeEvaluation } from "../ai/fake";
import { EVALUATOR_SYSTEM } from "../ai/prompts/evaluator";
import { evaluationSchema } from "../ai/schemas";
import { getInterview } from "./interviews";

export const STALE_MS = 6 * 60 * 1000;

export async function generateReport(userId: string, interviewId: string) {
  const interview = await getInterview(userId, interviewId);
  if (interview.kind === "PRACTICE") throw new AppError("invalid");
  if (interview.report?.status === "READY") return;
  const answered = interview.questions.filter((q) => q.answers.length);
  if (!answered.length) throw new AppError("invalid");
  // Seule une action explicite du candidat termine l'entretien.
  if (interview.status !== "COMPLETED") throw new AppError("invalid", 409);

  // Réserver la génération : un seul appel IA à la fois par entretien.
  const created = await db.report.createMany({ data: [{ interviewId }], skipDuplicates: true });
  if (!created.count) {
    const claimed = await db.report.updateMany({
      where: { interviewId, OR: [{ status: "FAILED" }, { status: "PENDING", updatedAt: { lt: new Date(Date.now() - STALE_MS) } }] },
      data: { status: "PENDING", errorCode: null },
    });
    if (!claimed.count) return; // génération déjà en cours
  }

  try {
    const items = answered.map((q) => ({ id: q.id, question: q.text, answer: q.answers[0]!.content }));
    const content = [
      `Langue du rapport : ${interview.language}. Type : ${interview.type}. Difficulté : ${interview.difficulty}.`,
      `Questions principales prévues : ${interview.plannedQuestions} ; réponses données : ${items.length}.`,
      fence("poste", interview.role),
      interview.jobOffer ? fence("offre", interview.jobOffer) : "",
      interview.resumeSnapshot ? fence("cv", interview.resumeSnapshot) : "Aucun CV fourni.",
      ...items.map((i) => fence(`echange id="${i.id}"`, `Question : ${i.question}\nRéponse : ${i.answer}`)),
    ].filter(Boolean).join("\n");

    const result = isFakeAi()
      ? fakeEvaluation(items)
      : await structured({ userId, interviewId, operation: "EVALUATION" }, EVALUATOR_SYSTEM, content, evaluationSchema);

    const sources = [interview.resumeSnapshot ?? "", ...items.map((i) => i.answer)].join("\n");
    const updates = items.flatMap((item) => {
      const f = result.questions.find((q) => q.id === item.id);
      if (!f) return [];
      const answer = answered.find((q) => q.id === item.id)!.answers[0]!;
      const evaluation = {
        strengths: f.strengths,
        weaknesses: f.weaknesses,
        quote: checkQuote(f.quote, item.answer),
        improved: maskInventedNumbers(f.improved, sources),
      };
      return [db.answer.update({ where: { id: answer.id }, data: { evaluation, score: f.score } })];
    });
    const total = globalScore(result.criteria);
    await db.$transaction([
      ...updates,
      db.report.update({
        where: { interviewId },
        data: {
          status: "READY",
          ...result.criteria,
          globalScore: total,
          decision: decisionFor(total),
          decisionReasons: result.decisionReasons,
          weaknessTags: result.weaknessTags,
          priorities: result.priorities.slice(0, 3),
          actionPlan: result.actionPlan.slice(0, 7),
        },
      }),
    ]);
  } catch (error) {
    await db.report.update({ where: { interviewId }, data: { status: "FAILED", errorCode: "ai" } });
    throw error;
  }
}
