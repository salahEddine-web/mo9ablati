"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRouter } from "@/i18n/routing";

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
    <Card className="space-y-3 text-center" aria-live="polite">
      {error ? (
        <>
          <p role="alert" className="text-danger">{t(`error.${error}`)}</p>
          <Button onClick={() => void generate()}>{t("common.retry")}</Button>
        </>
      ) : (
        <p className="animate-pulse">{t("report.generating")}</p>
      )}
    </Card>
  );
}
