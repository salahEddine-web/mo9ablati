import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { Feedback } from "@/components/app/feedback";
import { Presence } from "@/components/app/presence";
import { PrintButton } from "@/components/app/print-button";
import { ReportGenerator } from "@/components/app/report-generator";
import { Badge, Card, CardHeader, Empty, Meter, PageHeader, ScoreRing, Subtitle } from "@/components/ui/card";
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
      <PageHeader title={t("report.title")} subtitle={`${interview.role} · ${interview.createdAt.toLocaleDateString(locale)}`}>
        <PrintButton label={t("report.pdf")} />
      </PageHeader>
      <p role="note" className="rounded-[10px] bg-warning px-3 py-2 text-sm text-warning-foreground">{t("report.disclaimer")}</p>
      <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        <Card className="flex flex-col">
          <CardHeader title={t("report.global")} />
          <div className="flex flex-1 flex-wrap items-center gap-6">
            <ScoreRing score={report.globalScore ?? 0} label={t("report.global")} />
            <div className="space-y-2">
              <h3 className="text-xs text-muted-foreground">{t("report.decision")}</h3>
              <Badge className="px-3 py-1 text-sm">{t(`opt.${report.decision!}`)}</Badge>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title={t("report.criteria")} />
          <div className="space-y-3.5">
            {CRITERIA.map((c) => <Meter key={c} label={t(`opt.${c}`)} value={report[c]} text={report[c] === null ? t("report.na") : `${report[c]}/100`} />)}
          </div>
        </Card>
        <Card className="md:col-span-2 xl:col-span-1">
          <CardHeader title={t("report.reasons")} />
          <ul className="list-disc space-y-2 ps-5" dir="auto">{report.decisionReasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </Card>
      </div>
      {presence && <Presence value={presence} />}
      <Subtitle className="pt-2 text-base">{t("report.byQuestion")}</Subtitle>
      <div className="grid items-start gap-3.5 xl:grid-cols-2">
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
      </div>
      <div className="grid items-start gap-3.5 xl:grid-cols-2">
      <Card>
        <CardHeader title={t("report.priorities")} />
        <ol className="list-decimal space-y-2 ps-5" dir="auto">
          {priorities.parse(report.priorities).map((p, i) => <li key={i}><strong>{p.title}</strong> — {p.why}</li>)}
        </ol>
      </Card>
      <Card>
        <CardHeader title={t("report.plan")} />
        <ol className="space-y-2" dir="auto">
          {plan.parse(report.actionPlan).map((d) => (
            <li key={d.day}><Badge className="me-2">{t("report.day", { day: d.day })}</Badge><strong>{d.title}</strong> : {d.task}</li>
          ))}
        </ol>
      </Card>
      </div>
    </div>
  );
}
