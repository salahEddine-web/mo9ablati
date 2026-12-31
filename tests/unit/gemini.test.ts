import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { streamText, structured } from "@/server/ai/client";
import { evaluationSchema } from "@/server/ai/schemas";
import { jsonSchema } from "@/server/ai/gemini";

const logs: { status: string; model: string; costMicroUsd: number }[] = [];
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: { usageLog: { create: async ({ data }: { data: (typeof logs)[number] }) => logs.push(data) } } }));

const ctx = { userId: "u", operation: "EVALUATION" as const };
const reply = (text: string, finishReason = "STOP") => ({
  candidates: [{ content: { parts: [{ text: "réflexion", thought: true }, { text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
});

const sse = (...chunks: object[]) => new Response(chunks.map((c) => `data: ${JSON.stringify(c)}\r\n\r\n`).join(""));
const down = (status: number) => Response.json({ error: { code: status, message: "The model is overloaded." } }, { status });
const models = (fetch: ReturnType<typeof vi.fn>) => fetch.mock.calls.map(([url]) => /models\/(.+):/.exec(url as string)![1]);

describe("fournisseur Gemini", () => {
  beforeEach(() => {
    logs.length = 0;
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "clé-de-test");
    vi.stubEnv("GEMINI_MODEL", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("diffuse le texte du recruteur, même découpé au milieu d'une ligne", async () => {
    const sse = `data: ${JSON.stringify(reply("[QUESTION] Bon", ""))}\r\n\r\ndata: ${JSON.stringify(reply("jour ?"))}\r\n\r\n`;
    const bytes = new TextEncoder().encode(sse);
    const fetch = vi.fn().mockResolvedValue(
      new Response(new ReadableStream({ start(c) { c.enqueue(bytes.slice(0, 25)); c.enqueue(bytes.slice(25)); c.close(); } })),
    );
    vi.stubGlobal("fetch", fetch);
    let text = "";
    await streamText(ctx, "système", [{ role: "user", content: "a" }, { role: "assistant", content: "b" }], (d) => (text += d));
    expect(text).toBe("[QUESTION] Bonjour ?");
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toContain("/v1beta/models/gemini-flash-latest:streamGenerateContent?alt=sse");
    expect(JSON.parse(init.body).contents.map((c: { role: string }) => c.role)).toEqual(["user", "model"]);
    expect(logs[0]).toMatchObject({ status: "OK", model: "gemini-flash-latest", costMicroUsd: 0 });
  });

  it("valide la sortie JSON et réessaie une fois", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(sse(reply("pas du JSON")))
      .mockResolvedValueOnce(sse(reply('{"ok"'), reply(":true}")));
    vi.stubGlobal("fetch", fetch);
    expect(await structured(ctx, "s", "c", z.object({ ok: z.boolean() }))).toEqual({ ok: true });
    expect(logs.map((l) => l.status)).toEqual(["INVALID_OUTPUT", "OK"]);
  });

  it("bascule sur un second modèle quand le premier est surchargé", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(down(503)).mockResolvedValueOnce(sse(reply("Bonjour")));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let text = "";
    await streamText(ctx, "s", [{ role: "user", content: "a" }], (d) => (text += d));
    expect(text).toBe("Bonjour");
    expect(models(fetch)).toEqual(["gemini-flash-latest", "gemini-flash-lite-latest"]);
    expect(logs).toMatchObject([{ status: "OK", model: "gemini-flash-lite-latest" }]);
  });

  it("coupe un appel muet au bout de 25 secondes", async () => {
    vi.useFakeTimers();
    const silent = (_: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)));
    const fetch = vi.fn().mockImplementationOnce(silent).mockResolvedValueOnce(sse(reply("Bonjour")));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let text = "";
    const done = streamText(ctx, "s", [{ role: "user", content: "a" }], (d) => (text += d));
    await vi.advanceTimersByTimeAsync(24_000);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2_000);
    vi.useRealTimers();
    await done;
    expect(text).toBe("Bonjour");
  });

  it("ne recommence pas un texte déjà affiché", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(sse(reply("Bon", ""), { error: { code: 503, message: "coupé" } }));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(streamText(ctx, "s", [{ role: "user", content: "a" }], () => {})).rejects.toMatchObject({ code: "ai" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("n'insiste pas avec une clé refusée", async () => {
    const fetch = vi.fn().mockResolvedValue(down(403));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(structured(ctx, "s", "c", z.object({}))).rejects.toMatchObject({ code: "ai" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("signale un quota dépassé sur tous les modèles", async () => {
    const fetch = vi.fn().mockImplementation(async () => down(429));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(structured(ctx, "s", "c", z.object({}))).rejects.toMatchObject({ code: "rate" });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("prépare un schéma sans mots-clés superflus", () => {
    const text = JSON.stringify(jsonSchema(evaluationSchema));
    expect(text).not.toContain("maxLength");
    expect(text).not.toContain("$schema");
  });
});
