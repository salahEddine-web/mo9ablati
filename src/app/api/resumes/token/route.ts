import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { AppError } from "@/server/errors";
import { apiUser } from "@/server/guard";
import { errorResponse, sameOrigin } from "@/server/http";
import { MAX_PDF_BYTES } from "@/server/pdf";
import { rateLimit } from "@/server/rate-limit";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await apiUser();
    await rateLimit(`resume-token:${user.id}`, 10, 3600);
    const result = await handleUpload({
      request,
      body: (await request.json()) as HandleUploadBody,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(`resumes/${user.id}/`) || pathname.includes("..")) throw new AppError("invalid", 403);
        return { allowedContentTypes: ["application/pdf"], maximumSizeInBytes: MAX_PDF_BYTES, addRandomSuffix: false };
      },
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
