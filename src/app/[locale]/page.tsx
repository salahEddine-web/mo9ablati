import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { InterviewArt } from "@/components/app/illustration";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, ScoreRing, Subtitle, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";

export default async function Home() {
  const t = await getTranslations();
  return (
    <div className="mx-auto max-w-5xl space-y-14 pb-8 pt-6 sm:pt-12">
      <div className="grid items-center gap-10 md:grid-cols-[3fr_2fr]">
        <div className="space-y-5">
          <Badge className="rounded-full bg-card px-3 py-1">{t("app.tagline")}</Badge>
          <Title className="text-4xl leading-tight tracking-tighter sm:text-5xl sm:leading-[1.1]">{t("home.title")}</Title>
          <p className="max-w-lg text-base text-muted-foreground sm:text-lg">{t("home.lead")}</p>
          <Button asChild className="px-5 lg:min-h-11"><Link href="/entretiens/nouveau">{t("home.start")}<ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></Link></Button>
        </div>
        <InterviewArt className="mx-auto w-full max-w-sm" />
      </div>

      <div className="space-y-4">
        <Subtitle className="text-lg">{t("home.how")}</Subtitle>
        <ol className="grid gap-3.5 sm:grid-cols-3">
          {(["step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k}><Card className="h-full space-y-3"><span className="grid size-7 place-items-center rounded-full border border-border bg-muted text-xs font-semibold">{i + 1}</span><p className="font-medium">{t(`home.${k}`)}</p></Card></li>
          ))}
        </ol>
      </div>

      <div className="grid items-start gap-3.5 md:grid-cols-2">
        <Card>
          <CardHeader title={t("home.sample")}><Badge>{t("opt.A_REVOIR")}</Badge></CardHeader>
          <div className="flex flex-wrap items-center gap-5">
            <ScoreRing score={58} label={t("home.sample")} />
            <p className="min-w-48 flex-1">{t("home.sampleText")}</p>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{t("report.disclaimer")}</p>
        </Card>
        <Card>
          <CardHeader title={t("home.faq")} />
          <div className="divide-y divide-border">
            {([1, 2, 3] as const).map((n) => (
              <details key={n} className="py-3 first:pt-0">
                <summary className="cursor-pointer font-medium">{t(`home.q${n}`)}</summary>
                <p className="mt-2 text-muted-foreground">{t(`home.a${n}`)}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
