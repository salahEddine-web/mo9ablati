import { CalendarCheck, ChevronDown, Gauge, Target } from "lucide-react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { Feedback } from "@/components/app/feedback";
import { OnView } from "@/components/app/motion";
import { Presence } from "@/components/app/presence";
import { PrintButton } from "@/components/app/print-button";
import { ReportGenerator } from "@/components/app/report-generator";
import { Burst, Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, DECISION_TONE, Empty, Meter, MiniScore, order, PageHeader, Scene, ScoreRing, Subtitle } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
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
  const score = report.globalScore ?? 0;
  return (
    <div className="space-y-4">
      <PageHeader title={t("report.title")} subtitle={`${interview.role} · ${interview.createdAt.toLocaleDateString(locale === "ar" ? "fr" : locale)}`}>
        <PrintButton label={t("report.pdf")} />
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Scene className="flex flex-col gap-6 p-5 sm:p-7">
          <div className="flex flex-1 flex-col items-center gap-6 sm:flex-row sm:gap-8">
            <div className="relative">
              <ScoreRing score={score} label={t("report.global")} className="size-44" />
              {score >= 70 && <Burst />}
            </div>
            <div className="w-full min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 max-sm:justify-center">
                <h2 className="font-display text-xl font-semibold">{t("report.global")}</h2>
                <Badge tone={DECISION_TONE[report.decision!]} className="pop px-3 py-1 text-sm" style={order(12)}><span className="sr-only">{t("report.decision")} : </span>{t(`opt.${report.decision!}`)}</Badge>
              </div>
              <h3 className="text-sm text-ink-muted">{t("report.reasons")}</h3>
              <ul className="space-y-2.5" dir="auto">{report.decisionReasons.map((r, i) => <li key={i} className="rise flex gap-2.5" style={order(i * 2 + 4)}><Star state="still" className="mt-0.5 size-4 shrink-0" /><span>{r}</span></li>)}</ul>
            </div>
          </div>
          <p role="note" className="border-t border-white/10 pt-4 text-sm text-ink-muted">{t("report.disclaimer")}</p>
        </Scene>
        <Card>
          <CardHeader title={t("report.criteria")} icon={Gauge} />
          <div className="space-y-4">
            {CRITERIA.map((c, i) => <Meter key={c} label={t(`opt.${c}`)} value={report[c]} text={report[c] === null ? t("report.na") : `${report[c]}/100`} i={i * 2} />)}
          </div>
        </Card>
      </div>

      <OnView className="grid items-start gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title={t("report.priorities")} icon={Target} />
          <ol className="space-y-3" dir="auto">
            {priorities.parse(report.priorities).map((p, i) => (
              <li key={i} className="rise flex flex-wrap items-center gap-3 rounded-2xl bg-muted p-3.5" style={order(i)}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-display font-semibold text-primary-foreground">{i + 1}</span>
                <div className="min-w-44 flex-1"><p className="font-semibold">{p.title}</p><p className="text-muted-foreground">{p.why}</p></div>
                <Button asChild variant="outline" className="no-print max-sm:w-full"><Link href={`/entrainement?kind=${encodeURIComponent(p.exercise)}`}>{t("dash.go")}</Link></Button>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <CardHeader title={t("report.plan")} icon={CalendarCheck} />
          <ol dir="auto">
            {plan.parse(report.actionPlan).map((d, i) => (
              <li key={d.day} className="rise relative flex gap-3.5 pb-4 last:pb-0" style={order(i)}>
                <span className="absolute bottom-0 start-4 top-9 border-s-2 border-border [li:last-child>&]:hidden" aria-hidden />
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-soft font-display font-semibold text-primary" aria-hidden>{d.day}</span>
                <div className="min-w-0 pt-1"><p className="font-semibold"><span className="sr-only">{t("report.day", { day: d.day })} : </span>{d.title}</p><p className="text-muted-foreground">{d.task}</p></div>
              </li>
            ))}
          </ol>
        </Card>
      </OnView>

      {presence && <OnView><Presence value={presence} /></OnView>}

      <Subtitle className="pt-2 font-display text-lg">{t("report.byQuestion")}</Subtitle>
      <OnView className="space-y-3">
        {answered.map((q, i) => {
          const answer = q.answers[0]!;
          return (
            <section key={q.id} className="rise rounded-[20px] border border-border bg-card shadow-lift" style={order(i)}>
              <details open={i === 0}>
                <summary className="flex min-h-16 items-center gap-3.5 p-4 sm:px-5">
                  <MiniScore score={answer.score} />
                  <h3 className="min-w-0 flex-1 text-[0.9375rem] font-semibold" dir="auto">{q.text}</h3>
                  <ChevronDown className="turn size-5 shrink-0 text-muted-foreground" aria-hidden />
                </summary>
                <div className="space-y-4 px-4 pb-5 sm:px-5">
                  <div className="space-y-2 border-t border-border pt-4">
                    <h4 className="font-semibold">{t("report.yourAnswer")}</h4>
                    <p className="whitespace-pre-wrap text-muted-foreground" dir="auto">{answer.content}</p>
                  </div>
                  <Feedback value={answer.evaluation} />
                </div>
              </details>
            </section>
          );
        })}
      </OnView>
    </div>
  );
}
