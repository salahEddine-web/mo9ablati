"use client";

import { useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations();
  const outdated = isOutdated(error); // page ouverte avant un déploiement
  return (
    <div role="alert" className="space-y-4 text-center">
      <p>{t(outdated ? "error.updated" : "error.generic")}</p>
      <Button onClick={outdated ? () => window.location.reload() : reset}>{t(outdated ? "common.reload" : "common.retry")}</Button>
    </div>
  );
}
