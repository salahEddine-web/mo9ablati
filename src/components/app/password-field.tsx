"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/field";

export function PasswordField({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<"input">) {
  const t = useTranslations("auth");
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {/* Le bouton suit le champ, toujours écrit de gauche à droite. */}
      <div className="relative" dir="ltr">
        <Input id={id} type={shown ? "text" : "password"} aria-describedby={hint ? `${id}-hint` : undefined} className="pe-24" {...props} />
        <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)} className="absolute inset-y-0 end-1 cursor-pointer rounded-lg px-3 text-xs font-medium text-primary">{t(shown ? "hide" : "show")}</button>
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
