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

function read(chunk: Chunk, result: GeminiResult, onText: (text: string) => void) {
  const candidate = chunk.candidates?.[0];
  const text = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  if (text) {
    result.text += text;
    onText(text);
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

async function attempt(model: string, body: string, call: AbortController, onText: (text: string) => void): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError(401, "GEMINI_API_KEY est vide");
  // Coupe une réponse commencée qui s'arrête en route.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const alive = () => {
    clearTimeout(timer);
    timer = setTimeout(() => call.abort(new GeminiError(504, `réponse interrompue depuis ${STALL / 1000} s`)), STALL);
  };
  try {
    const response = await fetch(`${base()}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body,
      signal: call.signal,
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
      read(chunk, result, onText);
    };
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      lines.forEach(line);
      if (result.text) alive();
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

/** Trop de demandes chez Google : réessayer plus tard a un sens. */
export const isOverloaded = (error: unknown) => error instanceof GeminiError && [429, 503, 504].includes(error.status);

const STALL = 25_000;
// Attente avant chaque nouvel essai après un échec.
const PAUSES = [0, 0, 2_000, 5_000];

/**
 * Appelle le modèle choisi. S'il échoue ou reste muet, un second modèle gratuit part à son tour,
 * sans couper le premier : le premier qui écrit est gardé, l'autre est arrêté.
 */
export function gemini(system: string, messages: GeminiMessage[], { schema, onDelta }: Options): Promise<GeminiResult> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
    ...(schema && { generationConfig: { responseMimeType: "application/json", responseJsonSchema: jsonSchema(schema) } }),
  });
  const first = geminiModel();
  const second = first === LITE ? FLASH : LITE;
  const models = [first, second, first, second];
  // Une évaluation demande plus de réflexion qu'une question du recruteur.
  const [relay, patience] = schema ? [12_000, 45_000] : [8_000, 30_000];

  return new Promise((resolve, reject) => {
    const running = new Set<AbortController>();
    let launched = 0;
    let next: ReturnType<typeof setTimeout> | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined;

    /** Arrête les minuteurs et tous les appels, sauf celui qui est gardé. */
    const keep = (kept?: AbortController) => {
      clearTimeout(next);
      clearTimeout(deadline);
      for (const call of [...running]) {
        if (call === kept) continue;
        running.delete(call);
        call.abort();
      }
    };
    const fail = (error: unknown) => {
      keep();
      reject(error);
    };
    const wait = () => {
      deadline = setTimeout(() => fail(new GeminiError(504, `aucune réponse en ${patience / 1000} s`)), patience);
    };

    const launch = () => {
      const model = models[launched++]!;
      const call = new AbortController();
      let writing = false;
      running.add(call);
      clearTimeout(next);
      if (launched < models.length) next = setTimeout(launch, relay);

      attempt(model, body, call, (text) => {
        if (!running.has(call)) return;
        if (!writing) keep(call);
        writing = true;
        onDelta?.(text);
      }).then(
        (result) => {
          if (!running.has(call)) return;
          keep();
          resolve(result);
        },
        (error: unknown) => {
          if (!running.delete(call)) return; // arrêté au profit d'un autre
          // Un texte déjà affiché ne peut pas être repris depuis le début.
          if (!worthRetrying(error) || (writing && onDelta)) return fail(error);
          console.warn(`${model} indisponible :`, error instanceof Error ? error.message : error);
          if (launched < models.length) {
            clearTimeout(next);
            next = setTimeout(launch, PAUSES[launched]);
            if (writing) wait();
          } else if (running.size === 0) fail(error);
        },
      );
    };
    wait();
    launch();
  });
}
