import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Badge, Card, Subtitle, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";

export default async function Home() {
  const t = await getTranslations();
  return (
    <div className="space-y-8">
      <div className="space-y-4 py-6 text-center">
        <Badge>{t("app.tagline")}</Badge>
        <Title className="sm:text-4xl">{t("home.title")}</Title>
        <p className="mx-auto max-w-xl text-muted-foreground">{t("home.lead")}</p>
        <Button asChild><Link href="/entretiens/nouveau">{t("home.start")}</Link></Button>
      </div>
      <div>
        <Subtitle>{t("home.how")}</Subtitle>
        <ol className="grid gap-3 sm:grid-cols-3">
          {(["step1", "step2", "step3"] as const).map((k, i) => (
            <li key={k}><Card className="h-full"><Badge className="mb-2">{i + 1}</Badge><p>{t(`home.${k}`)}</p></Card></li>
          ))}
        </ol>
      </div>
      <Card>
        <Subtitle>{t("home.sample")}</Subtitle>
        <p className="mb-2 text-3xl font-bold text-primary" dir="ltr">58/100</p>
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
