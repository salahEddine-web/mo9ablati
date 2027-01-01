"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Badge, Scene, ScoreRing } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Star, type StarState } from "./star";
import { Words } from "./words";

/** Scénario : une réponse vague, un conseil, une meilleure réponse. Durée de chaque étape en ms. */
const STEPS: { star: StarState; label: "thinking" | "speaking" | "listening"; time: number }[] = [
  { star: "thinking", label: "thinking", time: 1300 },
  { star: "speaking", label: "speaking", time: 2900 },
  { star: "listening", label: "listening", time: 2600 },
  { star: "thinking", label: "thinking", time: 4400 },
  { star: "listening", label: "listening", time: 4200 },
  { star: "idle", label: "thinking", time: 0 },
];
const END = STEPS.length - 1;

export function Demo() {
  const t = useTranslations("demo");
  const room = useTranslations("room");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Démarre à l'écran, une seule fois. En mouvement réduit, montre directement la fin.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) setStep(END);
      else setPlaying(true);
    }, { threshold: 0.4 });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || step === END) return;
    const timer = setTimeout(() => setStep(step + 1), STEPS[step]!.time);
    return () => clearTimeout(timer);
  }, [playing, step]);

  const ended = step === END;
  const second = step > 3;
  const scored = step === 3 || ended;
  const Icon = ended ? RotateCcw : playing ? Pause : Play;
  return (
    <div ref={ref}>
      <p className="sr-only">{t("label")} : {t("question")} {t("first")} {t("advice")} {t("second")} {t("praise")}</p>
      <Scene className="rounded-[28px] shadow-[0_30px_80px_-30px_color-mix(in_srgb,var(--ink)_70%,transparent)]">
        <div aria-hidden className="flex h-[31rem] flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <Star state={STEPS[step]!.star} className="size-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <Badge className="mb-1 border-white/15 bg-white/8">{t("label")}</Badge>
              <p className="text-ink-muted">{ended ? t("praise") : room(STEPS[step]!.label)}</p>
            </div>
          </div>
          <p className="min-h-16 font-display text-xl font-semibold leading-snug sm:text-[1.375rem]" dir="auto">{step > 0 && <Words text={t("question")} paced />}</p>
          <div className="min-h-32">
            {step > 1 && (
              <div key={String(second)} className="rise ms-6 rounded-2xl rounded-se-md bg-white/10 p-3.5" dir="auto">
                <p className="mb-1 text-xs text-ink-muted">{t("you")}</p>
                <p className="text-[0.9375rem] leading-relaxed"><Words text={t(second ? "second" : "first")} paced /></p>
              </div>
            )}
          </div>
          <div className="mt-auto min-h-28">
            {scored && (
              <div key={step} className="pop flex items-center gap-4 rounded-2xl border border-white/12 bg-white/6 p-3">
                <ScoreRing score={ended ? 86 : 42} label={t("score")} className="size-22" />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-ink-muted">{t("score")}</p>
                  <p className="font-medium" dir="auto">{t(ended ? "praise" : "advice")}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 border-t border-white/10 px-5 py-3">
          <div className="flex flex-1 gap-1.5" aria-hidden>{STEPS.map((_, i) => <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", i <= step ? "bg-primary" : "bg-white/15")} />)}</div>
          <button type="button" className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-white/10 lg:min-h-9" onClick={() => { if (ended) setStep(0); setPlaying(ended || !playing); }}>
            <Icon className="size-4" aria-hidden />{t(ended ? "replay" : playing ? "pause" : "play")}
          </button>
        </div>
      </Scene>
    </div>
  );
}
