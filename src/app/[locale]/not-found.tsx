import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("error");
  return <p className="text-center text-lg">{t("notFound")}</p>;
}
