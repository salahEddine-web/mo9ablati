import { ArrowDown, ArrowUp, ChartPie, ChevronRight, CircleCheckBig, CircleDashed, FileText, Flame, ListChecks, MessageSquareText, Sparkles, TrendingUp, Trophy } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Donut, ScoreTrend } from "@/components/app/charts";
import { InterviewList } from "@/components/app/interview-list";
import { OnView } from "@/components/app/motion";
import { Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { Badge, Bar, Card, CardHeader, Count, Empty, Meter, Scene, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/guard";
import { listInterviews } from "@/server/services/interviews";
import { dashboard } from "@/server/services/stats";

const DOTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3"];
const MEDALS = ["bg-star text-[#2b1d00]", "bg-slate-300 text-slate-900", "bg-orange-300 text-orange-950"];
const share = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

export default async function Dashboard() {
  const user = await requireUser();
  const [t, locale] = [await getTranslations(), await getLocale()];
  const [stats, interviews] = await Promise.all([dashboard(user.id, user.timezone), listInterviews(user.id)]);
  // En arabe, le format local ajoute des marques de direction illisibles dans le graphique.
  const date = new Intl.DateTimeFormat(locale === "ar" ? "fr" : locale, { day: "2-digit", month: "2-digit", timeZone: user.timezone });

  const scores = stats.reports.map((r) => r.globalScore ?? 0);
  const latest = scores.at(-1);
  const delta = scores.length > 1 ? latest! - scores.at(-2)! : null;
  const best = [...stats.reports].sort((a, b) => (b.globalScore ?? 0) - (a.globalScore ?? 0)).slice(0, 5);
  const open = interviews.filter((i) => i.status === "IN_PROGRESS" || i.status === "PAUSED");
  const total = stats.statuses.reduce((n, s) => n + s.count, 0);
  const finished = stats.statuses[0]!.count;
  const hired = stats.decisions[0]!.count;
  const answers = stats.activity.reduce((n, a) => n + a.count, 0);
  const facts = [
    { key: "open", icon: CircleDashed, value: total - finished },
    { key: "month", icon: MessageSquareText, value: stats.answersThisMonth },
    { key: "reports", icon: FileText, value: stats.reports.length },
    { key: "days", icon: Flame, value: stats.streak },
  ] as const;
  const row = "flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0";

  return (
    <div className="space-y-4">
      <Title className="sr-only">{t("nav.dashboard")}</Title>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Scene className="flex flex-col gap-6 p-5 sm:p-7 md:col-span-2 xl:col-span-1">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{t("dash.welcome", { name: user.name?.split(" ")[0] || user.email.split("@")[0]! })}</h2>
              <p className="max-w-md text-ink-muted">{t("dash.lead")}</p>
            </div>
            <Star className="size-16 shrink-0 sm:size-28" />
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {facts.map(({ key, icon: Icon, value }) => (
              <div key={key} className="flex flex-col-reverse justify-end rounded-2xl bg-white/7 p-3">
                <dt className="flex items-start gap-1.5 text-xs text-ink-muted"><Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />{t(`dash.${key}`)}</dt>
                <dd className="font-display text-2xl font-semibold"><Count value={value} /></dd>
              </div>
            ))}
          </dl>
          <ul className="mt-auto space-y-2">
            {open.slice(0, 2).map((i) => {
              const done = share(i.questions.length, i.plannedQuestions);
              return (
                <li key={i.id} className="flex items-center gap-3 rounded-2xl bg-white/7 p-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="truncate font-medium" dir="auto">{i.role}</p>
                      <p className="text-xs text-ink-muted">{t("dash.step", { current: Math.min(i.questions.length + 1, i.plannedQuestions), total: i.plannedQuestions })} · {done}%</p>
                    </div>
                    <Bar value={done} label={i.role} className="h-1.5 bg-white/12" />
                  </div>
                  <Button asChild variant="outline"><Link href={`/entretiens/${i.id}`}>{t("dash.resume")}<ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></Link></Button>
                </li>
              );
            })}
            <li className="flex items-center gap-3 rounded-2xl bg-white/7 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink-muted">{t("dash.next")}</p>
                <p className="font-medium">{t(`opt.${stats.nextExercise}`)}</p>
              </div>
              <Button asChild><Link href={`/entrainement?kind=${stats.nextExercise}`}>{t("dash.go")}</Link></Button>
            </li>
          </ul>
        </Scene>

        <Card>
          <CardHeader title={t("dash.skills")} hint={t("dash.skillsHint")} icon={Sparkles} />
          {stats.reports.length ? (
            <>
              <div className="space-y-3.5">
                {stats.skills.map((s, i) => <Meter key={s.criterion} i={i * 2} label={t(`opt.${s.criterion}`)} value={s.score} text={s.score === null ? t("report.na") : `${s.score}/100`} />)}
              </div>
              {stats.weaknesses.length > 0 && (
                <div className="mt-4 border-t border-border pt-3">
                  <h3 className="mb-2 text-xs text-muted-foreground">{t("dash.weak")}</h3>
                  <ul className="flex flex-wrap gap-1.5">{stats.weaknesses.map(([tag, n]) => <li key={tag}><Badge>{t(`opt.${tag}`)} × {n}</Badge></li>)}</ul>
                </div>
              )}
            </>
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </Card>

        <Card>
          <CardHeader title={t("dash.best")} hint={t("dash.bestHint")} icon={Trophy} />
          {best.length ? (
            <ol>
              {best.map((r, i) => (
                <li key={r.id} className={row}>
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold", MEDALS[i])}>{i + 1}</span>
                  <Link href={`/rapports/${r.interview.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline" dir="auto">{r.interview.role}</Link>
                  <span className="shrink-0 font-medium">{r.globalScore}<span className="text-xs font-normal text-muted-foreground">/100</span></span>
                </li>
              ))}
              <li className="border-t border-border pt-2"><Button asChild variant="ghost" className="w-full text-primary"><a href="#entretiens">{t("dash.all")}</a></Button></li>
            </ol>
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </Card>
      </div>

      <OnView className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title={t("dash.success")} hint={t("dash.successHint")} icon={CircleCheckBig} />
          <p className="font-display text-4xl font-semibold tracking-tight"><Count value={share(hired, stats.reports.length)} />%</p>
          <Bar className="mb-2 mt-4" value={share(hired, stats.reports.length)} label={t("dash.success")} />
          <dl>
            <div className={row}><dt className="text-muted-foreground">{t("dash.evaluated")}</dt><dd className="font-medium">{stats.reports.length}</dd></div>
            {stats.decisions.map((d) => (
              <div key={d.decision} className={row}>
                <dt className="flex-1 text-muted-foreground">{t(`opt.${d.decision}`)}</dt>
                <dd className="flex items-baseline gap-6"><span className="text-xs text-muted-foreground">{share(d.count, stats.reports.length)}%</span><span className="min-w-5 text-end font-medium">{d.count}</span></dd>
              </div>
            ))}
            <div className={row}><dt className="text-muted-foreground">{t("dash.average")}</dt><dd className="font-medium">{stats.average === null ? "—" : `${stats.average}/100`}</dd></div>
          </dl>
        </Card>

        <Card>
          <CardHeader title={t("dash.status")} hint={t("dash.statusHint")} icon={ListChecks} />
          <p className="font-display text-4xl font-semibold tracking-tight"><Count value={share(finished, total)} />%</p>
          <p className="text-xs text-muted-foreground">{t("dash.finished")}</p>
          <div className="my-4 flex h-2 gap-1" aria-hidden>
            {total ? stats.statuses.map((s, i) => s.count > 0 && <span key={s.status} className={cn("rounded-sm", DOTS[i])} style={{ flexGrow: s.count }} />) : <span className="flex-1 rounded-sm bg-muted" />}
          </div>
          <ul>
            {stats.statuses.map((s, i) => (
              <li key={s.status} className="space-y-2 border-t border-border py-3 first:border-t-0">
                <div className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", DOTS[i])} aria-hidden />
                  <span className="flex-1 font-medium">{t(`dash.${s.status}`)}</span>
                  <span className="text-xs text-muted-foreground">{s.count}</span>
                  <span className="w-12 text-end font-medium">{share(s.count, total)}%</span>
                </div>
                <Bar className="h-1.5" value={share(s.count, total)} fill={DOTS[i]} i={i * 2} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t("dash.total", { n: total })}</p>
        </Card>

        <Card className="md:col-span-2 xl:col-span-1">
          <CardHeader title={t("dash.activity")} hint={t("dash.activityHint")} icon={ChartPie} />
          {answers ? (
            <>
              <Donut data={stats.activity.map((a) => ({ label: t(`dash.${a.kind}`), count: a.count }))} total={answers} caption={t("dash.answers")} />
              <ul className="mt-4">
                {stats.activity.map((a, i) => (
                  <li key={a.kind} className={row}>
                    <span className={cn("size-2 rounded-full", DOTS[i])} aria-hidden />
                    <span className="flex-1">{t(`dash.${a.kind}`)}</span>
                    <span className="text-xs text-muted-foreground">{a.count}</span>
                    <span className="w-12 text-end font-medium">{share(a.count, answers)}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </Card>
      </OnView>

      <OnView className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title={t("dash.trend")} hint={t("dash.trendHint")} icon={TrendingUp} />
          {latest === undefined ? (
            <Empty>{t("common.empty")}</Empty>
          ) : (
            <>
              <p className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-semibold tracking-tight"><Count value={latest} /><span className="text-base font-normal text-muted-foreground">/100</span></span>
                {delta !== null && (
                  <span className={cn("inline-flex items-center gap-1 text-xs font-medium", delta > 0 ? "text-success" : delta < 0 ? "text-danger" : "text-muted-foreground")}>
                    {delta > 0 ? <ArrowUp className="size-3" aria-hidden /> : delta < 0 && <ArrowDown className="size-3" aria-hidden />}
                    {t("dash.delta", { n: `\u200e${delta > 0 ? "+" : ""}${delta}` })}
                  </span>
                )}
              </p>
              <p className="mb-4 text-xs text-muted-foreground">{t("dash.last")}</p>
              <ScoreTrend label={t("report.global")} data={stats.reports.slice(-12).map((r) => ({ date: date.format(r.interview.createdAt), score: r.globalScore ?? 0 }))} />
            </>
          )}
        </Card>
        <InterviewList
          rows={interviews.map((i) => ({
            id: i.id,
            role: i.role,
            type: t(`opt.${i.type}`),
            date: date.format(i.createdAt),
            score: i.report?.globalScore ?? null,
            answered: i.questions.length,
            planned: i.plannedQuestions,
            completed: i.status === "COMPLETED",
          }))}
        />
      </OnView>
    </div>
  );
}
