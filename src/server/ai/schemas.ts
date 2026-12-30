import { z } from "zod";
import { EXERCISES, TAGS } from "@/lib/options";

const score = z.number().int().min(0).max(100);
const line = z.string().max(600);

export const feedbackSchema = z.object({
  strengths: z.array(line),
  weaknesses: z.array(line),
  quote: z.string().describe("Extrait copié mot pour mot de la réponse"),
  improved: z.string().describe("Réponse améliorée, fondée uniquement sur les faits fournis"),
  score,
});

export const evaluationSchema = z.object({
  criteria: z.object({
    relevance: score,
    clarity: score,
    structure: score,
    examples: score,
    motivation: score,
    technical: score.nullable().describe("null si aucune compétence technique n'a été abordée"),
  }),
  decisionReasons: z.array(line).min(1),
  weaknessTags: z.array(z.enum(TAGS)),
  priorities: z.array(z.object({ title: line, why: line, exercise: z.enum(EXERCISES) })).min(3),
  actionPlan: z.array(z.object({ day: z.number().int(), title: line, task: line })).min(7),
  questions: z.array(feedbackSchema.extend({ id: z.string() })),
});

export const refusalResultSchema = z.object({
  hypotheses: z.array(z.object({ cause: line, why: line, confidence: z.enum(["faible", "moyenne"]), tag: z.enum(TAGS) })).min(1),
  emailSubject: line,
  emailBody: z.string().max(3000),
});

export type Feedback = z.infer<typeof feedbackSchema>;
export type Evaluation = z.infer<typeof evaluationSchema>;
export type RefusalResult = z.infer<typeof refusalResultSchema>;
