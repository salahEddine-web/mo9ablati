import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import type { AiOperation, AiStatus } from "@/generated/prisma/enums";
import { db } from "../db";
import { AppError } from "../errors";
import { gemini, GeminiError, geminiModel, type GeminiResult } from "./gemini";

export const isFakeAi = () => process.env.AI_FAKE === "1" && !process.env.VERCEL;
const geminiEnabled = () => process.env.AI_PROVIDER === "gemini";
export const recruiterModel = () => process.env.AI_MODEL_RECRUITER || "claude-opus-5-6";
export const evaluatorModel = () => process.env.AI_MODEL_EVALUATOR || "claude-opus-5-6";

let client: Anthropic | undefined;
const anthropic = () => (client ??= new Anthropic());

const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

// USD par million de jetons : [entrée, sortie, lecture cache]
const PRICES: Record<string, [number, number, number]> = {
  "claude-opus-5-6": [4, 20, 0.2],
  "claude-sonnet-5-6": [2, 10, 0.1],
  "claude-haiku-5-5": [0.1, 0.5, 0.01],
};

export type Context = { userId: string; interviewId?: string; operation: AiOperation };

type Usage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };

async function logUsage(ctx: Context, model: string, status: AiStatus, startedAt: number, usage?: Usage, requestId?: string | null) {
  // Gemini est utilisé sur son offre gratuite : coût non compté.
  const [input, output, read] = model.startsWith("gemini") ? [0, 0, 0] : (PRICES[model] ?? [4, 20, 0.2]);
  const inputTokens = usage?.input_tokens ?? 0;
  const outputTokens = usage?.output_tokens ?? 0;
  const cacheReadTokens = usage?.cache_read_input_tokens ?? 0;
  const cacheWriteTokens = usage?.cache_creation_input_tokens ?? 0;
  await db.usageLog.create({
    data: {
      ...ctx,
      model,
      status,
      inputTokens,
      outputTokens,
      cacheReadTokens,
      cacheWriteTokens,
      // prix en $/Mjetons = micro-dollars par jeton
      costMicroUsd: Math.round(inputTokens * input + outputTokens * output + cacheReadTokens * read + cacheWriteTokens * input * 1.25),
      latencyMs: Date.now() - startedAt,
      requestId: requestId ?? null,
    },
  });
}

const blocked = (finish: string | null) => /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(finish ?? "");

function geminiFailure(error: unknown) {
  const status = error instanceof GeminiError ? error.status : 0;
  console.error("Erreur API Gemini", status || error);
  return status === 429 ? new AppError("rate", 429) : new AppError("ai", 502);
}

const plain = (content: Anthropic.Beta.BetaMessageParam["content"]) =>
  typeof content === "string" ? content : (content ?? []).map((b) => (b.type === "text" ? b.text : "")).join("");

async function geminiStream(ctx: Context, system: string, messages: Anthropic.Beta.BetaMessageParam[], onDelta: (text: string) => void) {
  const startedAt = Date.now();
  let status: AiStatus = "ERROR";
  let result: GeminiResult | undefined;
  try {
    result = await gemini(system, messages.map((m) => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, text: plain(m.content) })), { onDelta });
    if (blocked(result.finish) || !result.text) {
      status = "REFUSED";
      throw new AppError("ai", 502);
    }
    status = "OK";
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw geminiFailure(error);
  } finally {
    await logUsage(ctx, geminiModel(), status, startedAt, result?.usage);
  }
}

async function geminiStructured<S extends z.ZodType>(ctx: Context, system: string, content: string, schema: S): Promise<z.infer<S>> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const startedAt = Date.now();
    let status: AiStatus = "ERROR";
    let result: GeminiResult | undefined;
    try {
      result = await gemini(system, [{ role: "user", text: content }], { schema });
      if (blocked(result.finish)) status = "REFUSED";
      else {
        let json: unknown;
        try {
          json = JSON.parse(result.text);
        } catch {}
        const parsed = result.finish === "STOP" ? schema.safeParse(json) : null;
        if (parsed?.success) {
          status = "OK";
          return parsed.data;
        }
        status = "INVALID_OUTPUT";
      }
    } catch (error) {
      throw geminiFailure(error);
    } finally {
      await logUsage(ctx, geminiModel(), status, startedAt, result?.usage);
    }
    if (status === "REFUSED") break;
  }
  throw new AppError("ai", 502);
}

/** Texte du recruteur, en streaming. */
export async function streamText(
  ctx: Context,
  system: string,
  messages: Anthropic.Beta.BetaMessageParam[],
  onDelta: (text: string) => void,
): Promise<void> {
  if (geminiEnabled()) return geminiStream(ctx, system, messages, onDelta);
  const model = recruiterModel();
  const startedAt = Date.now();
  let status: AiStatus = "ERROR";
  let usage: Usage | undefined;
  let requestId: string | null | undefined;
  try {
    const stream = anthropic().beta.messages.stream({
      model,
      max_tokens: 8000,
      system,
      messages,
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      ...FALLBACK,
    });
    stream.on("text", onDelta);
    const message = await stream.finalMessage();
    usage = message.usage;
    requestId = stream.request_id;
    if (message.stop_reason === "refusal") {
      status = "REFUSED";
      throw new AppError("ai", 502);
    }
    status = "OK";
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Erreur API Claude", error instanceof Anthropic.APIError ? error.status : error);
    throw new AppError("ai", 502);
  } finally {
    await logUsage(ctx, model, status, startedAt, usage, requestId);
  }
}

/** Sortie JSON validée par Zod : une seconde tentative, puis une erreur claire. */
export async function structured<S extends z.ZodType>(ctx: Context, system: string, content: string, schema: S): Promise<z.infer<S>> {
  if (geminiEnabled()) return geminiStructured(ctx, system, content, schema);
  const model = evaluatorModel();
  for (let attempt = 1; attempt <= 2; attempt++) {
    const startedAt = Date.now();
    let status: AiStatus = "ERROR";
    let usage: Usage | undefined;
    let requestId: string | null | undefined;
    try {
      const stream = anthropic().beta.messages.stream({
        model,
        max_tokens: 32000,
        system,
        messages: [{ role: "user", content }],
        output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
        ...FALLBACK,
      });
      const message = await stream.finalMessage();
      usage = message.usage;
      requestId = stream.request_id;
      if (message.stop_reason === "refusal") status = "REFUSED";
      else {
        const parsed = message.stop_reason === "end_turn" ? schema.safeParse(message.parsed_output) : null;
        if (parsed?.success) {
          status = "OK";
          return parsed.data;
        }
        status = "INVALID_OUTPUT";
      }
    } catch (error) {
      // Erreurs réseau/API : le SDK a déjà réessayé. Sinon, c'est une sortie illisible.
      if (error instanceof Anthropic.APIError) {
        console.error("Erreur API Claude", error.status);
        throw new AppError("ai", 502);
      }
      status = "INVALID_OUTPUT";
    } finally {
      await logUsage(ctx, model, status, startedAt, usage, requestId);
    }
    if (status === "REFUSED") break;
  }
  throw new AppError("ai", 502);
}
