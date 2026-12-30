import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { requireAdmin } from "@/server/guard";

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await requireAdmin((await params).locale);
  const t = await getTranslations("admin");
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-4 font-semibold">
        <Link href="/admin">{t("users")}</Link>
        <Link href="/admin/questions">{t("questions")}</Link>
        <Link href="/admin/consommation">{t("usage")}</Link>
      </nav>
      {children}
    </div>
  );
}
