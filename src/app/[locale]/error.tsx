"use client";

import { useTranslations } from "next-intl";
import { unstable_isUnrecognizedActionError as isOutdated } from "next/navigation";
import { Star } from "@/components/app/star";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations();
  const outdated = isOutdated(error); // page ouverte avant un déploiement
  return (
    <div role="alert" className="m-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
      <Star state="still" className="size-20" />
      <p className="text-base">{t(outdated ? "error.updated" : "error.generic")}</p>
      <Button onClick={outdated ? () => window.location.reload() : reset}>{t(outdated ? "common.reload" : "common.retry")}</Button>
    </div>
  );
}
