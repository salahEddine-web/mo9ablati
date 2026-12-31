import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { HeaderTools } from "@/components/app/header-tools";
import { Logo } from "@/components/app/logo";
import { Shell, type NavGroup } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { Link, routing } from "@/i18n/routing";
import { isFakeAi } from "@/server/ai/client";
import { currentUser } from "@/server/guard";
import { recentInterviews } from "@/server/services/interviews";
import "../globals.css";

export const metadata: Metadata = { title: "Mo9ablati", description: "Entraînement aux entretiens d'embauche avec un recruteur IA." };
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
  const t = await getTranslations("nav");
  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4">
      <header className="flex flex-wrap items-center justify-between gap-2 py-4">
        <Link href="/" className="flex items-center gap-3 font-semibold"><Logo />Mo9ablati</Link>
        <div className="flex items-center gap-1">
          <HeaderTools />
          <Button asChild variant="outline"><Link href="/connexion">{t("login")}</Link></Button>
        </div>
      </header>
      <main id="main" className="w-full min-w-0 flex-1 py-4">{children}</main>
      <footer className="py-8 text-center text-xs text-muted-foreground"><Link href="/confidentialite" className="underline underline-offset-4">{t("privacy")}</Link></footer>
    </div>
  );
}
