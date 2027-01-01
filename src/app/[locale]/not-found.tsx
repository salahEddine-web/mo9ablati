import { getTranslations } from "next-intl/server";
import { Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { Title } from "@/components/ui/card";
import { Link } from "@/i18n/routing";

export default async function NotFound() {
  const t = await getTranslations("error");
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
      <Star state="thinking" className="size-24" />
      <Title>{t("notFound")}</Title>
      <p className="text-base text-muted-foreground">{t("notFoundHint")}</p>
      <Button asChild><Link href="/">{t("home")}</Link></Button>
    </div>
  );
}
