"use client";

import { useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { startTransition, useActionState, type ReactNode } from "react";
import { Button, type buttonVariants } from "@/components/ui/button";
import type { State } from "@/app/actions/run";
import type { VariantProps } from "class-variance-authority";

type Props = {
  action: (state: State, data: FormData) => Promise<State>;
  submit: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  className?: string;
  children?: ReactNode;
};

/** Formulaire avec état d'envoi et message d'erreur traduit. */
export function ActionForm({ action, submit, variant, className, children }: Props) {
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
      {state.error && <p role="alert" className="text-sm font-medium text-danger">{t(`error.${state.error}`)}</p>}
      {state.ok && <p role="status" className="text-sm text-success">{t("common.saved")}</p>}
      {state.error === "updated" ? (
        <Button type="button" className="justify-self-start" onClick={() => window.location.reload()}>{t("common.reload")}</Button>
      ) : (
        <Button type="submit" className="justify-self-start" variant={variant} disabled={pending}>{pending ? t("common.loading") : submit}</Button>
      )}
    </form>
  );
}
