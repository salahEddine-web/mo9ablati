import { Download, ShieldAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { removeAccount } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { requireUser } from "@/server/guard";

export default async function Account() {
  const user = await requireUser();
  const t = await getTranslations();
  return (
    <div className="space-y-4">
      <PageHeader title={t("nav.account")} subtitle={user.email} />
      <div className="grid items-start gap-4 xl:grid-cols-2">
      <Card className="space-y-3">
        <CardHeader title={t("account.data")} hint={t("account.exportHint")} icon={Download} />
        <Button asChild variant="outline"><a href="/api/export" download>{t("account.export")}</a></Button>
      </Card>
      <Card className="border-danger/30">
        <CardHeader title={t("account.danger")} icon={ShieldAlert} />
        <ActionForm action={removeAccount} submit={t("account.delete")} variant="danger">
          <Field label={t("account.confirm")}><Input name="email" type="email" required dir="ltr" /></Field>
        </ActionForm>
      </Card>
      </div>
    </div>
  );
}
