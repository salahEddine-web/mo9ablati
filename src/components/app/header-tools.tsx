"use client";

import { Globe, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "@/i18n/routing";
import { UI_LOCALES } from "@/lib/options";
import { cn } from "@/lib/utils";

const NAMES = { fr: "Français", ar: "العربية", en: "English" };

export function LanguagePicker() {
  const t = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return (
    // La liste native, invisible, recouvre le libellé court.
    <div className="relative flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium transition-colors focus-within:outline-2 focus-within:outline-primary hover:bg-muted lg:min-h-9">
      <Globe className="size-4" aria-hidden />
      <span aria-hidden><span className="uppercase sm:hidden">{locale}</span><span className="hidden sm:inline">{NAMES[locale as keyof typeof NAMES]}</span></span>
      <select aria-label={t("language")} className="absolute inset-0 cursor-pointer opacity-0 [&>option]:bg-card" value={locale} onChange={(e) => router.replace(pathname, { locale: e.target.value })}>
        {UI_LOCALES.map((l) => <option key={l} value={l}>{NAMES[l]}</option>)}
      </select>
    </div>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("app");
  const { resolvedTheme, setTheme } = useTheme();

  /** Le nouveau thème s'étend depuis le bouton, si le navigateur sait le faire. */
  function toggle(button: HTMLElement) {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    const { left, top, width, height } = button.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty("--at", `${left + width / 2}px ${top + height / 2}px`);
    document.startViewTransition(() => {
      flushSync(() => setTheme(next));
      root.classList.toggle("dark", next === "dark");
    });
  }

  return (
    <button type="button" aria-label={t("theme")} className={cn("grid size-11 cursor-pointer place-items-center rounded-xl transition-colors hover:bg-muted lg:size-9", className)} onClick={(e) => toggle(e.currentTarget)}>
      <Sun className="hidden size-4.5 dark:block" aria-hidden />
      <Moon className="size-4.5 dark:hidden" aria-hidden />
    </button>
  );
}
