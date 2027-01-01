"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Command } from "cmdk";
import { ChartNoAxesColumn, Dumbbell, FileText, LayoutDashboard, ListChecks, LogOut, Mic, PanelLeft, Plus, Search, SearchX, Settings, UserRound, Users, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { startTransition, useEffect, useState, type ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { HeaderTools } from "./header-tools";
import { Logo } from "./logo";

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
  const icon = "grid size-11 shrink-0 place-items-center rounded-[10px] hover:bg-muted lg:size-9";

  return (
    <div className="flex min-h-svh">
      {!hidden && <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col p-4 pe-2 lg:flex">{nav}</aside>}
      <div className={cn("flex min-w-0 flex-1 flex-col lg:p-2", !hidden && "lg:ps-0")}>
        <div className="flex min-w-0 flex-1 flex-col border-border bg-background lg:rounded-[14px] lg:border print:border-0">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-border bg-background/85 px-2 backdrop-blur sm:px-4 lg:h-12 lg:rounded-t-[14px]">
            <button type="button" aria-label={t("nav.menu")} onClick={() => setDrawer(true)} className={cn(icon, "lg:hidden")}><PanelLeft className="size-4" aria-hidden /></button>
            <button type="button" aria-label={t("nav.menu")} aria-expanded={!hidden} onClick={toggle} className={cn(icon, "hidden lg:grid")}><PanelLeft className="size-4 rtl:rotate-180" aria-hidden /></button>
            <HeaderTools />
            <div className="ms-auto flex items-center gap-2">
              <Button asChild variant="outline" className="hidden lg:min-h-8 md:inline-flex"><Link href="/entretiens/nouveau"><Plus className="size-4" aria-hidden />{t("nav.new")}</Link></Button>
              <UserMenu user={user} />
            </div>
          </header>
          <main id="main" className="w-full min-w-0 flex-1 p-4">{children}</main>
          <footer className="px-4 pb-4 text-xs text-muted-foreground"><Link href="/confidentialite" className="underline underline-offset-4">{t("nav.privacy")}</Link></footer>
        </div>
      </div>

      <Dialog.Root open={drawer} onOpenChange={setDrawer}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 start-0 z-50 flex w-72 max-w-[85vw] flex-col bg-sidebar p-4 shadow-xl">
            <Dialog.Title className="sr-only">{t("nav.menu")}</Dialog.Title>
            <Dialog.Close aria-label={t("nav.close")} className="absolute end-3 top-3 grid size-11 place-items-center rounded-[10px] hover:bg-muted"><X className="size-4" aria-hidden /></Dialog.Close>
            {nav}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Palette open={search} onOpenChange={setSearch} groups={groups} recent={recent} />
    </div>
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
      <Link href="/" onClick={onNavigate} className="mb-4 flex items-center gap-3 px-2 text-sm font-semibold"><Logo />Mo9ablati</Link>
      <button type="button" onClick={onSearch} className="mb-4 flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-background px-2.5 text-muted-foreground hover:bg-muted lg:min-h-8">
        <Search className="size-4" aria-hidden />
        {t("nav.search")}
        <span className="ms-auto hidden lg:block"><kbd dir="ltr" className="rounded bg-muted px-1.5 py-0.5 font-sans text-xs">Ctrl K</kbd></span>
      </button>
      <nav className="-mx-2 min-h-0 flex-1 space-y-5 overflow-y-auto px-2">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ href, icon, label }) => {
                const Icon = ICONS[icon];
                return (
                  <li key={href}>
                    <Link href={href} onClick={onNavigate} aria-current={href === active ? "page" : undefined} className={cn("flex min-h-11 items-center gap-2 rounded-lg px-2 lg:min-h-8", href === active ? "bg-foreground/8 font-medium" : "hover:bg-foreground/5")}>
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-4 space-y-3 rounded-[14px] border border-border bg-background p-3">
        <p className="font-semibold">{t("dash.hero")}</p>
        <Button asChild className="w-full"><Link href="/entretiens/nouveau" onClick={onNavigate}>{t("home.start")}</Link></Button>
      </div>
    </>
  );
}

function UserMenu({ user }: { user: Props["user"] }) {
  const t = useTranslations("nav");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  const item = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 outline-none data-[highlighted]:bg-muted lg:min-h-8";
  return (
    <Menu.Root dir={dir}>
      <Menu.Trigger aria-label={t("user")} className="grid size-11 place-items-center rounded-full lg:size-8">
        <span className="grid size-8 place-items-center rounded-full border border-border bg-muted text-xs font-medium">{initials(user.name)}</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={6} className="z-50 w-56 rounded-[14px] border border-border bg-card p-1.5 text-sm shadow-lg">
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
  const item = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 data-[selected=true]:bg-muted lg:min-h-9";
  const heading = "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-4 top-[15vh] z-50 mx-auto max-w-lg overflow-hidden rounded-[14px] border border-border bg-card shadow-2xl">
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
