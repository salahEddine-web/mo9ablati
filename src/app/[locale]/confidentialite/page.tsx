import { getTranslations } from "next-intl/server";
import { Hero } from "@/components/ui/card";

export default async function Privacy() {
  const t = await getTranslations();
  return (
    <article className="space-y-4">
      <Hero title={t("nav.privacy")} />
      <p>{t("privacy.body")}</p>
    </article>
  );
}
