import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { logout } from "@/app/actions/auth";
import { HeaderTools } from "@/components/app/header-tools";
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
            <header className="border-b border-border">
              <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2">
                <Link href="/" className="text-xl font-extrabold text-primary">Mo9ablati</Link>
                <div className="flex items-center gap-1">
                  <HeaderTools />
                  {user ? (
                    <form action={logout}><Button variant="ghost">{t("nav.logout")}</Button></form>
                  ) : (
                    <Button asChild variant="ghost"><Link href="/connexion">{t("nav.login")}</Link></Button>
                  )}
                </div>
                {links.length > 0 && (
                  <nav className="w-full">
                    <ul className="flex flex-wrap gap-1 text-sm">
                      {links.map(([href, key]) => (
                        <li key={href}><Link href={href} className="inline-flex min-h-11 items-center rounded-lg px-2 hover:bg-muted">{t(`nav.${key}`)}</Link></li>
                      ))}
                    </ul>
                  </nav>
                )}
              </div>
            </header>
            <main id="main" className="mx-auto w-full max-w-4xl px-4 py-6">{children}</main>
            <footer className="mx-auto max-w-4xl px-4 py-8 text-center text-sm text-muted-foreground">
              <Link href="/confidentialite" className="underline">{t("nav.privacy")}</Link>
            </footer>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
