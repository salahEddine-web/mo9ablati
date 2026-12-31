import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { Feedback } from "@/components/app/feedback";
import { Presence } from "@/components/app/presence";
import { PrintButton } from "@/components/app/print-button";
import { ReportGenerator } from "@/components/app/report-generator";
import { Badge, Card, Empty, Hero, ScoreRing, Subtitle } from "@/components/ui/card";
import { CRITERIA } from "@/lib/options";
import { summarize } from "@/lib/presence";
import { requireUser } from "@/server/guard";
import { orNotFound } from "@/server/page";
import { getInterview } from "@/server/services/interviews";
import { STALE_MS } from "@/server/services/reports";

const priorities = z.array(z.object({ title: z.string(), why: z.string(), exercise: z.string() })).catch([]);
const plan = z.array(z.object({ day: z.number(), title: z.string(), task: z.string() })).catch([]);

export default async function ReportPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id, locale } = await params;
  const user = await requireUser(locale);
  const interview = await orNotFound(getInterview(user.id, id));
  const t = await getTranslations();
  const report = interview.report;
  const answered = interview.questions.filter((q) => q.answers.length);

  if (interview.kind === "PRACTICE") redirect(`/${locale}/entrainement/${id}`);
  if (interview.status !== "COMPLETED") redirect(`/${locale}/entretiens/${id}`);
  if (!answered.length) return <Empty>{t("common.empty")}</Empty>;
  if (!report || report.status !== "READY") {
    // Une génération interrompue (serveur arrêté) redevient relançable.
    const stale = report?.status === "PENDING" && new Date().getTime() - report.updatedAt.getTime() > STALE_MS;
    const status = stale || report?.status === "FAILED" ? "FAILED" : report ? "PENDING" : null;
    return <ReportGenerator key={status} id={id} status={status} />;
  }
  const presence = summarize(answered.map((q) => q.answers[0]!), interview.language);
  return (
    <div className="space-y-4">
      <Hero title={t("report.title")} subtitle={`${interview.role} · ${interview.createdAt.toLocaleDateString(locale)}`}>
        <PrintButton label={t("report.pdf")} />
      </Hero>
      <p role="note" className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">{t("report.disclaimer")}</p>
      <Card className="flex flex-wrap items-center gap-6">
        <div>
          <Subtitle>{t("report.global")}</Subtitle>
          <ScoreRing score={report.globalScore ?? 0} label={t("report.global")} />
        </div>
        <div>
          <Subtitle>{t("report.decision")}</Subtitle>
          <Badge className="text-base">{t(`opt.${report.decision!}`)}</Badge>
        </div>
      </Card>
      <Card>
        <Subtitle>{t("report.reasons")}</Subtitle>
        <ul className="list-disc ps-5" dir="auto">{report.decisionReasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
      </Card>
      <Card className="space-y-3">
        <Subtitle>{t("report.criteria")}</Subtitle>
        {CRITERIA.map((c) => (
          <div key={c}>
            <div className="flex justify-between text-sm">
              <span>{t(`opt.${c}`)}</span>
              <span>{report[c] ?? t("report.na")}</span>
            </div>
            <progress className="w-full" max={100} value={report[c] ?? 0} aria-label={t(`opt.${c}`)} />
          </div>
        ))}
      </Card>
      {presence && <Presence value={presence} />}
      <Subtitle>{t("report.byQuestion")}</Subtitle>
      {answered.map((q) => (
        <Card key={q.id} className="space-y-3">
          <h3 className="font-semibold" dir="auto">{q.text}</h3>
          <details>
            <summary className="cursor-pointer text-sm">{t("report.yourAnswer")}</summary>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground" dir="auto">{q.answers[0]!.content}</p>
          </details>
          <Feedback value={q.answers[0]!.evaluation} score={q.answers[0]!.score} />
        </Card>
      ))}
      <Card>
        <Subtitle>{t("report.priorities")}</Subtitle>
        <ol className="list-decimal space-y-2 ps-5" dir="auto">
          {priorities.parse(report.priorities).map((p, i) => <li key={i}><strong>{p.title}</strong> — {p.why}</li>)}
        </ol>
      </Card>
      <Card>
        <Subtitle>{t("report.plan")}</Subtitle>
        <ol className="space-y-2" dir="auto">
          {plan.parse(report.actionPlan).map((d) => (
            <li key={d.day}><Badge className="me-2">{t("report.day", { day: d.day })}</Badge><strong>{d.title}</strong> : {d.task}</li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
