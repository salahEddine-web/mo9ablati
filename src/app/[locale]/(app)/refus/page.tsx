import { getTranslations } from "next-intl/server";
import { analyse } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Card, CardHeader, Empty, PageHeader } from "@/components/ui/card";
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
      <PageHeader title={t("nav.refusal")} subtitle={t("refusal.intro")} />
      <div className="grid items-start gap-3.5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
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
        <CardHeader title={t("dash.history")} />
        {past.length ? (
          <ul className="divide-y divide-border">
            {past.map((r) => (
              <li key={r.id}>
                <Link className="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline" href={`/refus/${r.id}`}>
                  <span className="truncate font-medium" dir="auto">{r.role ?? t("nav.refusal")}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{r.createdAt.toLocaleDateString(user.locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{t("common.empty")}</Empty>
        )}
      </Card>
      </div>
    </div>
  );
}
