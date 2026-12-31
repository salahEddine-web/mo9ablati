// Fournisseur gratuit facultatif (AI_PROVIDER=gemini) : API REST generateContent de Google.
import "server-only";
import { z } from "zod";

const FLASH = "gemini-flash-latest";
const LITE = "gemini-flash-lite-latest";
export const geminiModel = () => process.env.GEMINI_MODEL || FLASH;
const base = () => process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

export type GeminiMessage = { role: "user" | "assistant"; text: string };
export type GeminiUsage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number };
export type GeminiResult = { model: string; text: string; finish: string | null; usage: GeminiUsage };

export class GeminiError extends Error {
  constructor(
    public status: number,
    detail = "",
  ) {
    super(`Gemini : erreur ${status} ${detail}`.trim());
  }
}

export const isBlocked = (finish: string | null) => /SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(finish ?? "");

type Chunk = {
  error?: { code?: number; message?: string };
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; cachedContentTokenCount?: number };
};

/** Schéma JSON accepté par Gemini : sans les mots-clés qu'il ignore ou refuse. */
export function jsonSchema(schema: z.ZodType) {
  return JSON.parse(JSON.stringify(z.toJSONSchema(schema), (key, value) => (key === "$schema" || key === "maxLength" ? undefined : value)));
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

type Options = { schema?: z.ZodType; onDelta?: (text: string) => void };

async function attempt(model: string, body: string, options: Options): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError(401, "GEMINI_API_KEY est vide");
  // Coupe un appel muet : le délai repart à chaque morceau reçu.
  const abort = new AbortController();
  const patience = options.schema ? 60_000 : 25_000;
  const silent = () => abort.abort(new GeminiError(504, `aucune réponse en ${patience / 1000} s`));
  let timer = setTimeout(silent, patience);
  try {
    const response = await fetch(`${base()}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body,
      signal: abort.signal,
    });
    if (!response.ok || !response.body) {
      const detail = await response.json().catch(() => null) as Chunk | null;
      throw new GeminiError(response.status, detail?.error?.message?.slice(0, 300));
    }
    const result: GeminiResult = { model, text: "", finish: null, usage: { input_tokens: 0, output_tokens: 0 } };
    const line = (text: string) => {
      if (!text.startsWith("data:")) return;
      const chunk = JSON.parse(text.slice(5)) as Chunk;
      if (chunk.error) throw new GeminiError(chunk.error.code ?? 500, chunk.error.message?.slice(0, 300));
      read(chunk, result, options.onDelta);
    };
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      clearTimeout(timer);
      timer = setTimeout(silent, patience);
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      lines.forEach(line);
    }
    line(buffer);
    if (!result.text && !isBlocked(result.finish)) throw new GeminiError(502, `réponse vide (${result.finish})`);
    return result;
  } finally {
    clearTimeout(timer);
  }
}

// Surcharge, quota, modèle retiré ou coupure réseau : un autre modèle peut répondre.
// Une clé ou une requête refusée (400, 401, 403) échouerait partout.
const worthRetrying = (error: unknown) => !(error instanceof GeminiError) || error.status === 404 || error.status === 429 || error.status >= 500;

/** Appelle le modèle choisi puis, s'il est indisponible, un second modèle gratuit. */
export async function gemini(system: string, messages: GeminiMessage[], options: Options): Promise<GeminiResult> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
    ...(options.schema && { generationConfig: { responseMimeType: "application/json", responseJsonSchema: jsonSchema(options.schema) } }),
  });
  let started = false;
  const onDelta = options.onDelta && ((text: string) => {
    started = true;
    options.onDelta!(text);
  });
  const first = geminiModel();
  const models = [first, first === LITE ? FLASH : LITE, first];
  for (let i = 0; ; i++) {
    try {
      return await attempt(models[i]!, body, { ...options, onDelta });
    } catch (error) {
      // Un texte déjà affiché ne peut pas être repris depuis le début.
      if (started || i === models.length - 1 || !worthRetrying(error)) throw error;
      console.warn(`${models[i]} indisponible, essai avec ${models[i + 1]} :`, error instanceof Error ? error.message : error);
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
}
