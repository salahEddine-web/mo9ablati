import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { logout } from "@/app/actions/auth";
import { HeaderTools } from "@/components/app/header-tools";
import { NavLinks } from "@/components/app/nav-links";
import { Button } from "@/components/ui/button";
import { Link, routing } from "@/i18n/routing";
import { isFakeAi } from "@/server/ai/client";
import { currentUser } from "@/server/guard";
import "../globals.css";

export const metadata: Metadata = { title: "Mo9ablati", description: "Entraînement aux entretiens d'embauche avec un recruteur IA." };
export const dynamic = "force-dynamic";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  const user = await currentUser();
  const links = user
    ? ([
        ["/tableau-de-bord", "dashboard"],
        ["/entretiens/nouveau", "new"],
        ["/entrainement", "practice"],
        ["/refus", "refusal"],
        ["/profil", "profile"],
        ["/compte", "account"],
        ...(user.role === "ADMIN" ? ([["/admin", "admin"]] as const) : []),
      ] as const)
    : [];
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <NextIntlClientProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-3">{t("app.skip")}</a>
            {isFakeAi() && <p className="no-print bg-accent px-3 py-1 text-center text-xs text-accent-foreground">{t("app.demo")}</p>}
            <div className="zellige-strip" aria-hidden />
            <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
              <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-primary">
                <span aria-hidden className="zellige grid size-10 place-items-center rounded-xl text-lg">م</span>
                Mo9ablati
              </Link>
              <div className="flex items-center gap-1">
                <HeaderTools />
                {user ? (
                  <form action={logout}><Button variant="ghost">{t("nav.logout")}</Button></form>
                ) : (
                  <Button asChild variant="ghost"><Link href="/connexion">{t("nav.login")}</Link></Button>
                )}
              </div>
            </header>
            <div className={user ? "mx-auto max-w-6xl px-4 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6" : "mx-auto max-w-5xl px-4"}>
              {user && (
                <nav className="no-print -mx-4 min-w-0 overflow-x-auto px-4 py-2 lg:sticky lg:top-4 lg:mx-0 lg:self-start lg:px-0 lg:py-4">
                  <NavLinks items={links.map(([href, key]) => ({ href, icon: key, label: t(`nav.${key}`) }))} />
                </nav>
              )}
              <main id="main" className="w-full min-w-0 py-4">{children}</main>
            </div>
            <footer className="mx-auto max-w-4xl px-4 py-8 text-center text-sm text-muted-foreground">
              <Link href="/confidentialite" className="underline">{t("nav.privacy")}</Link>
            </footer>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
