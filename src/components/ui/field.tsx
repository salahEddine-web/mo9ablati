import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const control = "min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2 text-base text-foreground transition duration-200 placeholder:text-muted-foreground hover:border-primary/40 focus:border-primary focus:shadow-[0_0_0_4px_var(--soft)] focus:outline-hidden lg:min-h-10 lg:text-sm";

export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn(control, className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea dir="auto" rows={5} className={cn(control, "resize-y leading-relaxed", className)} {...p} />;
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select className={cn(control, "chevron cursor-pointer appearance-none pe-9", className)} {...p} />;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** Choix unique : le fond glisse vers l'option choisie. */
export function Choice({ label, name, options, initial }: { label: string; name: string; options: { value: string; label: string }[]; initial: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className={cn("slide gap-1 rounded-2xl bg-muted p-1 sm:flex", options.length === 4 ? "grid grid-cols-2" : "flex")}>
        <span className="slide-pill rounded-xl bg-primary shadow-lift" aria-hidden />
        {options.map((o) => (
          <label key={o.value} className="relative flex-auto cursor-pointer">
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === initial} className="peer sr-only" />
            <span className="slide-item flex min-h-11 items-center justify-center rounded-xl px-3 text-center text-sm font-medium text-muted-foreground transition-colors duration-300 hover:text-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary lg:min-h-9">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
