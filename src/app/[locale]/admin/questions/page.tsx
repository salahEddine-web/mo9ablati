import { getTranslations } from "next-intl/server";
import { addQuestion, deleteQuestion, toggleQuestion } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { DIFFICULTIES, EXERCISES, LANGUAGES, TYPES } from "@/lib/options";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/guard";

export default async function Bank() {
  await requireAdmin();
  const t = await getTranslations();
  const items = await db.questionBank.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const select = (name: string, label: string, values: readonly string[]) => (
    <Field label={label}><Select name={name}>{values.map((v) => <option key={v} value={v}>{t(`opt.${v}`)}</option>)}</Select></Field>
  );
  return (
    <div className="space-y-4">
      <PageHeader title={t("admin.questions")} />
      <Card>
        <form action={addQuestion} className="space-y-3">
          <Field label={t("admin.text")}><Textarea name="text" required maxLength={600} rows={2} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("admin.tips")}><Input name="tips" maxLength={600} /></Field>
            <Field label={t("profile.field")}><Input name="field" required maxLength={80} /></Field>
          </div>
          <div className="grid gap-3 grid-cols-2 xl:grid-cols-4">
            {select("language", t("setup.language"), LANGUAGES)}
            {select("type", t("setup.type"), TYPES)}
            {select("difficulty", t("setup.difficulty"), DIFFICULTIES)}
            {select("kind", t("practice.kind"), EXERCISES)}
          </div>
          <Button>{t("admin.add")}</Button>
        </form>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((q) => (
        <Card key={q.id} className="flex flex-col gap-3">
          <p className="flex flex-wrap gap-1.5"><Badge tone="primary">{t(`opt.${q.language}`)}</Badge><Badge>{t(`opt.${q.type}`)}</Badge><Badge>{q.field}</Badge></p>
          <p dir="auto" className={cn("text-base font-medium", !q.isActive && "text-muted-foreground line-through")}>{q.text}</p>
          <div className="mt-auto flex flex-wrap gap-2">
            <form action={toggleQuestion}><input type="hidden" name="id" value={q.id} /><Button variant="outline">{t(q.isActive ? "admin.disable" : "admin.enable")}</Button></form>
            <form action={deleteQuestion}><input type="hidden" name="id" value={q.id} /><Button variant="danger">{t("common.delete")}</Button></form>
          </div>
        </Card>
      ))}
      </div>
    </div>
  );
}
