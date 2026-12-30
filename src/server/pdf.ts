import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { AppError } from "./errors";

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

export async function pdfToText(data: Buffer): Promise<string> {
  if (data.length > MAX_PDF_BYTES) throw new AppError("tooLarge", 413);
  if (data.subarray(0, 5).toString("latin1") !== "%PDF-") throw new AppError("pdf");
  try {
    const document = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(document, { mergePages: true });
    return text.replace(/\u0000/g, "").trim().slice(0, 20000);
  } catch {
    throw new AppError("pdf");
  }
}
