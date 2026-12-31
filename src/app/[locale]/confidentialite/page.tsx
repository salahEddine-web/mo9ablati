import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/card";

export default async function Privacy() {
  const t = await getTranslations();
  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={t("nav.privacy")} />
      <p className="text-base leading-7">{t("privacy.body")}</p>
    </article>
  );
}
