"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "@/i18n/routing";
import { UI_LOCALES } from "@/lib/options";

const NAMES = { fr: "Français", ar: "العربية", en: "English" };

export function HeaderTools() {
  const t = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <div className="flex items-center gap-1">
      <select
        aria-label={t("language")}
        className="min-h-11 rounded-[10px] bg-transparent px-2 text-sm font-medium hover:bg-muted lg:min-h-9 [&>option]:bg-card"
        value={locale}
        onChange={(e) => router.replace(pathname, { locale: e.target.value })}
      >
        {UI_LOCALES.map((l) => <option key={l} value={l}>{NAMES[l]}</option>)}
      </select>
      <button type="button" aria-label={t("theme")} className="grid size-11 place-items-center rounded-[10px] hover:bg-muted lg:size-9" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
        <Sun className="hidden size-4 dark:block" aria-hidden />
        <Moon className="size-4 dark:hidden" aria-hidden />
      </button>
    </div>
  );
}
