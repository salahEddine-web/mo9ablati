import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";
import { UI_LOCALES } from "@/lib/options";

export const routing = defineRouting({ locales: UI_LOCALES, defaultLocale: "fr", localePrefix: "always" });
export const { Link, usePathname, useRouter, redirect } = createNavigation(routing);
