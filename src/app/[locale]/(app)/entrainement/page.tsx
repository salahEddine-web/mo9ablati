import { ArrowRight, ListOrdered, Target, Zap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { practise } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty, order, PageHeader, Scene, Subtitle } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { GAME_IDS } from "@/lib/games";
import { DIFFICULTIES, EXERCISES, LANGUAGES, TYPES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";
import { bestScores } from "@/server/services/games";

const GAME_ICONS = { eclair: Zap, precis: Target, star: ListOrdered };

export default async function Practice({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const t = await getTranslations();
  const q = await searchParams;
  const [profile, best] = await Promise.all([db.profile.findUnique({ where: { userId: user.id } }), bestScores(user.id)]);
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
      <Scene className="p-4 sm:p-6">
        <Subtitle className="font-display text-lg">{t("game.title")}</Subtitle>
        <p className="mb-4 text-ink-muted">{t("game.hint")}</p>
        <ul className="grid gap-3 md:grid-cols-3">
          {GAME_IDS.map((id, i) => {
            const Icon = GAME_ICONS[id];
            return (
              <li key={id} className="rise" style={order(i)}>
                <Link href={`/entrainement/jeux/${id}`} className="group flex h-full items-center gap-4 rounded-2xl border border-white/12 bg-white/8 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary hover:bg-white/12 active:scale-[0.98]">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition-transform duration-500 ease-spring group-hover:-rotate-6 group-hover:scale-110"><Icon className="size-6" aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-base font-semibold">{t(`game.${id}`)}</span>
                    <span className="block text-sm text-ink-muted">{t(`game.${id}Goal`)}</span>
                    <span className="block text-xs text-ink-muted">{best[id] === undefined ? t("game.never") : t("game.best", { score: best[id] })}</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </Scene>
      <Subtitle className="pt-2 font-display text-lg">{t("practice.exercises")}</Subtitle>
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
