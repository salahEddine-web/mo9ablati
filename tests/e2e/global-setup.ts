import "dotenv/config";
import { Client } from "pg";

/** Remet à zéro les limites par adresse IP, sinon des exécutions répétées sont bloquées. */
export default async function setup() {
  const url = new URL(process.env.DATABASE_URL!);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Les tests e2e exigent une base locale.");
  const client = new Client({ connectionString: url.href });
  await client.connect();
  await client.query(`DELETE FROM "RateLimit" WHERE key LIKE 'register:%' OR key LIKE 'login%'`);
  await client.end();
}
