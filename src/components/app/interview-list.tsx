"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bar, Empty, MiniScore, order, Subtitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { Link } from "@/i18n/routing";

export type InterviewRow = { id: string; role: string; type: string; date: string; score: number | null; answered: number; planned: number; completed: boolean };
const PAGE = 6;

export function InterviewList({ rows }: { rows: InterviewRow[] }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(0);
  const found = rows.filter((r) => r.role.toLowerCase().includes(query.trim().toLowerCase()) && (!state || (state === "done") === r.completed));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  return (
    <section id="entretiens" className="flex min-w-0 scroll-mt-20 flex-col rounded-[20px] border border-border bg-card p-4 shadow-lift sm:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Subtitle className="me-auto max-sm:w-full">{t("dash.interviews")}</Subtitle>
        <div className="relative min-w-36 flex-1 sm:max-w-56">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" className="ps-9" aria-label={t("dash.find")} placeholder={t("dash.find")} value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        </div>
        <Select className="w-auto" aria-label={t("dash.filter")} value={state} onChange={(e) => { setState(e.target.value); setPage(0); }}>
          <option value="">{t("common.all")}</option>
          <option value="open">{t("dash.IN_PROGRESS")}</option>
          <option value="done">{t("dash.COMPLETED")}</option>
        </Select>
      </div>
      <ul className="-mx-2" key={`${page}-${state}`}>
        {found.slice(page * PAGE, (page + 1) * PAGE).map((r, i) => (
          <li key={r.id} className="rise group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-muted/70" style={order(i)}>
            {r.completed ? <MiniScore score={r.score} /> : (
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft text-xs font-semibold tabular-nums text-primary" dir="ltr" title={t("dash.colProgress")}>{r.answered}/{r.planned}</span>
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-medium" title={r.role}><bdi>{r.role}</bdi></p>
              <p className="truncate text-xs text-muted-foreground">{r.type} · <bdi>{r.date}</bdi></p>
              {!r.completed && <Bar className="h-1 max-w-40" value={Math.min(100, (r.answered / r.planned) * 100)} label={t("dash.colProgress")} />}
            </div>
            <Button asChild variant="outline" className="shrink-0 px-3">
              {r.completed ? <Link href={`/rapports/${r.id}`}>{t("dash.report")}</Link> : <Link href={`/entretiens/${r.id}`}>{t("dash.resume")}</Link>}
            </Button>
          </li>
        ))}
      </ul>
      {found.length === 0 && <Empty>{t(rows.length ? "nav.noResult" : "common.empty")}</Empty>}
      <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-muted-foreground">
        <p role="status">{t("dash.count", { n: found.length })}</p>
        {pages > 1 && (
          <div className="flex gap-1">
            <Button variant="outline" size="icon" aria-label={t("dash.previous")} disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /></Button>
            <Button variant="outline" size="icon" aria-label={t("dash.nextPage")} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}><ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></Button>
          </div>
        )}
      </div>
    </section>
  );
}
