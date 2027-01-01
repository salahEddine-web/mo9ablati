import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { LanguagePicker, ThemeToggle } from "@/components/app/header-tools";
import { Shell, type NavGroup } from "@/components/app/shell";
import { Splash } from "@/components/app/splash";
import { Logo } from "@/components/app/star";
import { Button } from "@/components/ui/button";
import { Link, routing } from "@/i18n/routing";
import { isFakeAi } from "@/server/ai/client";
import { currentUser } from "@/server/guard";
import { recentInterviews } from "@/server/services/interviews";
import "../globals.css";

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfd" },
    { media: "(prefers-color-scheme: dark)", color: "#0e101e" },
  ],
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "home" });
  const title = `Mo9ablati · ${t("title")}`;
  const description = t("lead");
  return {
    title,
    description,
    openGraph: { type: "website", siteName: "Mo9ablati", title, description, locale },
    twitter: { card: "summary_large_image", title, description },
    appleWebApp: { title: "Mo9ablati", capable: true },
  };
}
export const dynamic = "force-dynamic";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  const user = await currentUser();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={GeistSans.variable} suppressHydrationWarning>
      <body className="font-sans">
        <Splash tagline={t("home.title")} />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <NextIntlClientProvider>
            <a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-3">{t("app.skip")}</a>
            {isFakeAi() && <p className="no-print bg-warning px-3 py-1 text-center text-xs text-warning-foreground">{t("app.demo")}</p>}
            {user ? <Workspace user={user}>{children}</Workspace> : <Public>{children}</Public>}
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

async function Workspace({ user, children }: { user: NonNullable<Awaited<ReturnType<typeof currentUser>>>; children: React.ReactNode }) {
  const t = await getTranslations();
  const interviews = await recentInterviews(user.id);
  const groups: NavGroup[] = [
    {
      label: t("nav.prepare"),
      items: [
        { href: "/tableau-de-bord", icon: "dashboard", label: t("nav.dashboard") },
        { href: "/entretiens/nouveau", icon: "new", label: t("nav.new") },
        { href: "/entrainement", icon: "practice", label: t("nav.practice") },
        { href: "/refus", icon: "refusal", label: t("nav.refusal") },
      ],
    },
    {
      label: t("nav.space"),
      items: [
        { href: "/profil", icon: "profile", label: t("nav.profile") },
        { href: "/compte", icon: "account", label: t("nav.account") },
      ],
    },
  ];
  if (user.role === "ADMIN") {
    groups.push({
      label: t("nav.admin"),
      items: [
        { href: "/admin", icon: "users", label: t("admin.users") },
        { href: "/admin/questions", icon: "questions", label: t("admin.questions") },
        { href: "/admin/consommation", icon: "usage", label: t("admin.usage") },
      ],
    });
  }
  return (
    <Shell
      user={{ name: user.name || user.email, email: user.email }}
      groups={groups}
      recent={interviews.map((i) => ({ href: `/${i.status === "COMPLETED" ? "rapports" : "entretiens"}/${i.id}`, label: i.role }))}
      collapsed={(await cookies()).get("sidebar")?.value === "closed"}
    >
      {children}
    </Shell>
  );
}

async function Public({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  const link = "flex min-h-11 items-center rounded-xl px-3 font-medium text-muted-foreground transition-colors hover:text-foreground";
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4">
          <Link href="/" className="group flex min-h-11 items-center gap-2.5 font-display text-base font-semibold"><Logo className="transition-transform duration-700 ease-out group-hover:rotate-45" />Mo9ablati</Link>
          <nav className="ms-6 hidden lg:flex">
            <Link href="/#etapes" className={link}>{t("home.how")}</Link>
            <Link href="/#fonctions" className={link}>{t("home.features")}</Link>
            <Link href="/#questions" className={link}>{t("home.faq")}</Link>
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <LanguagePicker />
            <ThemeToggle className="max-sm:hidden" />
            <Button asChild variant="outline" className="max-sm:px-3"><Link href="/connexion">{t("nav.login")}</Link></Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 py-6">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-muted-foreground">
          <p className="flex items-center gap-2 font-display font-semibold text-foreground"><Logo className="size-6" />Mo9ablati</p>
          <Link href="/confidentialite" className="flex min-h-11 items-center underline underline-offset-4">{t("nav.privacy")}</Link>
          <ThemeToggle className="ms-auto sm:hidden" />
        </div>
      </footer>
    </div>
  );
}
