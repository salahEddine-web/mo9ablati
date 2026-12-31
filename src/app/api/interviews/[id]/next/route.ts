import { after } from "next/server";
import { nextSchema } from "@/lib/validation";
import { AppError } from "@/server/errors";
import { apiUser } from "@/server/guard";
import { errorResponse, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { nextQuestion, saveAnswer } from "@/server/services/interviews";

export const maxDuration = 120;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(request);
    const user = await apiUser();
    const { id } = await params;
    const body = nextSchema.safeParse(await request.json());
    if (!body.success) throw new AppError("invalid");
    const { answer, questionId, viaVoice, metrics } = body.data;

    // La réponse est enregistrée AVANT tout appel à l'IA.
    if (answer && questionId) await saveAnswer(user.id, id, questionId, answer, viaVoice, metrics);
    await rateLimit(`recruiter:${user.id}`, 60, 600);

    const encoder = new TextEncoder();
    let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
    const send = (event: object) => {
      try {
        controller?.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      } catch {
        controller = null; // le navigateur est parti : la génération continue
      }
    };
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
      cancel() {
        controller = null;
      },
    });
    const work = nextQuestion(user.id, id, (text) => send({ type: "delta", text }))
      .then(({ finished }) => send({ type: "done", finished }))
      .catch((error) => {
        if (!(error instanceof AppError)) console.error(error);
        send({ type: "error", code: error instanceof AppError ? error.code : "generic" });
      })
      .finally(() => {
        try {
          controller?.close();
        } catch {}
      });
    after(() => work);

    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
