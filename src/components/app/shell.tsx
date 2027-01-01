"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Command } from "cmdk";
import { ChartNoAxesColumn, Dumbbell, FileText, House, LayoutDashboard, ListChecks, LogOut, Mic, PanelLeft, Plus, Search, SearchX, Settings, UserRound, Users, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { startTransition, useEffect, useState, type ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { LanguagePicker, ThemeToggle } from "./header-tools";
import { Logo, Star } from "./star";

const ICONS = { dashboard: LayoutDashboard, new: Mic, practice: Dumbbell, refusal: SearchX, profile: UserRound, account: Settings, users: Users, questions: ListChecks, usage: ChartNoAxesColumn };

export type NavGroup = { label: string; items: { href: string; icon: keyof typeof ICONS; label: string }[] };
type Props = { user: { name: string; email: string }; groups: NavGroup[]; recent: { href: string; label: string }[]; collapsed: boolean; children: ReactNode };

const initials = (name: string) => name.split(/\s+/).map((w) => [...w][0] ?? "").join("").slice(0, 2).toUpperCase();

/** Page ouverte avant un déploiement : l'action n'existe plus, on recharge. */
async function signOut() {
  try {
    await logout();
  } catch (error) {
    if (!isOutdated(error)) throw error;
    window.location.reload();
  }
}

export function Shell({ user, groups, recent, collapsed, children }: Props) {
  const t = useTranslations();
  const [hidden, setHidden] = useState(collapsed);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setSearch((open) => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    setHidden(!hidden);
    document.cookie = `sidebar=${hidden ? "open" : "closed"}; path=/; max-age=31536000; samesite=lax`;
  };
  const nav = (
    <SidebarContent
      groups={groups}
      onNavigate={() => setDrawer(false)}
      onSearch={() => {
        setDrawer(false);
        setSearch(true);
      }}
    />
  );
  const icon = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl transition-colors hover:bg-muted lg:size-9";
  // Pendant un entretien ou un jeu, l'écran entier est à l'activité.
  const inRoom = /^\/(entretiens\/(?!nouveau)|entrainement\/jeux\/)/.test(pathname);

  return (
    <div className={cn("flex min-h-svh", !inRoom && "has-tabs")}>
      {!hidden && <aside className="sticky top-0 hidden h-svh w-66 shrink-0 flex-col p-4 pe-2 lg:flex">{nav}</aside>}
      <div className={cn("flex min-w-0 flex-1 flex-col lg:p-2", !hidden && "lg:ps-0")}>
        <div className="flex min-w-0 flex-1 flex-col border-border bg-background lg:rounded-3xl lg:border print:border-0">
          <header className="sticky top-0 z-20 border-b border-border bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:rounded-t-3xl">
            <div className="flex h-14 items-center gap-1 px-2 sm:px-4">
              <button type="button" aria-label={t("nav.menu")} onClick={() => setDrawer(true)} className={cn(icon, "lg:hidden")}><PanelLeft className="size-4.5 rtl:rotate-180" aria-hidden /></button>
              <button type="button" aria-label={t("nav.menu")} aria-expanded={!hidden} onClick={toggle} className={cn(icon, "hidden lg:grid")}><PanelLeft className="size-4.5 rtl:rotate-180" aria-hidden /></button>
              <Link href="/tableau-de-bord" className="flex min-h-11 items-center gap-2 font-display font-semibold lg:hidden"><Logo className="size-7" />Mo9ablati</Link>
              <div className="ms-auto flex items-center gap-1 sm:gap-2">
                <LanguagePicker />
                <ThemeToggle />
                <Button asChild className="hidden md:inline-flex"><Link href="/entretiens/nouveau"><Plus className="size-4" aria-hidden />{t("nav.new")}</Link></Button>
                <UserMenu user={user} />
              </div>
            </div>
          </header>
          <main id="main" className="flex w-full min-w-0 flex-1 flex-col p-4 sm:p-5">{children}</main>
          <footer className={cn("px-5 pb-[calc(var(--tabs)+1rem)] text-xs text-muted-foreground", inRoom && "max-lg:hidden")}><Link href="/confidentialite" className="underline underline-offset-4">{t("nav.privacy")}</Link></footer>
        </div>
      </div>
      {!inRoom && <TabBar />}

      <Dialog.Root open={drawer} onOpenChange={setDrawer}>
        <Dialog.Portal>
          <Dialog.Overlay className="anim-overlay fixed inset-0 z-40 bg-ink/50 backdrop-blur-xs" />
          <Dialog.Content aria-describedby={undefined} className="anim-drawer fixed inset-y-0 start-0 z-50 flex w-76 max-w-[86vw] flex-col rounded-e-3xl bg-sidebar p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[calc(env(safe-area-inset-top)+1rem)] shadow-2xl">
            <Dialog.Title className="sr-only">{t("nav.menu")}</Dialog.Title>
            <Dialog.Close aria-label={t("nav.close")} className="absolute end-3 top-[calc(env(safe-area-inset-top)+0.75rem)] grid size-11 cursor-pointer place-items-center rounded-xl hover:bg-muted"><X className="size-4.5" aria-hidden /></Dialog.Close>
            {nav}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Palette open={search} onOpenChange={setSearch} groups={groups} recent={recent} />
    </div>
  );
}

/** Navigation du téléphone, à portée de pouce. */
function TabBar() {
  const t = useTranslations("tab");
  const pathname = usePathname();
  const tab = (href: string, Icon: typeof House, label: string) => (
    <li className="flex-1">
      <Link href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined} className="group flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted-foreground transition-colors active:scale-95 aria-[current=page]:text-primary">
        <span className="slide-item grid h-7 w-12 place-items-center rounded-full group-aria-[current=page]:bg-soft"><Icon className="size-5" aria-hidden /></span>
        {label}
      </Link>
    </li>
  );
  return (
    <nav aria-label={t("label")} className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch px-1">
        {tab("/tableau-de-bord", House, t("home"))}
        {tab("/entrainement", Dumbbell, t("practice"))}
        <li className="flex w-18 justify-center">
          <Link href="/entretiens/nouveau" aria-label={t("new")} aria-current={pathname === "/entretiens/nouveau" ? "page" : undefined} className="relative -mt-5 grid size-16 place-items-center rounded-full text-primary-foreground transition active:scale-90">
            <Logo plain className="absolute inset-0 size-full drop-shadow-[0_8px_14px_color-mix(in_srgb,var(--primary)_45%,transparent)]" />
            <Plus className="relative size-6" aria-hidden />
          </Link>
        </li>
        {tab("/refus", SearchX, t("refusal"))}
        {tab("/profil", UserRound, t("profile"))}
      </ul>
    </nav>
  );
}

function SidebarContent({ groups, onNavigate, onSearch }: { groups: NavGroup[]; onNavigate: () => void; onSearch: () => void }) {
  const t = useTranslations();
  const pathname = usePathname();
  // L'entrée la plus précise l'emporte : /admin/questions plutôt que /admin.
  const active = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <>
      <Link href="/" onClick={onNavigate} className="group mb-5 flex items-center gap-2.5 px-2 font-display text-base font-semibold"><Logo className="transition-transform duration-700 ease-out group-hover:rotate-45" />Mo9ablati</Link>
      <button type="button" onClick={onSearch} className="mb-5 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 text-muted-foreground transition-colors hover:border-primary/40 lg:min-h-9">
        <Search className="size-4" aria-hidden />
        {t("nav.search")}
        <span className="ms-auto hidden lg:block"><kbd dir="ltr" className="rounded-md bg-muted px-1.5 py-0.5 font-sans text-xs">Ctrl K</kbd></span>
      </button>
      <nav className="slide -mx-2 min-h-0 flex-1 space-y-5 overflow-y-auto px-2">
        {active && <span className="slide-pill rounded-xl bg-soft" aria-hidden />}
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ href, icon, label }) => {
                const Icon = ICONS[icon];
                return (
                  <li key={href}>
                    <Link href={href} onClick={onNavigate} aria-current={href === active ? "page" : undefined} className={cn("slide-item flex min-h-11 items-center gap-2.5 rounded-xl px-3 transition-colors lg:min-h-9", href === active ? "bg-soft font-semibold text-primary" : "hover:bg-foreground/5")}>
                      <Icon className="size-4.5 shrink-0" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="dark zellige mt-4 space-y-3 overflow-hidden rounded-[20px] bg-ink p-4 text-foreground">
        <Star className="size-9" />
        <p className="font-display font-semibold leading-snug">{t("dash.hero")}</p>
        <Button asChild className="w-full"><Link href="/entretiens/nouveau" onClick={onNavigate}>{t("home.start")}</Link></Button>
      </div>
    </>
  );
}

