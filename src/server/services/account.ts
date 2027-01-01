import "server-only";
import { db } from "../db";
import { deleteFiles } from "../storage";

export async function exportData(userId: string) {
  return db.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      createdAt: true,
      locale: true,
      timezone: true,
      profile: true,
      resumes: { select: { fileName: true, sizeBytes: true, extractedText: true, correctedText: true, createdAt: true } },
      interviews: { include: { questions: { include: { answers: true } }, report: true } },
      refusalAnalyses: true,
      gameScores: { select: { game: true, score: true, createdAt: true } },
      usageLogs: { select: { operation: true, model: true, inputTokens: true, outputTokens: true, createdAt: true } },
    },
  });
}

export async function deleteAccount(userId: string) {
  const resumes = await db.resume.findMany({ where: { userId }, select: { storageKey: true } });
  await deleteFiles(resumes.map((r) => r.storageKey));
  await db.rateLimit.deleteMany({ where: { key: { contains: userId } } });
  await db.user.delete({ where: { id: userId } });
}
