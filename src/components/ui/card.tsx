import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-[14px] border border-border bg-card p-4", className)} {...props} />;
}
export function Title({ className, ...props }: ComponentProps<"h1">) {
  return <h1 className={cn("text-lg font-semibold tracking-tight", className)} {...props} />;
}
export function Subtitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("text-sm font-semibold", className)} {...props} />;
}
export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-medium", className)} {...props} />;
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[10px] border border-dashed border-border p-6 text-center text-muted-foreground">{children}</p>;
}

/** En-tête d'une page : titre, phrase d'aide et actions. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="max-w-3xl space-y-0.5">
        <Title dir="auto">{title}</Title>
        {subtitle && <p className="text-muted-foreground" dir="auto">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** En-tête d'une carte : titre, légende et action facultative. */
export function CardHeader({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <Subtitle>{title}</Subtitle>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** Barre de progression avec libellé et valeur. */
export function Meter({ label, value, text }: { label: string; value: number | null; text: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{text}</span>
      </div>
      <progress className="w-full" max={100} value={value ?? 0} aria-label={label} />
    </div>
  );
}

export function ScoreRing({ score, label }: { score: number; label: string }) {
  return (
    <div role="img" aria-label={`${label} : ${score}/100`} dir="ltr" className="relative grid size-32 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r="50" fill="none" stroke="var(--muted)" strokeWidth="14" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="var(--primary)" strokeWidth="14" pathLength="100" strokeDasharray={`${score} 100`} />
      </svg>
      <p aria-hidden className="text-2xl font-semibold tracking-tight">{score}<span className="text-xs font-normal text-muted-foreground">/100</span></p>
    </div>
  );
}
