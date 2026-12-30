import { apiUser } from "@/server/guard";
import { errorResponse, sameOrigin } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { generateReport } from "@/server/services/reports";

export const maxDuration = 300;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    sameOrigin(request);
    const user = await apiUser();
    await rateLimit(`report:${user.id}`, 20, 3600);
    await generateReport(user.id, (await params).id);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
