import { randomUUID } from "node:crypto";
import { AppError } from "@/server/errors";
import { apiUser } from "@/server/guard";
import { errorResponse, sameOrigin } from "@/server/http";
import { MAX_PDF_BYTES, pdfToText } from "@/server/pdf";
import { rateLimit } from "@/server/rate-limit";
import { storeResume } from "@/server/services/resumes";
import { deleteFiles, readBlob, saveFile } from "@/server/storage";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await apiUser();
    await rateLimit(`resume:${user.id}`, 10, 3600);
    const prefix = `resumes/${user.id}/`;

    // Production : le navigateur a envoyé le fichier directement au stockage privé.
    if (request.headers.get("content-type")?.includes("application/json")) {
      const { pathname, fileName } = (await request.json()) as { pathname?: unknown; fileName?: unknown };
      if (typeof pathname !== "string" || !pathname.startsWith(prefix) || pathname.includes("..")) throw new AppError("invalid");
      const data = await readBlob(pathname);
      if (!data) throw new AppError("notFound", 404);
      try {
        await storeResume(user.id, pathname, String(fileName ?? "cv.pdf"), data);
      } catch (error) {
        await deleteFiles([pathname]);
        throw error;
      }
      return Response.json({ ok: true });
    }

    if (Number(request.headers.get("content-length")) > MAX_PDF_BYTES + 100_000) throw new AppError("tooLarge", 413);
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) throw new AppError("invalid");
    if (file.size > MAX_PDF_BYTES) throw new AppError("tooLarge", 413);
    const data = Buffer.from(await file.arrayBuffer());
    await pdfToText(data); // validation avant d'écrire quoi que ce soit
    const key = `${prefix}${randomUUID()}.pdf`;
    await saveFile(key, data);
    await storeResume(user.id, key, file.name, data);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
