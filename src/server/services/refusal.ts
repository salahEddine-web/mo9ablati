import "server-only";
import type { z } from "zod";
import { fence } from "@/lib/logic";
import type { refusalSchema } from "@/lib/validation";
import { db } from "../db";
import { AppError } from "../errors";
import { rateLimit } from "../rate-limit";
import { isFakeAi, structured } from "../ai/client";
import { fakeRefusal } from "../ai/fake";
import { REFUSAL_SYSTEM } from "../ai/prompts/evaluator";
import { refusalResultSchema } from "../ai/schemas";

export async function analyseRefusal(userId: string, input: z.infer<typeof refusalSchema>) {
  await rateLimit(`refusal:${userId}`, 5, 86400);
  const content = [
    `Langue : ${input.language}.`,
    input.role ? fence("poste", input.role) : "",
    input.description ? fence("recit", input.description) : "",
    input.rejectionMail ? fence("email_de_refus", input.rejectionMail) : "",
  ].filter(Boolean).join("\n");
  const result = isFakeAi()
    ? fakeRefusal
    : await structured({ userId, operation: "REFUSAL_ANALYSIS" }, REFUSAL_SYSTEM, content, refusalResultSchema);
  const row = await db.refusalAnalysis.create({
    data: {
      userId,
      ...input,
      hypotheses: result.hypotheses,
      focusTags: [...new Set(result.hypotheses.map((h) => h.tag))],
      followUpMail: `${result.emailSubject}\n\n${result.emailBody}`,
    },
  });
  return row.id;
}

export async function getRefusal(userId: string, id: string) {
  const row = await db.refusalAnalysis.findFirst({ where: { id, userId } });
  if (!row) throw new AppError("notFound", 404);
  return row;
}
