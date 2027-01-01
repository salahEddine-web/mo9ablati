"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Scene, Title } from "@/components/ui/card";
import { useRouter } from "@/i18n/routing";
import { Star } from "./star";

export function ReportGenerator({ id, status }: { id: string; status: "PENDING" | "FAILED" | null }) {
  const t = useTranslations();
  const router = useRouter();
  const [error, setError] = useState(status === "FAILED" ? "ai" : null);
  const started = useRef(false);

  const generate = useCallback(async () => {
    setError(null);
    const response = await fetch(`/api/interviews/${id}/report`, { method: "POST" }).catch(() => null);
    if (!response?.ok) {
      const code = response ? ((await response.json()) as { error?: string }).error : "generic";
      setError(code && t.has(`error.${code}`) ? code : "generic");
      return;
    }
    router.refresh();
  }, [id, router, t]);

  useEffect(() => {
    if (status === null && !started.current) {
      started.current = true;
      void Promise.resolve().then(generate);
    }
  }, [status, generate]);

  // Génération lancée ailleurs (autre onglet, rechargement) : on relit régulièrement.
  useEffect(() => {
    if (error) return;
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [error, router]);

  return (
    <Scene className="flex min-h-[60svh] flex-1 flex-col items-center justify-center gap-6 p-6 text-center" aria-live="polite">
      <Star state={error ? "still" : "thinking"} className="size-32" />
      {error ? (
        <>
          <p role="alert" className="max-w-md text-base text-danger">{t(`error.${error}`)}</p>
          <Button onClick={() => void generate()}>{t("common.retry")}</Button>
        </>
      ) : (
        <>
          <Title>{t("report.generating")}</Title>
          <p className="max-w-sm text-base text-ink-muted">{t("report.wait")}</p>
        </>
      )}
    </Scene>
  );
}
