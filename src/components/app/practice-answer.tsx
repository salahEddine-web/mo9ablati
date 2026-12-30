"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { answerPractice } from "@/app/actions/user";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import type { Language } from "@/lib/options";
import { ActionForm } from "./action-form";
import { useVoice } from "./voice";

export function PracticeAnswer({ interviewId, language, initial }: { interviewId: string; language: Language; initial: string }) {
  const t = useTranslations();
  const [value, setValue] = useState(initial);
  const [usedVoice, setUsedVoice] = useState(false);
  const voice = useVoice(language, (text) => {
    setUsedVoice(true);
    setValue((v) => `${v} ${text}`.trim());
  });
  return (
    <ActionForm action={answerPractice} submit={t("common.send")}>
      <input type="hidden" name="interviewId" value={interviewId} />
      <input type="hidden" name="viaVoice" value={String(usedVoice)} />
      {voice.supported && (
        <div>
          <p className="mb-1 text-xs text-muted-foreground">{t("voice.consent")}</p>
          <Button type="button" variant="outline" aria-pressed={voice.listening} onClick={voice.listening ? voice.stop : voice.start}>
            {voice.listening ? t("voice.stop") : t("voice.record")}
          </Button>
        </div>
      )}
      <Textarea name="answer" required maxLength={6000} rows={7} aria-label={t("room.answer")} value={value} onChange={(e) => setValue(e.target.value)} />
    </ActionForm>
  );
}
