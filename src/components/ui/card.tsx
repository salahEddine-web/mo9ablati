import type { LucideIcon } from "lucide-react";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { Star } from "@/components/app/star";
import { cn } from "@/lib/utils";

/** Rang dans une entrée en cascade. */
export const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-[20px] border border-border bg-card p-4 shadow-lift sm:p-5", className)} {...props} />;
}

/** Scène : surface sombre à motif de zellige, dans les deux thèmes. */
export function Scene({ className, children, ...props }: ComponentProps<"section">) {
  return (
    <section className={cn("dark zellige min-w-0 overflow-clip rounded-[20px] bg-ink text-foreground print:border print:border-border", className)} {...props}>
      {children}
    </section>
  );
}

export function Title({ className, ...props }: ComponentProps<"h1">) {
  return <h1 className={cn("font-display text-2xl font-semibold tracking-tight text-balance", className)} {...props} />;
}
export function Subtitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("text-[0.9375rem] font-semibold", className)} {...props} />;
}

const TONES = { neutral: "border-border bg-muted", primary: "border-transparent bg-soft text-primary", success: "border-success/25 bg-success/10 text-success", warning: "border-transparent bg-warning text-warning-foreground", danger: "border-danger/25 bg-danger/10 text-danger" };
export type Tone = keyof typeof TONES;
export const DECISION_TONE: Record<string, Tone> = { RETENU: "success", A_REVOIR: "warning", REFUSE: "danger" };

export function Badge({ className, tone = "neutral", ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)} {...props} />;
}

export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground", className)}>
      <Star className="size-9 opacity-80" />
      <p>{children}</p>
    </div>
  );
}

/** En-tête d'une page : titre, phrase d'aide et actions. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pb-1">
      <div className="max-w-3xl space-y-1">
        <Title dir="auto">{title}</Title>
        {subtitle && <p className="text-muted-foreground" dir="auto">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** En-tête d'une carte : icône, titre, légende et action facultative. */
export function CardHeader({ title, hint, icon: Icon, children }: { title: string; hint?: string; icon?: LucideIcon; children?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-soft text-primary"><Icon className="size-4.5" aria-hidden /></span>}
        <div className="min-w-0">
          <Subtitle>{title}</Subtitle>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Nombre qui s'incrémente à l'apparition ; les lecteurs d'écran lisent la valeur finale. */
export function Count({ value }: { value: number }) {
  return <span className="count tabular-nums" style={{ "--to": value } as CSSProperties}><span className="sr-only">{value}</span></span>;
}

/** Barre de progression. */
export function Bar({ value, label, className, fill = "bg-primary", i = 0 }: { value: number; label?: string; className?: string; fill?: string; i?: number }) {
  return (
    <div {...(label ? { role: "progressbar", "aria-label": label, "aria-valuenow": Math.round(value), "aria-valuemin": 0, "aria-valuemax": 100 } : { "aria-hidden": true })} className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}>
      <div className={cn("bar-in h-full rounded-full transition-[width] duration-700 ease-out", fill)} style={{ width: `${value}%`, ...order(i) }} />
    </div>
  );
}

/** Barre de progression avec libellé et valeur. */
export function Meter({ label, value, text, i }: { label: string; value: number | null; text: string; i?: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{label}</span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{text}</span>
      </div>
      <Bar value={value ?? 0} label={label} i={i} />
    </div>
  );
}

/** Anneau de score : il se trace pendant que le nombre monte. */
export function ScoreRing({ score, label, className }: { score: number; label: string; className?: string }) {
  return (
    <div role="img" aria-label={`${label} : ${score}/100`} dir="ltr" className={cn("@container relative grid size-32 shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--muted)" strokeWidth="9" />
        {score > 0 && <circle className="draw" cx="60" cy="60" r="52" fill="none" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} />}
      </svg>
      <p aria-hidden className="text-center font-display text-[25cqi] font-semibold leading-none tracking-tight"><Count value={score} /><span className="mt-[0.3em] block text-[max(9.5cqi,0.6875rem)] font-normal leading-none tracking-normal text-muted-foreground">/100</span></p>
    </div>
  );
}

/** Petit score en ligne. */
export function MiniScore({ score }: { score: number | null }) {
  return (
    <span dir="ltr" className="relative grid size-10 shrink-0 place-items-center text-xs font-semibold tabular-nums">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="20" cy="20" r="17" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
        {score ? <circle className="draw" cx="20" cy="20" r="17" fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} /> : null}
      </svg>
      {score ?? "–"}
    </span>
  );
}
