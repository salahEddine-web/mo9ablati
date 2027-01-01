import { ChevronDown, ChevronRight, Languages, MailX, Mic, MonitorSmartphone, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Demo } from "@/components/app/demo";
import { OnView } from "@/components/app/motion";
import { Logo, Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { Badge, Card, Meter, order, Scene, ScoreRing, Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import { LANGUAGES } from "@/lib/options";
import { cn } from "@/lib/utils";

const FACTS = [Languages, Mic, MonitorSmartphone, ShieldCheck];
const WAVE = [34, 58, 82, 46, 70, 96, 62, 40, 76, 100, 54, 88, 44, 66, 92, 50, 72, 38, 84, 60, 30, 74, 48, 64];
const heading = "font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl";

export default async function Home() {
  const t = await getTranslations();
  const feature = (key: string, Icon: typeof Mic, muted = "text-muted-foreground") => (
    <div className="space-y-2">
      <Icon className="size-6 text-primary" aria-hidden />
      <h3 className="font-display text-xl font-semibold tracking-tight">{t(`home.${key}Title`)}</h3>
      <p className={cn("max-w-md text-[0.9375rem]", muted)}>{t(`home.${key}Text`)}</p>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-6xl space-y-20 pb-10 pt-2 sm:space-y-28 sm:pt-8">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div className="space-y-6 max-lg:pt-4">
          <p className="rise flex items-center gap-2 font-medium text-primary"><Sparkles className="size-4" aria-hidden />{t("app.tagline")}</p>
          <div className="rise" style={order(1)}>
            <Title className="text-[2.6rem] leading-[1.06] sm:text-6xl">{t("home.title")}</Title>
          </div>
          <p className="rise max-w-xl text-lg leading-relaxed text-muted-foreground" style={order(2)}>{t("home.lead")}</p>
          <div className="rise flex flex-wrap gap-3" style={order(3)}>
            <Button asChild size="lg" className="max-sm:w-full"><Link href="/entretiens/nouveau">{t("home.start")}<ChevronRight className="size-5 rtl:rotate-180" aria-hidden /></Link></Button>
            <Button asChild size="lg" variant="outline" className="max-sm:w-full"><a href="#etapes">{t("home.seeHow")}</a></Button>
          </div>
          <ul className="rise grid gap-x-6 gap-y-3 pt-2 sm:grid-cols-2" style={order(4)}>
            {FACTS.map((Icon, i) => <li key={i} className="flex items-center gap-2.5 text-[0.9375rem]"><Icon className="size-4.5 shrink-0 text-primary" aria-hidden />{t(`home.fact${i + 1}`)}</li>)}
          </ul>
        </div>
        <div className="rise min-w-0" style={order(3)}><Demo /></div>
      </div>

      <OnView id="etapes" className="scroll-mt-24 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className={heading}>{t("home.how")}</h2>
          <p className="text-lg text-muted-foreground">{t("home.howLead")}</p>
        </div>
        <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
          {([1, 2, 3] as const).map((n, i) => (
            <li key={n} className="rise relative flex gap-4 md:flex-col" style={order(i * 2)}>
              {n < 3 && <span className="absolute border-border max-md:bottom-[-2rem] max-md:start-7 max-md:top-16 max-md:border-s-2 md:start-18 md:end-0 md:top-7 md:border-t-2" aria-hidden />}
              <span className="relative grid size-14 shrink-0 place-items-center font-display text-lg font-semibold text-primary-foreground"><Logo plain className="absolute inset-0 size-14" /><span className="relative">{n}</span></span>
              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-semibold">{t(`home.s${n}`)}</h3>
                <p className="max-w-xs text-[0.9375rem] text-muted-foreground">{t(`home.step${n}`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </OnView>

      <div id="fonctions" className="scroll-mt-24 space-y-10">
        <h2 className={cn(heading, "max-w-2xl")}>{t("home.featuresTitle")}</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <OnView className="lg:col-span-12">
            <Card className="grid items-center gap-8 rounded-[28px] sm:p-8 lg:grid-cols-[2fr_3fr]">
              <div className="space-y-3">
                <h3 className="font-display text-2xl font-semibold tracking-tight">{t("home.reportTitle")}</h3>
                <p className="text-base text-muted-foreground">{t("home.reportText")}</p>
                <p className="text-xs text-muted-foreground">{t("report.disclaimer")}</p>
              </div>
              <div className="rise space-y-5 rounded-3xl bg-background p-4 ring-1 ring-border sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{t("home.sample")}</p><Badge tone="warning">{t("opt.A_REVOIR")}</Badge></div>
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <ScoreRing score={58} label={t("home.sample")} />
                  <div className="w-full flex-1 space-y-3">
                    {([["relevance", 71], ["clarity", 64], ["examples", 32]] as const).map(([k, v], i) => <Meter key={k} label={t(`opt.${k}`)} value={v} text={`${v}/100`} i={i * 3} />)}
                  </div>
                </div>
                <p className="rounded-2xl bg-soft p-4">{t("home.sampleText")}</p>
              </div>
            </Card>
          </OnView>

          <OnView className="lg:col-span-7">
            <Scene className="flex h-full flex-col justify-between gap-8 rounded-[28px] p-6 sm:p-8">
              {feature("voice", Mic, "text-ink-muted")}
              <div className="flex h-20 items-center gap-1.5" aria-hidden>
                {WAVE.map((h, i) => <span key={i} className="flex-1 rounded-full bg-primary" style={{ height: `${h}%`, animation: `wave ${0.9 + (i % 5) * 0.16}s ease-in-out ${i * 0.05}s infinite` }} />)}
              </div>
              <ul className="flex flex-wrap gap-2">{LANGUAGES.map((l) => <li key={l}><Badge className="border-white/15 bg-white/8 px-3 py-1 text-sm">{t(`opt.${l}`)}</Badge></li>)}</ul>
            </Scene>
          </OnView>

          <OnView className="lg:col-span-5">
            <Card className="flex h-full flex-col justify-between gap-8 rounded-[28px] p-6 sm:p-8">
              {feature("camera", ScanFace)}
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">{t("demo.label")}</p>
                {([["looking", 78], ["framed", 94], ["moving", 18]] as const).map(([k, v], i) => <Meter key={k} label={t(`presence.${k}`)} value={v} text={`${v} %`} i={i * 3} />)}
              </div>
            </Card>
          </OnView>

          <OnView className="lg:col-span-5">
            <Card className="flex h-full flex-col justify-between gap-8 rounded-[28px] p-6 sm:p-8">
              {feature("refusal", MailX)}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">{t("demo.label")}</p>
                <p className="rise w-fit rounded-2xl rounded-ss-md bg-muted px-4 py-3" dir="auto">{t("home.refusalMail")}</p>
                <div className="rise ms-auto flex w-fit items-center gap-2 rounded-2xl rounded-ee-md bg-soft px-4 py-3 font-medium text-primary" style={order(6)}><Star state="still" className="size-5" />{t("home.refusalCause")}</div>
              </div>
            </Card>
          </OnView>

          <OnView className="lg:col-span-7">
            <div className="flex h-full flex-col justify-between gap-8 rounded-[28px] bg-soft p-6 sm:p-8">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-semibold tracking-tight">{t("home.planTitle")}</h3>
                <p className="max-w-md text-[0.9375rem]">{t("home.planText")}</p>
              </div>
              <ol className="grid grid-cols-7 gap-1.5 sm:gap-3" aria-hidden>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <li key={d} className="pop relative grid aspect-square place-items-center font-display text-sm font-semibold sm:text-lg" style={order(d)}>
                    <Logo plain className={cn("absolute inset-0 size-full", d > 3 && "opacity-20")} /><span className={cn("relative", d <= 3 && "text-primary-foreground")}>{d}</span>
                  </li>
                ))}
              </ol>
            </div>
          </OnView>
        </div>
      </div>

      <div id="questions" className="grid scroll-mt-24 gap-8 lg:grid-cols-[2fr_3fr]">
        <h2 className={heading}>{t("home.faq")}</h2>
        <div className="divide-y divide-border border-y border-border">
          {([1, 2, 3, 4] as const).map((n) => (
            <details key={n} name="faq">
              <summary className="flex min-h-14 items-center justify-between gap-4 py-4 text-base font-medium transition-colors hover:text-primary">{t(`home.q${n}`)}<ChevronDown className="turn size-5 shrink-0 text-muted-foreground" aria-hidden /></summary>
              <p className="max-w-xl pb-5 text-[0.9375rem] text-muted-foreground">{t(`home.a${n}`)}</p>
            </details>
          ))}
        </div>
      </div>

      <OnView>
        <Scene className="flex flex-col items-center gap-6 rounded-[32px] px-6 py-14 text-center sm:py-20">
          <Star className="pop size-24" />
          <h2 className={cn(heading, "max-w-2xl")}>{t("home.ctaTitle")}</h2>
          <p className="max-w-md text-lg text-ink-muted">{t("home.ctaText")}</p>
          <Button asChild size="lg" className="max-sm:w-full"><Link href="/entretiens/nouveau">{t("home.start")}<ChevronRight className="size-5 rtl:rotate-180" aria-hidden /></Link></Button>
        </Scene>
      </OnView>
    </div>
  );
}
