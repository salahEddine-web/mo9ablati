import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// 44 px au doigt, plus compact à la souris.
export const buttonVariants = cva(
  "inline-flex min-h-11 cursor-pointer select-none items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 lg:min-h-9",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_8px_20px_-10px_var(--primary)] hover:bg-primary-hover",
        outline: "border border-border bg-card text-foreground hover:border-primary/40 hover:bg-soft",
        ghost: "hover:bg-muted",
        danger: "border border-danger/40 text-danger hover:bg-danger/10",
      },
      size: { default: "", lg: "min-h-13 rounded-2xl px-6 text-base lg:min-h-12", icon: "w-11 px-0 lg:w-9" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, asChild, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
