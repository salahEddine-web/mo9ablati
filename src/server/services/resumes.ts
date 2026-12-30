import "server-only";
import { db } from "../db";
import { pdfToText } from "../pdf";
import { deleteFiles } from "../storage";

/** Un seul CV conservé par utilisateur : l'ancien fichier est effacé. */
export async function storeResume(userId: string, storageKey: string, fileName: string, data: Buffer) {
  const extractedText = await pdfToText(data);
  const old = await db.resume.findMany({ where: { userId }, select: { id: true, storageKey: true } });
  await db.resume.create({ data: { userId, storageKey, fileName: fileName.slice(0, 200), sizeBytes: data.length, extractedText } });
  await db.resume.deleteMany({ where: { id: { in: old.map((r) => r.id) } } });
  await deleteFiles(old.map((r) => r.storageKey));
}
