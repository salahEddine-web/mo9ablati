import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-3xl border border-border bg-card p-4 shadow-[0_8px_30px_-18px_rgba(5,60,40,0.35)] sm:p-6", className)} {...props} />;
}
export function Title({ className, ...props }: ComponentProps<"h1">) {
  return <h1 className={cn("text-2xl font-bold sm:text-3xl", className)} {...props} />;
}
export function Subtitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("mb-3 flex items-center gap-2 text-lg font-semibold before:size-2 before:shrink-0 before:rotate-45 before:bg-accent", className)} {...props} />;
}
export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground", className)} {...props} />;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">{children}</p>;
}

export function Hero({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="zellige flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-8">
      <div className="max-w-xl space-y-2">
        <Title dir="auto">{title}</Title>
        {subtitle && <p className="text-white/85">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function ScoreRing({ score, label }: { score: number; label: string }) {
  return (
    <div role="img" aria-label={`${label} : ${score}/100`} dir="ltr" className="relative grid size-36 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--muted)" strokeWidth="12" />
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} />
      </svg>
      <p aria-hidden className="text-4xl font-extrabold text-primary">{score}<span className="text-sm text-muted-foreground">/100</span></p>
    </div>
  );
}
