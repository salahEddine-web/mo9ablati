import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6", className)} {...props} />;
}
export function Title({ className, ...props }: ComponentProps<"h1">) {
  return <h1 className={cn("text-2xl font-bold sm:text-3xl", className)} {...props} />;
}
export function Subtitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("mb-3 text-lg font-semibold", className)} {...props} />;
}
export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground", className)} {...props} />;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">{children}</p>;
}
