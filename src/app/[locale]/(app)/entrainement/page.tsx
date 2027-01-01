import { getTranslations } from "next-intl/server";
import { practise } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty, order, PageHeader } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { DIFFICULTIES, EXERCISES, LANGUAGES, TYPES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";

export default async function Practice({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const t = await getTranslations();
  const q = await searchParams;
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  const pick = <T extends string>(list: readonly T[], v: string | undefined) => list.find((x) => x === v);
  const language = pick(LANGUAGES, q.language) ?? profile?.preferredLanguage ?? "FR";
  const items = await db.questionBank.findMany({
    where: {
      isActive: true,
      language,
      kind: pick(EXERCISES, q.kind),
      type: pick(TYPES, q.type),
      difficulty: pick(DIFFICULTIES, q.difficulty),
      field: q.field || undefined,
    },
    orderBy: [{ kind: "asc" }, { difficulty: "asc" }],
    take: 60,
  });
  const fields = await db.questionBank.findMany({ where: { isActive: true, language }, distinct: ["field"], select: { field: true } });
  const select = (name: string, label: string, values: readonly string[], value: string | undefined, all = true) => (
    <Field label={label}>
      <Select name={name} defaultValue={value ?? ""}>
        {all && <option value="">{t("common.all")}</option>}
        {values.map((v) => <option key={v} value={v}>{name === "field" ? v : t(`opt.${v}`)}</option>)}
      </Select>
    </Field>
  );
  return (
    <div className="space-y-4">
      <PageHeader title={t("practice.title")} subtitle={t("practice.star")} />
      <form className="grid grid-cols-2 items-end gap-3 rounded-[20px] border border-border bg-card p-4 shadow-lift sm:grid-cols-3 xl:grid-cols-6">
        {select("language", t("setup.language"), LANGUAGES, language, false)}
        {select("field", t("profile.field"), fields.map((f) => f.field), q.field)}
        {select("type", t("setup.type"), TYPES, q.type)}
        {select("difficulty", t("setup.difficulty"), DIFFICULTIES, q.difficulty)}
        {select("kind", t("practice.kind"), EXERCISES, q.kind)}
        <Button variant="outline">{t("common.filter")}</Button>
      </form>
      {items.length === 0 && <Empty>{t("common.empty")}</Empty>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item, i) => (
        <Card key={item.id} className="rise group flex flex-col gap-3 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl" style={order(Math.min(i, 8))}>
          <div className="flex flex-wrap gap-1.5"><Badge tone="primary">{t(`opt.${item.kind}`)}</Badge><Badge>{t(`opt.${item.difficulty}`)}</Badge><Badge>{item.field}</Badge></div>
          <p className="font-display text-lg font-semibold leading-snug" dir="auto">{item.text}</p>
          {item.tips && <p className="text-sm text-muted-foreground" dir="auto">{item.tips}</p>}
          <ActionForm action={practise} submit={t("practice.try")} variant="outline" className="mt-auto space-y-3"><input type="hidden" name="bankItemId" value={item.id} /></ActionForm>
        </Card>
      ))}
      </div>
    </div>
  );
}
