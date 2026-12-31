import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const control = "min-h-11 w-full rounded-[10px] border border-border bg-card px-3 py-1.5 text-base text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary lg:min-h-9 lg:text-sm";

export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn(control, className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea dir="auto" rows={5} className={cn(control, className)} {...p} />;
export const Select = ({ className, ...p }: ComponentProps<"select">) => <select className={cn(control, className)} {...p} />;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Choice({ label, name, options, initial }: { label: string; name: string; options: { value: string; label: string }[]; initial: string }) {
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="relative cursor-pointer">
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === initial} className="peer sr-only" />
            <span className="flex min-h-11 items-center rounded-[10px] border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted lg:min-h-9 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:hover:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