function UserMenu({ user }: { user: Props["user"] }) {
  const t = useTranslations("nav");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  const item = "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 outline-none transition-colors data-[highlighted]:bg-soft data-[highlighted]:text-primary lg:min-h-9";
  return (
    <Menu.Root dir={dir}>
      <Menu.Trigger aria-label={t("user")} className="grid size-11 cursor-pointer place-items-center rounded-full transition active:scale-95 lg:size-9">
        <span className="grid size-9 place-items-center rounded-full bg-soft text-xs font-semibold text-primary">{initials(user.name)}</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className="anim-dialog z-50 w-60 origin-(--radix-dropdown-menu-content-transform-origin) rounded-2xl border border-border bg-card p-1.5 text-sm shadow-xl">
          <div className="px-2 py-1.5">
            <p className="truncate font-medium" dir="auto">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground" dir="ltr">{user.email}</p>
          </div>
          <Menu.Separator className="my-1.5 h-px bg-border" />
          <Menu.Item asChild className={item}><Link href="/profil"><UserRound className="size-4" aria-hidden />{t("profile")}</Link></Menu.Item>
          <Menu.Item asChild className={item}><Link href="/compte"><Settings className="size-4" aria-hidden />{t("account")}</Link></Menu.Item>
          <Menu.Separator className="my-1.5 h-px bg-border" />
          <Menu.Item className={item} onSelect={() => startTransition(signOut)}><LogOut className="size-4 rtl:rotate-180" aria-hidden />{t("logout")}</Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Palette({ open, onOpenChange, groups, recent }: { open: boolean; onOpenChange: (open: boolean) => void; groups: NavGroup[]; recent: Props["recent"] }) {
  const t = useTranslations();
  const router = useRouter();
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const item = "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 data-[selected=true]:bg-soft data-[selected=true]:text-primary lg:min-h-10";
  const heading = "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="anim-overlay fixed inset-0 z-40 bg-ink/50 backdrop-blur-xs" />
        <Dialog.Content aria-describedby={undefined} className="anim-dialog fixed inset-x-4 top-[12vh] z-50 mx-auto max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
          <Dialog.Title className="sr-only">{t("nav.searchHint")}</Dialog.Title>
          <Command label={t("nav.searchHint")}>
            <div className="flex items-center gap-2 border-b border-border px-3">
              <Search className="size-4 text-muted-foreground" aria-hidden />
              <Command.Input placeholder={t("nav.searchHint")} className="h-12 w-full bg-transparent text-base outline-none! placeholder:text-muted-foreground lg:text-sm" />
            </div>
            <Command.List className="max-h-80 overflow-y-auto p-2">
              <Command.Empty className="p-6 text-center text-muted-foreground">{t("nav.noResult")}</Command.Empty>
              {groups.map((group) => (
                <Command.Group key={group.label} heading={group.label} className={heading}>
                  {group.items.map(({ href, icon, label }) => {
                    const Icon = ICONS[icon];
                    return <Command.Item key={href} value={`${label} ${href}`} onSelect={() => go(href)} className={item}><Icon className="size-4" aria-hidden />{label}</Command.Item>;
                  })}
                </Command.Group>
              ))}
              {recent.length > 0 && (
                <Command.Group heading={t("dash.interviews")} className={heading}>
                  {recent.map(({ href, label }) => <Command.Item key={href} value={`${label} ${href}`} onSelect={() => go(href)} className={item}><FileText className="size-4" aria-hidden /><span className="truncate" dir="auto">{label}</span></Command.Item>)}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
