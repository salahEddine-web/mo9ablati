import { z } from "zod";
import { AppError } from "@/server/errors";
import { apiUser } from "@/server/guard";
import { errorResponse, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getInterview } from "@/server/services/interviews";
import { synthesize } from "@/server/speech";

const schema = z.object({ questionId: z.string().min(1).max(64) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(request);
    const user = await apiUser();
    const body = schema.safeParse(await request.json());
    if (!body.success) throw new AppError("invalid");
    // Seules les questions enregistrées de l'utilisateur sont lues : jamais un texte libre.
    const interview = await getInterview(user.id, (await params).id);
    const question = interview.questions.find((q) => q.id === body.data.questionId);
    if (!question) throw new AppError("notFound", 404);
    await rateLimit(`speech:${user.id}`, 60, 600);

    const audio = await synthesize(question.text, interview.language);
    if (!audio) return new Response(null, { status: 204 });
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600" } });
  } catch (error) {
    return errorResponse(error);
  }
}
