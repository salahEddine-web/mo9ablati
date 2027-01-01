"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { startTransition, useActionState, type ReactNode } from "react";
import { Button, type buttonVariants } from "@/components/ui/button";
import type { State } from "@/app/actions/run";
import { cn } from "@/lib/utils";
import { Star } from "./star";
import type { VariantProps } from "class-variance-authority";

type Props = {
  action: (state: State, data: FormData) => Promise<State>;
  submit: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  className?: string;
  /** Bouton large, sur toute la largeur. */
  wide?: boolean;
  /** Sur téléphone, le bouton reste visible au-dessus de la barre d'onglets. */
  sticky?: boolean;
  children?: ReactNode;
};

/** Formulaire avec état d'envoi et message d'erreur traduit. */
export function ActionForm({ action, submit, variant, className, wide, sticky, children }: Props) {
  const t = useTranslations();
  const [state, run, pending] = useActionState(async (previous: State, data: FormData): Promise<State> => {
    try {
      return await action(previous, data);
    } catch (error) {
      // Page ouverte avant un déploiement : l'action n'existe plus. La saisie reste affichée.
      if (isOutdated(error)) return { error: "updated" };
      throw error;
    }
  }, {});
  return (
    <form
      action={run}
      // Évite la remise à zéro automatique des champs en cas d'erreur.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
      className={className ?? "space-y-4"}
    >
      {children}
      {state.error && <p role="alert" className="rise rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">{t(state.error === "ai" || state.error === "busy" ? `error.${state.error}Form` : `error.${state.error}`)}</p>}
      {state.ok && <p role="status" className="pop flex items-center gap-1.5 text-sm font-medium text-success"><Check className="size-4" aria-hidden />{t("common.saved")}</p>}
      {state.error === "updated" ? (
        <Button type="button" className="justify-self-start" onClick={() => window.location.reload()}>{t("common.reload")}</Button>
      ) : (
        <div className={cn("justify-self-stretch", sticky && "max-lg:sticky max-lg:bottom-[calc(var(--tabs)+1.75rem)] max-lg:z-10")}>
          <Button type="submit" className={cn(wide && "w-full", sticky && "max-lg:w-full max-lg:shadow-xl")} size={wide || sticky ? "lg" : "default"} variant={variant} disabled={pending} aria-busy={pending}>
            {pending && <Star state="thinking" className="size-4.5" />}{pending ? t("common.loading") : submit}
          </Button>
        </div>
      )}
    </form>
  );
}
