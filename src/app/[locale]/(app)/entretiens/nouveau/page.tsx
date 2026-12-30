import { getTranslations } from "next-intl/server";
import { startInterview } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Card, Title } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { DIFFICULTIES, DURATIONS, LANGUAGES, MODES, STYLES, TYPES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";
import { quota, usedToday } from "@/server/services/interviews";

export default async function NewInterview() {
  const user = await requireUser();
  const t = await getTranslations();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  const left = Math.max(0, quota() - (await usedToday(user.id, user.timezone)));
  const select = (name: string, label: string, values: readonly string[], initial: string) => (
    <Field label={label}>
      <Select name={name} defaultValue={initial}>{values.map((v) => <option key={v} value={v}>{t(`opt.${v}`)}</option>)}</Select>
    </Field>
  );
  const optional = (label: string) => `${label} (${t("common.optional")})`;
  return (
    <div className="space-y-4">
      <Title>{t("nav.new")}</Title>
      <p className="text-sm text-muted-foreground">{t("setup.left", { count: left })}</p>
      <Card>
        <ActionForm action={startInterview} submit={t("setup.start")}>
          <Field label={t("setup.role")}><Input name="role" required maxLength={120} defaultValue={profile?.targetRole} /></Field>
          <Field label={optional(t("setup.company"))}><Input name="company" maxLength={120} /></Field>
          <Field label={optional(t("setup.offer"))}><Textarea name="jobOffer" maxLength={8000} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {select("type", t("setup.type"), TYPES, "MIXTE")}
            {select("difficulty", t("setup.difficulty"), DIFFICULTIES, "DEBUTANT")}
            {select("style", t("setup.style"), STYLES, "BIENVEILLANT")}
            <Field label={t("setup.duration")}>
              <Select name="plannedQuestions" defaultValue="5">{DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}</Select>
            </Field>
            {select("language", t("setup.language"), LANGUAGES, profile?.preferredLanguage ?? "FR")}
            {select("mode", t("setup.mode"), MODES, "TEXT")}
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}
