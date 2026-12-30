import { getTranslations } from "next-intl/server";
import { Title } from "@/components/ui/card";

export default async function Privacy() {
  const t = await getTranslations();
  return (
    <article className="space-y-4">
      <Title>{t("nav.privacy")}</Title>
      <p>{t("privacy.body")}</p>
    </article>
  );
}
