import { afterEach, describe, expect, it, vi } from "vitest";
import { synthesize } from "@/server/speech";

vi.mock("server-only", () => ({}));

describe("synthèse vocale Azure", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("ne fait aucun appel sans clé", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await synthesize("Bonjour", "FR")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("utilise la voix marocaine pour la darija et échappe le texte", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "clé-de-test");
    vi.stubEnv("AZURE_SPEECH_REGION", "westeurope");
    const fetch = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetch);
    expect((await synthesize("a < b </voice>", "DARIJA"))?.byteLength).toBe(3);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("https://westeurope.tts.speech.microsoft.com/cognitiveservices/v1");
    expect(init.body).toContain('name="ar-MA-MounaNeural"');
    expect(init.body).toContain("a &#60; b &#60;/voice&#62;");
  });

  it("se replie en cas d'erreur", async () => {
    vi.stubEnv("AZURE_SPEECH_KEY", "clé-de-test");
    vi.stubEnv("AZURE_SPEECH_REGION", "westeurope");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await synthesize("Bonjour", "FR")).toBeNull();
  });
});
