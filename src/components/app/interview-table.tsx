"use client";

import { ChevronLeft, ChevronRight, Search, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Subtitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { Link } from "@/i18n/routing";

export type InterviewRow = { id: string; role: string; type: string; date: string; score: number | null; answered: number; planned: number; completed: boolean };
const PAGE = 6;

export function InterviewTable({ rows }: { rows: InterviewRow[] }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(0);
  const found = rows.filter((r) => r.role.toLowerCase().includes(query.trim().toLowerCase()) && (!state || (state === "done") === r.completed));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const cell = "border-t border-border px-4 py-3";
  return (
    <section id="entretiens" className="@container flex min-w-0 scroll-mt-16 flex-col overflow-hidden rounded-[14px] border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 p-4">
        <Subtitle className="me-auto">{t("dash.interviews")}</Subtitle>
        <div className="relative min-w-40 flex-1 sm:max-w-56">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" className="ps-8" aria-label={t("dash.find")} placeholder={t("dash.find")} value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        </div>
        <Select className="w-auto" aria-label={t("dash.filter")} value={state} onChange={(e) => { setState(e.target.value); setPage(0); }}>
          <option value="">{t("common.all")}</option>
          <option value="open">{t("dash.IN_PROGRESS")}</option>
          <option value="done">{t("dash.COMPLETED")}</option>
        </Select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-start">
          <thead className="bg-muted/60 text-xs text-muted-foreground">
            <tr className="[&>th]:border-t [&>th]:border-border [&>th]:px-4 [&>th]:py-2.5 [&>th]:text-start [&>th]:font-medium">
              <th>{t("dash.colRole")}</th>
              <th className="hidden @3xl:table-cell">{t("dash.colType")}</th>
              <th className="hidden @md:table-cell">{t("dash.colDate")}</th>
              <th>{t("dash.colScore")}</th>
              <th className="hidden @2xl:table-cell">{t("dash.colProgress")}</th>
              <th><span className="sr-only">{t("dash.report")}</span></th>
            </tr>
          </thead>
          <tbody>
            {found.slice(page * PAGE, (page + 1) * PAGE).map((r) => {
              const done = Math.min(100, Math.round((r.answered / r.planned) * 100));
              return (
                <tr key={r.id}>
                  <td className={`${cell} w-full max-w-0 truncate font-medium`} title={r.role}><bdi>{r.role}</bdi></td>
                  <td className={`${cell} hidden text-muted-foreground @3xl:table-cell`}>{r.type}</td>
                  <td className={`${cell} hidden text-muted-foreground @md:table-cell`}>{r.date}</td>
                  <td className={cell}>
                    {r.score === null ? <span className="text-muted-foreground">—</span> : <span className="inline-flex items-center gap-1.5 font-medium"><Star className="size-4 fill-star text-star" aria-hidden />{r.score}</span>}
                  </td>
                  <td className={`${cell} hidden @2xl:table-cell`}>
                    {r.completed ? (
                      <span className="text-muted-foreground">{t("dash.done")}</span>
                    ) : (
                      <span className="flex items-center gap-2 text-xs text-muted-foreground"><progress className="w-20" max={100} value={done} aria-label={t("dash.colProgress")} />{done}%</span>
                    )}
                  </td>
                  <td className={`${cell} text-end`}>
                    <Button asChild variant="outline" className="lg:min-h-8">
                      {r.completed ? <Link href={`/rapports/${r.id}`}>{t("dash.report")}</Link> : <Link href={`/entretiens/${r.id}`}>{t("dash.resume")}</Link>}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {found.length === 0 && <p className="border-t border-border p-8 text-center text-muted-foreground">{t(rows.length ? "nav.noResult" : "common.empty")}</p>}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border px-4 py-2 text-muted-foreground">
        <p role="status">{t("dash.count", { n: found.length })}</p>
        <div className="flex gap-1">
          <Button variant="outline" className="w-11 px-0 lg:min-h-8 lg:w-8" aria-label={t("dash.previous")} disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /></Button>
          <Button variant="outline" className="w-11 px-0 lg:min-h-8 lg:w-8" aria-label={t("dash.nextPage")} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}><ChevronRight className="size-4 rtl:rotate-180" aria-hidden /></Button>
        </div>
      </div>
    </section>
  );
}
