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
      .mockResolvedValueOnce(Response.json(reply("pas du JSON")))
      .mockResolvedValueOnce(Response.json(reply('{"ok":true}')));
    vi.stubGlobal("fetch", fetch);
    expect(await structured(ctx, "s", "c", z.object({ ok: z.boolean() }))).toEqual({ ok: true });
    expect(logs.map((l) => l.status)).toEqual(["INVALID_OUTPUT", "OK"]);
  });

  it("signale un quota dépassé", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(structured(ctx, "s", "c", z.object({}))).rejects.toMatchObject({ code: "rate" });
  });

  it("prépare un schéma sans mots-clés superflus", () => {
    const text = JSON.stringify(jsonSchema(evaluationSchema));
    expect(text).not.toContain("maxLength");
    expect(text).not.toContain("$schema");
  });
});
