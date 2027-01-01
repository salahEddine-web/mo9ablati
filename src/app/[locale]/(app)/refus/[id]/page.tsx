import { Mail } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { targetedTraining } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { CopyButton } from "@/components/app/copy-button";
import { Star } from "@/components/app/star";
import { Badge, Card, CardHeader, order, PageHeader, Scene } from "@/components/ui/card";
import { requireUser } from "@/server/guard";
import { orNotFound } from "@/server/page";
import { getRefusal } from "@/server/services/refusal";

const shape = z.array(z.object({ cause: z.string(), why: z.string(), confidence: z.string(), tag: z.string() })).catch([]);

export default async function Refusal({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id, locale } = await params;
  const user = await requireUser(locale);
  const analysis = await orNotFound(getRefusal(user.id, id));
  const t = await getTranslations();
  return (
    <div className="space-y-4">
      <PageHeader title={t("refusal.hypotheses")} subtitle={analysis.role ?? undefined} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shape.parse(analysis.hypotheses).map((h, i) => (
          <Card key={i} className="rise flex flex-col gap-3" style={order(i * 2)}>
            <Badge tone={h.confidence === "moyenne" ? "primary" : "neutral"} className="self-start">{t("refusal.confidence")} : {t(`opt.${h.confidence}`)}</Badge>
            <h2 className="font-display text-lg font-semibold leading-snug" dir="auto">{h.cause}</h2>
            <p className="text-muted-foreground" dir="auto">{h.why}</p>
          </Card>
        ))}
      </div>
      <Scene className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
        <Star className="size-14 shrink-0" />
        <p className="min-w-52 flex-1 font-display text-lg font-semibold">{t("dash.hero")}</p>
        <ActionForm action={targetedTraining} submit={t("refusal.train")} className="space-y-2 max-sm:w-full" wide><input type="hidden" name="id" value={analysis.id} /></ActionForm>
      </Scene>
      <Card>
        <CardHeader title={t("refusal.follow")} icon={Mail}>{analysis.followUpMail && <CopyButton text={analysis.followUpMail} />}</CardHeader>
        <p className="max-w-3xl whitespace-pre-wrap leading-relaxed" dir="auto">{analysis.followUpMail}</p>
      </Card>
    </div>
  );
}
