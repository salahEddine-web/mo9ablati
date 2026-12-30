// Vrai client Anthropic contre un faux serveur local : vérifie requêtes, flux et validation.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const logs: { status: string; costMicroUsd: number }[] = [];
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: { usageLog: { create: async ({ data }: { data: (typeof logs)[number] }) => logs.push(data) } } }));

let server: Server;
let replies: { text: string; stop: string }[] = [];
const requests: Record<string, unknown>[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      requests.push(JSON.parse(body));
      const reply = replies.shift()!;
      const events = [
        { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } },
        { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
        { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: reply.text } },
        { type: "content_block_stop", index: 0 },
        { type: "message_delta", delta: { stop_reason: reply.stop, stop_sequence: null }, usage: { output_tokens: 100 } },
        { type: "message_stop" },
      ];
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.end(events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "test-key";
});
afterAll(() => void server.close());

const ctx = { userId: "u", operation: "EVALUATION" as const };
const schema = z.object({ score: z.number().int().min(0).max(100) });

describe("client IA", () => {
  it("réessaie une fois quand le JSON est invalide, puis réussit", async () => {
    const { structured } = await import("@/server/ai/client");
    replies = [{ text: '{"score": 500}', stop: "end_turn" }, { text: '{"score": 70}', stop: "end_turn" }];
    await expect(structured(ctx, "sys", "contenu", schema)).resolves.toEqual({ score: 70 });
    expect(logs.map((l) => l.status)).toEqual(["INVALID_OUTPUT", "OK"]);
    expect(logs[1]!.costMicroUsd).toBe(1000 * 4 + 100 * 20);
    expect(requests[0]).toMatchObject({ model: "claude-opus-5-6", fallbacks: "default", stream: true });
  });

  it("renvoie une erreur claire après deux échecs", async () => {
    const { structured } = await import("@/server/ai/client");
    replies = [{ text: "pas du JSON", stop: "end_turn" }, { text: "{}", stop: "max_tokens" }];
    await expect(structured(ctx, "sys", "contenu", schema)).rejects.toMatchObject({ code: "ai" });
    expect(replies).toHaveLength(0);
  });

  it("transmet le texte du recruteur et signale un refus", async () => {
    const { streamText } = await import("@/server/ai/client");
    let text = "";
    replies = [{ text: "[QUESTION] Bonjour ?", stop: "end_turn" }];
    await streamText(ctx, "sys", [{ role: "user", content: "x" }], (d) => (text += d));
    expect(text).toBe("[QUESTION] Bonjour ?");
    replies = [{ text: "", stop: "refusal" }];
    await expect(streamText(ctx, "sys", [{ role: "user", content: "x" }], () => {})).rejects.toMatchObject({ code: "ai" });
  });
});
