import { getTranslations } from "next-intl/server";
import { startInterview } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Card, PageHeader, Subtitle } from "@/components/ui/card";
import { Choice, Field, Input, Textarea } from "@/components/ui/field";
import { DIFFICULTIES, DURATIONS, LANGUAGES, MODES, STYLES, TYPES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";
import { quota, usedToday } from "@/server/services/interviews";

export default async function NewInterview() {
  const user = await requireUser();
  const t = await getTranslations();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  const left = Math.max(0, quota() - (await usedToday(user.id, user.timezone)));
  const choice = (name: string, label: string, values: readonly string[], initial: string) => (
    <Choice name={name} label={label} initial={initial} options={values.map((v) => ({ value: v, label: t(`opt.${v}`) }))} />
  );
  const optional = (label: string) => `${label} (${t("common.optional")})`;
  return (
    <div className="space-y-4">
      <PageHeader title={t("nav.new")} subtitle={t("setup.left", { count: left })} />
      <ActionForm action={startInterview} submit={t("setup.start")} className="grid items-start gap-3.5 xl:grid-cols-2">
        <Card className="space-y-4">
          <Subtitle>{t("setup.job")}</Subtitle>
          <Field label={t("setup.role")}><Input name="role" required maxLength={120} defaultValue={profile?.targetRole} /></Field>
          <Field label={optional(t("setup.company"))}><Input name="company" maxLength={120} /></Field>
          <Field label={optional(t("setup.offer"))}><Textarea name="jobOffer" maxLength={8000} rows={10} /></Field>
        </Card>
        <Card className="space-y-4">
          <Subtitle>{t("setup.settings")}</Subtitle>
          {choice("type", t("setup.type"), TYPES, "MIXTE")}
          {choice("difficulty", t("setup.difficulty"), DIFFICULTIES, "DEBUTANT")}
          {choice("style", t("setup.style"), STYLES, "BIENVEILLANT")}
          <Choice name="plannedQuestions" label={t("setup.duration")} initial="5" options={DURATIONS.map((d) => ({ value: String(d), label: String(d) }))} />
          {choice("language", t("setup.language"), LANGUAGES, profile?.preferredLanguage ?? "FR")}
          {choice("mode", t("setup.mode"), MODES, "TEXT")}
        </Card>
      </ActionForm>
    </div>
  );
}
