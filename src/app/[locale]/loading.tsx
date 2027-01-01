import { useTranslations } from "next-intl";
import { SpinningLogo } from "@/components/app/star";

export default function Loading() {
  const t = useTranslations("common");
  return (
    <div role="status" className="loader flex min-h-[65svh] flex-1 flex-col items-center justify-center text-center">
      <SpinningLogo className="size-20 sm:size-24" />
      <p className="mt-9 font-display text-2xl font-semibold tracking-tight sm:text-3xl" dir="ltr">Mo9ablati</p>
      <span className="loader-bar mt-4 h-1 w-32 overflow-hidden rounded-full bg-muted" aria-hidden />
      <p className="mt-3 text-muted-foreground">{t("loading")}</p>
    </div>
  );
}
