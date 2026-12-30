import { getTranslations } from "next-intl/server";
import { ScoreTrend } from "@/components/app/charts";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty, Subtitle, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import { requireUser } from "@/server/guard";
import { listInterviews } from "@/server/services/interviews";
import { dashboard } from "@/server/services/stats";

export default async function Dashboard() {
  const user = await requireUser();
  const t = await getTranslations();
  const [stats, interviews] = await Promise.all([dashboard(user.id, user.timezone), listInterviews(user.id)]);
  const date = new Intl.DateTimeFormat(user.locale, { day: "2-digit", month: "2-digit", timeZone: user.timezone });
  return (
    <div className="space-y-4">
      <Title>{t("nav.dashboard")}</Title>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <Subtitle>{t("dash.streak")}</Subtitle>
          <p className="text-4xl font-bold text-primary">{stats.streak}</p>
        </Card>
        <Card className="space-y-3">
          <Subtitle>{t("dash.next")}</Subtitle>
          <p>{t(`opt.${stats.nextExercise}`)}</p>
          <Button asChild><Link href={`/entrainement?kind=${stats.nextExercise}`}>{t("dash.go")}</Link></Button>
        </Card>
      </div>
      <Card>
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
