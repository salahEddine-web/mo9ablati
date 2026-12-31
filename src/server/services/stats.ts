import "server-only";
import { dayKey, streak } from "@/lib/logic";
import { CRITERIA, exerciseForTag } from "@/lib/options";
import { db } from "../db";

const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null);

export async function dashboard(userId: string, timezone: string) {
  const [reports, answers, statuses] = await Promise.all([
    db.report.findMany({
      where: { status: "READY", interview: { userId } },
      orderBy: { createdAt: "desc" },
      include: { interview: { select: { id: true, role: true, createdAt: true } } },
      take: 100,
    }),
    db.answer.findMany({
      where: { question: { interview: { userId } } },
      select: { createdAt: true, question: { select: { interview: { select: { kind: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
    db.interview.groupBy({ by: ["status"], where: { userId, kind: { not: "PRACTICE" } }, _count: true }),
  ]);
  reports.reverse();
  const recent = reports.slice(-10);

  const counts = new Map<string, number>();
  for (const report of recent) for (const tag of report.weaknessTags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const weaknesses = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  const month = dayKey(new Date(), timezone).slice(0, 7);
  const count = (status: string) => statuses.find((s) => s.status === status)?._count ?? 0;
  const activity = (["SIMULATION", "TARGETED", "PRACTICE"] as const).map((kind) => ({ kind, count: answers.filter((a) => a.question.interview.kind === kind).length }));
  return {
    reports,
    weaknesses,
    nextExercise: exerciseForTag(weaknesses[0]?.[0]),
    streak: streak(answers.map((a) => a.createdAt), timezone),
    answersThisMonth: answers.filter((a) => dayKey(a.createdAt, timezone).startsWith(month)).length,
    skills: CRITERIA.map((criterion) => ({ criterion, score: average(recent.flatMap((r) => r[criterion] ?? [])) })),
    average: average(reports.map((r) => r.globalScore ?? 0)),
    decisions: (["RETENU", "A_REVOIR", "REFUSE"] as const).map((decision) => ({ decision, count: reports.filter((r) => r.decision === decision).length })),
    statuses: (["COMPLETED", "IN_PROGRESS", "PAUSED"] as const).map((status) => ({ status, count: count(status) })),
    activity,
  };
}
