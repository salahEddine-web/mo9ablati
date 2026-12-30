import { Flame } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ScoreTrend } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty, Hero, ScoreRing, Subtitle } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import { requireUser } from "@/server/guard";
import { listInterviews } from "@/server/services/interviews";
import { dashboard } from "@/server/services/stats";

export default async function Dashboard() {
  const user = await requireUser();
  const t = await getTranslations();
  const [stats, interviews] = await Promise.all([dashboard(user.id, user.timezone), listInterviews(user.id)]);
  const date = new Intl.DateTimeFormat(user.locale, { day: "2-digit", month: "2-digit", timeZone: user.timezone });
  const latest = stats.reports.at(-1)?.globalScore;
  return (
    <div className="space-y-4">
      <Hero title={t("dash.hero")} subtitle={t("home.lead")}>
        <Button asChild variant="accent"><Link href="/entretiens/nouveau">{t("home.start")}</Link></Button>
      </Hero>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <Subtitle>{t("dash.streak")}</Subtitle>
            <p className="text-5xl font-extrabold text-primary">{stats.streak}</p>
          </div>
          <Flame aria-hidden className="size-14 shrink-0 text-accent" />
        </Card>
        <Card className="flex flex-col items-center">
          <Subtitle>{t("dash.last")}</Subtitle>
          {latest != null ? <ScoreRing score={latest} label={t("dash.last")} /> : <Empty>{t("common.empty")}</Empty>}
        </Card>
        <Card className="flex flex-col items-start gap-3">
          <Subtitle className="mb-0">{t("dash.next")}</Subtitle>
          <p className="text-lg font-medium">{t(`opt.${stats.nextExercise}`)}</p>
          <Button asChild className="mt-auto"><Link href={`/entrainement?kind=${stats.nextExercise}`}>{t("dash.go")}</Link></Button>
        </Card>
        <Card className="min-w-0 md:col-span-2">
          <Subtitle>{t("dash.trend")}</Subtitle>
          {stats.reports.length ? (
            <ScoreTrend label={t("report.global")} data={stats.reports.map((r) => ({ date: date.format(r.interview.createdAt), score: r.globalScore ?? 0 }))} />
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </Card>
        <Card>
          <Subtitle>{t("dash.weak")}</Subtitle>
          {stats.weaknesses.length ? (
            <ul className="flex flex-wrap gap-2">{stats.weaknesses.map(([tag, n]) => <li key={tag}><Badge>{t(`opt.${tag}`)} × {n}</Badge></li>)}</ul>
          ) : (
            <Empty>{t("common.empty")}</Empty>
          )}
        </Card>
      </div>
      <Card>
        <Subtitle>{t("dash.history")}</Subtitle>
        {interviews.length ? (
          <ul className="divide-y divide-border">
            {interviews.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span dir="auto">{i.role} · {date.format(i.createdAt)} {i.report?.globalScore != null && <Badge className="ms-2">{i.report.globalScore}/100</Badge>}</span>
                <Button asChild variant="outline">
                  {i.status === "COMPLETED" ? <Link href={`/rapports/${i.id}`}>{t("dash.report")}</Link> : <Link href={`/entretiens/${i.id}`}>{t("dash.resume")}</Link>}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{t("common.empty")}</Empty>
        )}
      </Card>
    </div>
  );
}
