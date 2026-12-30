import "server-only";
import { checkQuote, fence, maskInventedNumbers } from "@/lib/logic";
import type { Language } from "@/lib/options";
import { db } from "../db";
import { AppError } from "../errors";
import { rateLimit } from "../rate-limit";
import { isFakeAi, structured } from "../ai/client";
import { fakeFeedback } from "../ai/fake";
import { COACH_SYSTEM } from "../ai/prompts/evaluator";
import { feedbackSchema } from "../ai/schemas";
import { getInterview } from "./interviews";

export async function startPractice(userId: string, bankItemId: string) {
  const item = await db.questionBank.findFirst({ where: { id: bankItemId, isActive: true } });
  if (!item) throw new AppError("notFound", 404);
  const existing = await db.interview.findFirst({ where: { userId, kind: "PRACTICE", questions: { some: { bankItemId } } } });
  if (existing) return existing.id;
  const created = await db.interview.create({
    data: {
      userId,
      kind: "PRACTICE",
      role: item.field,
      type: item.type,
      difficulty: item.difficulty,
      style: "BIENVEILLANT",
      language: item.language,
      plannedQuestions: 1,
      questions: { create: { position: 1, text: item.text, bankItemId } },
    },
  });
  return created.id;
}

export async function submitPractice(userId: string, interviewId: string, content: string, viaVoice: boolean) {
  const interview = await getInterview(userId, interviewId);
  const question = interview.questions[0];
  if (interview.kind !== "PRACTICE" || !question) throw new AppError("notFound", 404);
  await rateLimit(`practice:${userId}`, 20, 86400);

  const resume = await db.resume.findFirst({ where: { userId, isActive: true }, orderBy: { createdAt: "desc" } });
  const cv = resume?.correctedText ?? resume?.extractedText ?? "";
  const language: Language = interview.language;
  const feedback = isFakeAi()
    ? fakeFeedback(content)
    : await structured(
        { userId, interviewId, operation: "PRACTICE_FEEDBACK" },
        COACH_SYSTEM,
        [`Langue : ${language}.`, fence("question", question.text), cv ? fence("cv", cv) : "", fence("reponse", content)].filter(Boolean).join("\n"),
        feedbackSchema,
      );

  await db.answer.create({
    data: {
      questionId: question.id,
      attempt: (question.answers.at(-1)?.attempt ?? 0) + 1,
      content,
      viaVoice,
      score: feedback.score,
      evaluation: {
        strengths: feedback.strengths,
        weaknesses: feedback.weaknesses,
        quote: checkQuote(feedback.quote, content),
        improved: maskInventedNumbers(feedback.improved, `${cv}\n${content}`),
      },
    },
  });
}
