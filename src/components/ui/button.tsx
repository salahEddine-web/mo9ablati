import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0",
        accent: "bg-accent text-accent-foreground shadow-md hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
        outline: "border border-border bg-card text-foreground hover:bg-muted",
        ghost: "hover:bg-muted",
        danger: "border border-danger text-danger hover:bg-muted",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Button({ className, variant, asChild, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant }), className)} {...props} />;
}
