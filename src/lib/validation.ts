import { z } from "zod";
import { GAME_IDS } from "./games";
import { DIFFICULTIES, DURATIONS, EDUCATION, EXERCISES, EXPERIENCE, LANGUAGES, MODES, STYLES, TYPES } from "./options";
import { metricsSchema } from "./presence";

const text = (max: number) => z.string().trim().min(1).max(max);
const optional = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(200));
export const registerSchema = z.object({ name: text(80), email: emailSchema, password: z.string().min(10).max(128) });
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
export const profileSchema = z.object({
  field: text(120),
  educationLevel: z.enum(EDUCATION),
  experienceLevel: z.enum(EXPERIENCE),
  targetRole: text(120),
  preferredLanguage: z.enum(LANGUAGES),
});
export const interviewSchema = z.object({
  role: text(120),
  company: optional(120),
  jobOffer: optional(8000),
  type: z.enum(TYPES),
  difficulty: z.enum(DIFFICULTIES),
  style: z.enum(STYLES),
  plannedQuestions: z.coerce.number().refine((n) => (DURATIONS as readonly number[]).includes(n)),
  language: z.enum(LANGUAGES),
  mode: z.enum(MODES),
});
export const answerSchema = z.string().trim().min(1).max(6000);
export const nextSchema = z.object({
  answer: answerSchema.optional(),
  questionId: z.string().max(40).optional(),
  viaVoice: z.boolean().default(false),
  metrics: metricsSchema.optional(),
});
export const refusalSchema = z
  .object({ language: z.enum(LANGUAGES), role: optional(120), description: optional(5000), rejectionMail: optional(5000) })
  .refine((v) => v.description || v.rejectionMail);
export const gameSchema = z.object({ game: z.enum(GAME_IDS), score: z.int().min(0).max(100) });
export const bankSchema = z.object({
  field: text(80),
  type: z.enum(TYPES),
  difficulty: z.enum(DIFFICULTIES),
  language: z.enum(LANGUAGES),
  kind: z.enum(EXERCISES),
  text: text(600),
  tips: optional(600),
});
