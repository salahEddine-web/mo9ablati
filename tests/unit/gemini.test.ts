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
/** Appel qui ne répond jamais, sauf s'il est arrêté. */
const silent = (_: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)));
const quiet = () => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
};
const ok = z.object({ ok: z.boolean() });
const aborted = (fetch: ReturnType<typeof vi.fn>, call: number) => (fetch.mock.calls[call]![1] as RequestInit).signal!.aborted;
const models = (fetch: ReturnType<typeof vi.fn>) => fetch.mock.calls.map(([url]) => /models\/(.+):/.exec(url as string)![1]);

describe("fournisseur Gemini", () => {
  beforeEach(() => {
    logs.length = 0;
    vi.stubEnv("AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "clé-de-test");
    vi.stubEnv("GEMINI_MODEL", "");
  });
  afterEach(() => {
    vi.useRealTimers();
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

  it("lance le second modèle après 8 secondes de silence et garde le premier qui écrit", async () => {
    quiet();
    const fetch = vi.fn().mockImplementationOnce(silent).mockResolvedValueOnce(sse(reply("Bonjour")));
    vi.stubGlobal("fetch", fetch);
    let text = "";
    const done = streamText(ctx, "s", [{ role: "user", content: "a" }], (d) => (text += d));
    await vi.advanceTimersByTimeAsync(7_900);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    await done;
    expect(text).toBe("Bonjour");
    expect(aborted(fetch, 0)).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("garde le premier modèle s'il répond pendant que le second réfléchit", async () => {
    quiet();
    const slow = () => new Promise((resolve) => setTimeout(() => resolve(sse(reply('{"ok":true}'))), 15_000));
    const fetch = vi.fn().mockImplementationOnce(slow).mockImplementation(silent);
    vi.stubGlobal("fetch", fetch);
    const done = structured(ctx, "s", "c", ok);
    await vi.advanceTimersByTimeAsync(15_100);
    expect(await done).toEqual({ ok: true });
    expect(models(fetch)).toEqual(["gemini-flash-latest", "gemini-flash-lite-latest"]);
    expect(aborted(fetch, 1)).toBe(true);
    expect(logs).toMatchObject([{ status: "OK", model: "gemini-flash-latest" }]);
  });

  it("insiste quand le premier est muet et le second surchargé", async () => {
    quiet();
    const fetch = vi.fn().mockImplementationOnce(silent).mockResolvedValueOnce(down(503)).mockResolvedValueOnce(down(503)).mockResolvedValueOnce(sse(reply('{"ok":true}')));
    vi.stubGlobal("fetch", fetch);
    const done = structured(ctx, "s", "c", ok);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await done).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("abandonne après 45 secondes si aucun modèle ne répond", async () => {
    quiet();
    const fetch = vi.fn().mockImplementation(silent);
    vi.stubGlobal("fetch", fetch);
    const done = expect(structured(ctx, "s", "c", ok)).rejects.toMatchObject({ code: "busy" });
    await vi.advanceTimersByTimeAsync(45_000);
    await done;
    expect(fetch.mock.calls.every((_, i) => aborted(fetch, i))).toBe(true);
    expect(logs).toHaveLength(1);
  });

  it("reprend une évaluation coupée en route", async () => {
    quiet();
    const fetch = vi.fn().mockResolvedValueOnce(sse(reply('{"ok"', ""), { error: { code: 503, message: "coupé" } })).mockResolvedValueOnce(sse(reply('{"ok":true}')));
    vi.stubGlobal("fetch", fetch);
    const done = structured(ctx, "s", "c", ok);
    await vi.advanceTimersByTimeAsync(100);
    expect(await done).toEqual({ ok: true });
  });

  it("ne recommence pas un texte déjà affiché", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(sse(reply("Bon", ""), { error: { code: 503, message: "coupé" } }));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(streamText(ctx, "s", [{ role: "user", content: "a" }], () => {})).rejects.toMatchObject({ code: "busy" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("n'insiste pas avec une clé refusée", async () => {
    const fetch = vi.fn().mockResolvedValue(down(403));
    vi.stubGlobal("fetch", fetch);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(structured(ctx, "s", "c", z.object({}))).rejects.toMatchObject({ code: "ai" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("signale une surcharge ou un quota dépassé sur tous les modèles", async () => {
    quiet();
    const fetch = vi.fn().mockImplementation(async () => down(429));
    vi.stubGlobal("fetch", fetch);
    const done = expect(structured(ctx, "s", "c", z.object({}))).rejects.toMatchObject({ code: "busy" });
    await vi.advanceTimersByTimeAsync(8_000);
    await done;
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("prépare un schéma sans mots-clés superflus", () => {
    const text = JSON.stringify(jsonSchema(evaluationSchema));
    expect(text).not.toContain("maxLength");
    expect(text).not.toContain("$schema");
  });
});
