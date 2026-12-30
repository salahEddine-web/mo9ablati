import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Badge, Card, ScoreRing, Subtitle, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";

export default async function Home() {
  const t = await getTranslations();
  return (
    <div className="space-y-8">
      <div className="zellige space-y-5 rounded-[2rem] px-5 py-12 text-center sm:py-20">
        <Badge>{t("app.tagline")}</Badge>
        <Title className="mx-auto max-w-2xl sm:text-5xl">{t("home.title")}</Title>
        <p className="mx-auto max-w-xl text-lg text-white/85">{t("home.lead")}</p>
        <Button asChild variant="accent"><Link href="/entretiens/nouveau">{t("home.start")}</Link></Button>
      </div>
      <div>
        <Subtitle>{t("home.how")}</Subtitle>
        <ol className="grid gap-3 sm:grid-cols-3">
          {(["step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k}><Card className="h-full"><span className="zellige mb-3 grid size-12 place-items-center rounded-2xl text-xl font-bold">{i + 1}</span><p>{t(`home.${k}`)}</p></Card></li>
          ))}
        </ol>
      </div>
      <Card>
        <Subtitle>{t("home.sample")}</Subtitle>
        <div className="mb-3"><ScoreRing score={58} label={t("home.sample")} /></div>
        <Badge>{t("opt.A_REVOIR")}</Badge>
        <p className="mt-3">{t("home.sampleText")}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t("report.disclaimer")}</p>
      </Card>
      <div>
        <Subtitle>{t("home.faq")}</Subtitle>
        {([1, 2, 3] as const).map((n) => (
          <details key={n} className="border-b border-border py-3">
            <summary className="cursor-pointer font-medium">{t(`home.q${n}`)}</summary>
            <p className="mt-2 text-muted-foreground">{t(`home.a${n}`)}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
