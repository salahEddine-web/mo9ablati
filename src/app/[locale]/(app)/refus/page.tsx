import { ChevronRight, History } from "lucide-react";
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
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card>
        <ActionForm action={analyse} submit={t("refusal.analyse")} sticky>
          <Field label={t("setup.role")}><Input name="role" maxLength={120} /></Field>
          <Field label={t("refusal.description")}><Textarea name="description" maxLength={5000} rows={4} className="field-sizing-content min-h-28" /></Field>
          <Field label={t("refusal.mail")}><Textarea name="rejectionMail" maxLength={5000} rows={4} className="field-sizing-content min-h-28" /></Field>
          <Field label={t("setup.language")}>
            <Select name="language" defaultValue="FR">{LANGUAGES.map((l) => <option key={l} value={l}>{t(`opt.${l}`)}</option>)}</Select>
          </Field>
        </ActionForm>
      </Card>
      <Card>
        <CardHeader title={t("dash.history")} icon={History} />
        {past.length ? (
          <ul className="-mx-2">
            {past.map((r) => (
              <li key={r.id}>
                <Link className="group flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted" href={`/refus/${r.id}`}>
                  <span className="min-w-0 flex-1 truncate font-medium" dir="auto">{r.role ?? t("nav.refusal")}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{r.createdAt.toLocaleDateString(user.locale === "ar" ? "fr" : user.locale)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden />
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
