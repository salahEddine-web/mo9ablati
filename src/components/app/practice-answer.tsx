"use client";

import { Mic, Square } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { State } from "@/app/actions/run";
import { answerPractice } from "@/app/actions/user";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import type { Language } from "@/lib/options";
import { ActionForm } from "./action-form";
import { useVoice } from "./voice";

type Props = { interviewId: string; language: Language; /** Numéro de l'essai à écrire. */ attempt: number; initial: string };

export function PracticeAnswer({ interviewId, language, attempt, initial }: Props) {
  const t = useTranslations();
  const [value, setValue] = useState(initial);
  const [usedVoice, setUsedVoice] = useState(false);
  const voice = useVoice(language, (text) => {
    setUsedVoice(true);
    setValue((v) => `${v} ${text}`.trim());
  });

  // Brouillon sur l'appareil, gardé jusqu'à la correction par l'IA.
  const draftKey = `draft:${interviewId}:${attempt}`;
  useEffect(() => {
    const saved = localStorage.getItem(draftKey);
    if (saved) void Promise.resolve().then(() => setValue(saved));
  }, [draftKey]);
  useEffect(() => {
    if (value !== initial) localStorage.setItem(draftKey, value);
  }, [draftKey, initial, value]);
  async function send(previous: State, data: FormData) {
    const state = await answerPractice(previous, data);
    if (state.ok) localStorage.removeItem(draftKey);
    return state;
  }

  return (
    <ActionForm action={send} submit={t("common.send")} sticky>
      <input type="hidden" name="interviewId" value={interviewId} />
      <input type="hidden" name="viaVoice" value={String(usedVoice)} />
      {voice.supported && (
        <div>
          <p className="mb-2 text-xs text-muted-foreground">{t("voice.consent")}</p>
          <Button type="button" variant="outline" aria-pressed={voice.listening} onClick={voice.listening ? voice.stop : voice.start}>
            {voice.listening ? <Square className="size-4 fill-star text-star" aria-hidden /> : <Mic className="size-4.5" aria-hidden />}
            {voice.listening ? t("voice.stop") : t("voice.record")}
          </Button>
        </div>
      )}
      <Textarea name="answer" required maxLength={6000} rows={6} className="field-sizing-content min-h-36" aria-label={t("room.answer")} value={value} onChange={(e) => setValue(e.target.value)} />
    </ActionForm>
  );
}
