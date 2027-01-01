import { ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/card";

export default async function Privacy() {
  const t = await getTranslations();
  return (
    <article className="mx-auto w-full max-w-3xl space-y-5">
      <ShieldCheck className="size-10 text-primary" strokeWidth={1.5} aria-hidden />
      <PageHeader title={t("nav.privacy")} />
      <div className="space-y-4 text-base leading-7">
        {t("privacy.body").split(/(?<=[.؟])\s+/).map((sentence) => <p key={sentence}>{sentence}</p>)}
      </div>
    </article>
  );
}
