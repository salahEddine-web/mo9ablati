import "server-only";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const localPath = (key: string) => path.join(process.cwd(), "storage", ...key.split("/"));

export async function saveFile(key: string, data: Buffer) {
  if (hasBlob()) {
    await put(key, data, { access: "private", contentType: "application/pdf", addRandomSuffix: false });
    return;
  }
  if (process.env.VERCEL) throw new Error("BLOB_READ_WRITE_TOKEN manquant");
  await mkdir(path.dirname(localPath(key)), { recursive: true });
  await writeFile(localPath(key), data);
}

/** Lecture d'un fichier envoyé directement par le navigateur (Vercel Blob). */
export async function readBlob(key: string): Promise<Buffer | null> {
  const result = await get(key, { access: "private", useCache: false });
  if (!result?.stream) return null;
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

export async function deleteFiles(keys: string[]) {
  if (!keys.length) return;
  if (hasBlob()) await del(keys);
  else await Promise.all(keys.map((k) => rm(localPath(k), { force: true })));
}
