import { getTranslations } from "next-intl/server";
import { analyse } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Card, Empty, Subtitle, Title } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { LANGUAGES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";

export default async function Refusals() {
  const user = await requireUser();
  const t = await getTranslations();
  const past = await db.refusalAnalysis.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 });
  return (
    <div className="space-y-4">
      <Title>{t("nav.refusal")}</Title>
      <p className="text-muted-foreground">{t("refusal.intro")}</p>
      <Card>
        <ActionForm action={analyse} submit={t("refusal.analyse")}>
          <Field label={t("setup.role")}><Input name="role" maxLength={120} /></Field>
          <Field label={t("refusal.description")}><Textarea name="description" maxLength={5000} /></Field>
          <Field label={t("refusal.mail")}><Textarea name="rejectionMail" maxLength={5000} /></Field>
          <Field label={t("setup.language")}>
            <Select name="language" defaultValue="FR">{LANGUAGES.map((l) => <option key={l} value={l}>{t(`opt.${l}`)}</option>)}</Select>
          </Field>
        </ActionForm>
      </Card>
      <Card>
        <Subtitle>{t("dash.history")}</Subtitle>
        {past.length ? (
          <ul>{past.map((r) => <li key={r.id}><Link className="inline-block py-2 underline" href={`/refus/${r.id}`}>{r.role ?? t("nav.refusal")} · {r.createdAt.toLocaleDateString(user.locale)}</Link></li>)}</ul>
        ) : (
          <Empty>{t("common.empty")}</Empty>
        )}
      </Card>
    </div>
  );
}
