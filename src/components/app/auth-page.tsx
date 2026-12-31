import { getTranslations } from "next-intl/server";
import { google, login, register } from "@/app/actions/auth";
import { ActionForm } from "@/components/app/action-form";
import { InterviewArt } from "@/components/app/illustration";
import { Button } from "@/components/ui/button";
import { Title } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { googleEnabled } from "@/server/auth";

export async function AuthPage({ mode }: { mode: "login" | "register" }) {
  const t = await getTranslations("auth");
  const home = await getTranslations("home");
  const isRegister = mode === "register";
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[14px] border border-border bg-card md:my-8 md:grid-cols-2">
      <div className="hidden flex-col justify-between gap-10 border-e border-border bg-muted p-8 md:flex">
        <InterviewArt className="w-full" />
        <div className="space-y-2">
          <p className="text-2xl font-semibold tracking-tight">{home("title")}</p>
          <p className="text-muted-foreground">{home("lead")}</p>
        </div>
      </div>
      <div className="min-w-0 space-y-5 p-5 sm:p-8">
      <Title className="text-xl">{t(isRegister ? "register" : "login")}</Title>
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
        <Link className="font-medium underline underline-offset-4" href={isRegister ? "/connexion" : "/inscription"}>{t(isRegister ? "login" : "register")}</Link>
      </p>
      </div>
    </div>
  );
}
