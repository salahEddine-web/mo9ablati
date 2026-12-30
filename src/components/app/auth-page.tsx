import { getTranslations } from "next-intl/server";
import { google, login, register } from "@/app/actions/auth";
import { ActionForm } from "@/components/app/action-form";
import { Button } from "@/components/ui/button";
import { Card, Title } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { googleEnabled } from "@/server/auth";

export async function AuthPage({ mode }: { mode: "login" | "register" }) {
  const t = await getTranslations("auth");
  const home = await getTranslations("home");
  const isRegister = mode === "register";
  return (
    <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
      <div className="zellige hidden flex-col justify-end gap-3 rounded-3xl p-8 md:flex">
        <p className="text-3xl font-extrabold">{home("title")}</p>
        <p className="text-white/85">{home("lead")}</p>
      </div>
    <Card className="w-full min-w-0 space-y-4">
      <Title>{t(isRegister ? "register" : "login")}</Title>
      <ActionForm action={isRegister ? register : login} submit={t(isRegister ? "register" : "login")}>
        {isRegister && <Field label={t("name")}><Input name="name" required autoComplete="name" maxLength={80} /></Field>}
        <Field label={t("email")}><Input name="email" type="email" required autoComplete="email" dir="ltr" /></Field>
        <Field label={t("password")} hint={isRegister ? t("hint") : undefined}>
          <Input name="password" type="password" required minLength={isRegister ? 10 : 1} maxLength={128} dir="ltr" autoComplete={isRegister ? "new-password" : "current-password"} />
        </Field>
      </ActionForm>
      {googleEnabled && <form action={google}><Button variant="outline">{t("google")}</Button></form>}
      <p className="text-sm">
        {t(isRegister ? "hasAccount" : "noAccount")}{" "}
        <Link className="font-semibold text-primary underline" href={isRegister ? "/connexion" : "/inscription"}>{t(isRegister ? "login" : "register")}</Link>
      </p>
    </Card>
    </div>
  );
}
