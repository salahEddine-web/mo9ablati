import { getTranslations } from "next-intl/server";
import { google, login, register } from "@/app/actions/auth";
import { ActionForm } from "@/components/app/action-form";
import { PasswordField } from "@/components/app/password-field";
import { Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { order, Scene, Title } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { googleEnabled } from "@/server/auth";

export async function AuthPage({ mode }: { mode: "login" | "register" }) {
  const t = await getTranslations("auth");
  const home = await getTranslations("home");
  const isRegister = mode === "register";
  return (
    <div className="m-auto grid w-full max-w-md items-stretch gap-4 md:max-w-5xl md:grid-cols-[1.1fr_1fr]">
      <Scene className="hidden min-h-[34rem] flex-col justify-between rounded-[32px] p-10 md:flex">
        <Star className="size-40" />
        <div className="space-y-3">
          <p className="font-display text-4xl font-semibold leading-tight tracking-tight text-balance">{home("title")}</p>
          <p className="max-w-sm text-base text-ink-muted">{home("lead")}</p>
        </div>
      </Scene>
      <div className="flex min-w-0 flex-col justify-center gap-6 md:px-10 md:py-8">
        <div className="rise space-y-3">
          <Star className="size-14 md:hidden" />
          <Title className="text-3xl">{t(isRegister ? "register" : "login")}</Title>
          <p className="text-base text-muted-foreground">{t(isRegister ? "registerLead" : "loginLead")}</p>
        </div>
        <div className="rise space-y-4" style={order(1)}>
          <ActionForm action={isRegister ? register : login} submit={t(isRegister ? "register" : "login")} wide>
            {isRegister && <Field label={t("name")}><Input name="name" required autoComplete="name" maxLength={80} /></Field>}
            <Field label={t("email")}><Input name="email" type="email" required autoComplete="email" inputMode="email" dir="ltr" /></Field>
            <PasswordField label={t("password")} hint={isRegister ? t("hint") : undefined} name="password" required minLength={isRegister ? 10 : 1} maxLength={128} autoComplete={isRegister ? "new-password" : "current-password"} />
          </ActionForm>
          {googleEnabled && <form action={google}><Button variant="outline" size="lg" className="w-full">{t("google")}</Button></form>}
        </div>
        <p className="rise" style={order(2)}>
          {t(isRegister ? "hasAccount" : "noAccount")}{" "}
          <Link className="font-medium text-primary underline underline-offset-4" href={isRegister ? "/connexion" : "/inscription"}>{t(isRegister ? "login" : "register")}</Link>
        </p>
      </div>
    </div>
  );
}
