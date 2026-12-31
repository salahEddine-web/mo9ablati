import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { targetedTraining } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Badge, Card, Subtitle, PageHeader } from "@/components/ui/card";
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
      <PageHeader title={t("refusal.hypotheses")} />
      <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {shape.parse(analysis.hypotheses).map((h, i) => (
        <Card key={i} className="space-y-2">
          <Subtitle dir="auto">{h.cause}</Subtitle>
          <p dir="auto">{h.why}</p>
          <Badge>{t("refusal.confidence")} : {t(`opt.${h.confidence}`)}</Badge>
        </Card>
      ))}
      </div>
      <ActionForm action={targetedTraining} submit={t("refusal.train")}><input type="hidden" name="id" value={analysis.id} /></ActionForm>
      <Card>
        <Subtitle>{t("refusal.follow")}</Subtitle>
        <p className="whitespace-pre-wrap" dir="auto">{analysis.followUpMail}</p>
      </Card>
    </div>
  );
}
