"use client";

import { Dumbbell, LayoutDashboard, Mic, SearchX, Settings, Shield, UserRound } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const ICONS = { dashboard: LayoutDashboard, new: Mic, practice: Dumbbell, refusal: SearchX, profile: UserRound, account: Settings, admin: Shield };

export function NavLinks({ items }: { items: { href: string; icon: keyof typeof ICONS; label: string }[] }) {
  const pathname = usePathname();
  return (
    <ul className="flex gap-2 lg:flex-col">
      {items.map(({ href, icon, label }) => {
        const Icon = ICONS[icon];
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-h-11 items-center gap-3 whitespace-nowrap rounded-2xl px-4 text-sm font-semibold transition", active ? "zellige shadow-md" : "border border-border bg-card hover:bg-muted lg:border-transparent lg:bg-transparent")}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
