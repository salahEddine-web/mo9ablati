// Fournisseur gratuit facultatif (AI_PROVIDER=gemini) : API REST generateContent de Google.
import "server-only";
import { z } from "zod";

export const geminiModel = () => process.env.GEMINI_MODEL || "gemini-flash-latest";
const base = () => process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

export type GeminiMessage = { role: "user" | "assistant"; text: string };
export type GeminiUsage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number };
export type GeminiResult = { text: string; finish: string | null; usage: GeminiUsage };

export class GeminiError extends Error {
  constructor(public status: number) {
    super(`Gemini : erreur ${status}`);
  }
}

type Chunk = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; cachedContentTokenCount?: number };
};

/** Schéma JSON accepté par Gemini : sans les mots-clés qu'il ignore ou refuse. */
export function jsonSchema(schema: z.ZodType) {
  return JSON.parse(JSON.stringify(z.toJSONSchema(schema), (key, value) => (key === "$schema" || key === "maxLength" ? undefined : value)));
}

async function request(body: object, method: string): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError(401);
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${base()}/v1beta/models/${encodeURIComponent(geminiModel())}:${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
    if (response.ok) return response;
    // Surcharge passagère : une seconde tentative. Un quota dépassé (429) est signalé tel quel.
    if (response.status < 500 || attempt === 2) throw new GeminiError(response.status);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

function read(chunk: Chunk, result: GeminiResult, onDelta?: (text: string) => void) {
  const candidate = chunk.candidates?.[0];
  const text = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  if (text) {
    result.text += text;
    onDelta?.(text);
  }
  result.finish = chunk.promptFeedback?.blockReason ?? candidate?.finishReason ?? result.finish;
  const u = chunk.usageMetadata;
  if (u) {
    result.usage = {
      input_tokens: u.promptTokenCount ?? 0,
      output_tokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
      cache_read_input_tokens: u.cachedContentTokenCount ?? 0,
    };
  }
}

export async function gemini(system: string, messages: GeminiMessage[], options: { schema?: z.ZodType; onDelta?: (text: string) => void }): Promise<GeminiResult> {
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
    ...(options.schema && { generationConfig: { responseMimeType: "application/json", responseJsonSchema: jsonSchema(options.schema) } }),
  };
  const result: GeminiResult = { text: "", finish: null, usage: { input_tokens: 0, output_tokens: 0 } };
  if (!options.onDelta) {
    read((await (await request(body, "generateContent")).json()) as Chunk, result);
    return result;
  }
  const response = await request(body, "streamGenerateContent?alt=sse");
  let buffer = "";
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) if (line.startsWith("data:")) read(JSON.parse(line.slice(5)) as Chunk, result, options.onDelta);
  }
  if (buffer.startsWith("data:")) read(JSON.parse(buffer.slice(5)) as Chunk, result, options.onDelta);
  return result;
}
