import "server-only";
import { streak } from "@/lib/logic";
import { exerciseForTag } from "@/lib/options";
import { db } from "../db";

export async function dashboard(userId: string, timezone: string) {
  const [reports, answers] = await Promise.all([
    db.report.findMany({
      where: { status: "READY", interview: { userId } },
      orderBy: { createdAt: "asc" },
      include: { interview: { select: { id: true, role: true, createdAt: true } } },
      take: 100,
    }),
    db.answer.findMany({
      where: { question: { interview: { userId } } },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
  ]);
  const counts = new Map<string, number>();
  for (const report of reports.slice(-10)) for (const tag of report.weaknessTags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const weaknesses = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return {
    reports,
    weaknesses,
    nextExercise: exerciseForTag(weaknesses[0]?.[0]),
    streak: streak(answers.map((a) => a.createdAt), timezone),
  };
}
