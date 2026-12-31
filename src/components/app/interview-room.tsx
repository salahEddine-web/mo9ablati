"use client";

import { Mic } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishInterview, pauseInterview, saveDraft } from "@/app/actions/user";
import { Button } from "@/components/ui/button";
import { Badge, Card, Empty } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { useRouter } from "@/i18n/routing";
import type { Language } from "@/lib/options";
import { CameraPanel, useCamera } from "./camera";
import { useVoice } from "./voice";

type Props = {
  id: string;
  language: Language;
  voiceMode: boolean;
  paused: boolean;
  completed: boolean;
  planned: number;
  elapsed: number;
  draft: string;
  questions: { id: string; text: string; isFollowUp: boolean; answer: string | null }[];
};

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function InterviewRoom(props: Props) {
  const { id, language, voiceMode, paused, completed, planned, questions } = props;
  const t = useTranslations();
  const router = useRouter();
  const last = questions.at(-1);
  const waiting = !completed && !paused && (!last || last.answer !== null);
  const draftKey = `draft:${id}:${last?.id}`;

  const [answer, setAnswer] = useState(last && last.answer === null ? props.draft : "");
  const [streamed, setStreamed] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usedVoice, setUsedVoice] = useState(false);
  const [elapsed, setElapsed] = useState(props.elapsed);
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  const spoken = useRef<string | null>(null);

  const voice = useVoice(language, (text) => {
    setUsedVoice(true);
    setAnswer((a) => `${a} ${text}`.trim());
  });

  const camera = useCamera(!paused && !completed && last?.answer === null);
  const stopCamera = camera.stop;
  useEffect(() => {
    if (completed) stopCamera();
  }, [completed, stopCamera]);

  // Durée de la réponse et temps de parole, pour les statistiques du rapport.
  const openedAt = useRef(0);
  const speaking = useRef(0);
  const listeningSince = useRef<number | null>(null);
  useEffect(() => {
    openedAt.current = Date.now();
    speaking.current = 0;
  }, [last?.id]);
  useEffect(() => {
    if (!voice.listening) return;
    const from = (listeningSince.current = Date.now());
    return () => {
      speaking.current += Date.now() - from;
      listeningSince.current = null;
    };
  }, [voice.listening]);

  const send = useCallback(
    async (body: object) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      setError(null);
      setStreamed("");
      try {
        const response = await fetch(`/api/interviews/${id}/next`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!response.ok || !response.body) throw new Error(((await response.json()) as { error?: string }).error ?? "generic");
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop()!;
          for (const line of lines) {
            const event = JSON.parse(line) as { type: string; text?: string; code?: string };
            if (event.type === "delta") setStreamed((s) => s + event.text);
            if (event.type === "error") throw new Error(event.code);
          }
        }
        localStorage.removeItem(draftKey);
      } catch (e) {
        const code = e instanceof Error ? e.message : "generic";
        setError(t.has(`error.${code}`) ? code : "generic");
      } finally {
        inFlight.current = false;
        setBusy(false);
        router.refresh();
      }
    },
    [id, draftKey, router, t],
  );

  // Première question, ou reprise après un rechargement.
  useEffect(() => {
    if (waiting && !error) void Promise.resolve().then(() => send({}));
  }, [waiting, error, send]);

  // Nouvelle question : brouillon local, puis lecture à voix haute.
  useEffect(() => {
    if (!last || last.answer !== null) return;
    const saved = localStorage.getItem(`draft:${id}:${last.id}`);
    void Promise.resolve().then(() => {
      setStreamed("");
      setAnswer((current) => saved ?? current);
    });
    if (voiceMode && spoken.current !== last.id) {
      spoken.current = last.id;
      void voice.speak(last.text, { interviewId: id, questionId: last.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniquement quand la question change
  }, [last?.id]);

  // Sauvegarde automatique du brouillon.
  useEffect(() => {
    if (!last || last.answer !== null || !answer) return;
    localStorage.setItem(draftKey, answer);
    const timer = setTimeout(() => void saveDraft(id, answer), 1500);
    return () => clearTimeout(timer);
  }, [answer, draftKey, id, last]);

  useEffect(() => {
    if (paused || completed) return;
    const startedAt = Date.now() - props.elapsed * 1000;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [paused, completed, props.elapsed]);

  const current = Math.max(1, questions.filter((q) => !q.isFollowUp).length);
  const open = last && last.answer === null ? last : null;
  const answered = questions.filter((q) => q.answer !== null);

  function submit() {
    if (!open || !answer.trim()) return;
    voice.stop();
    const spoken = speaking.current + (listeningSince.current ? Date.now() - listeningSince.current : 0);
    const metrics = {
      seconds: Math.round((Date.now() - openedAt.current) / 1000),
      speakingSeconds: usedVoice ? Math.round(spoken / 1000) : undefined,
      camera: camera.take(),
    };
    const body = { answer, questionId: open.id, viaVoice: usedVoice, metrics };
    setAnswer("");
    setUsedVoice(false);
    void send(body);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{t("room.progress", { current: Math.min(current, planned), total: planned })}</p>
        <div className="flex items-center gap-2">
          <time className="tabular-nums" dir="ltr">{clock(elapsed)}</time>
          {!completed && (
            <Button variant="outline" disabled={pending || busy} onClick={() => { voice.stop(); camera.stop(); startTransition(() => pauseInterview(id, !paused)); }}>
              {paused ? t("room.resume") : t("room.pause")}
            </Button>
          )}
        </div>
      </div>
      <progress className="w-full" max={planned} value={questions.filter((q) => !q.isFollowUp && q.answer !== null).length} />

      {answered.length > 0 && (
        <details className="rounded-xl border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">{t("dash.history")} ({answered.length})</summary>
          <ul className="mt-3 space-y-3">
            {answered.map((q) => (
              <li key={q.id} dir="auto">
                <p className="font-medium">{q.text}</p>
                <p className="whitespace-pre-wrap text-muted-foreground">{q.answer}</p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {paused ? (
        <Empty>{t("room.paused")}</Empty>
      ) : completed ? (
        <Card className="space-y-3">
          <p>{t("room.finished")}</p>
          <Button onClick={() => router.push(`/rapports/${id}`)}>{t("dash.report")}</Button>
        </Card>
      ) : (
        <div className="gap-4 space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:space-y-0">
          <div className="min-w-0 space-y-4">
          <div className="flex items-start gap-3">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Mic className="size-5" /></span>
          <Card aria-live="polite" aria-busy={busy} className="min-w-0 flex-1 rounded-ss-md">
            {open?.isFollowUp && <Badge className="mb-2">{t("room.followUp")}</Badge>}
            <p className="text-lg font-medium" dir="auto">{open?.text ?? (streamed || t("room.thinking"))}</p>
            {voiceMode && open && (
              <Button variant="ghost" className="mt-2" onClick={() => void voice.speak(open.text, { interviewId: id, questionId: open.id })}>{t("voice.listen")}</Button>
            )}
          </Card>
          </div>
          {voiceMode && voice.noVoice && (
            <p role="status" className="rounded-[10px] bg-warning p-3 text-sm text-warning-foreground">{t("voice.noVoice")}</p>
          )}
          {error && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-danger">
              <p>{t(`error.${error}`)}</p>
              <Button variant="outline" onClick={() => { setError(null); router.refresh(); }}>{t("common.retry")}</Button>
            </div>
          )}
          {open && (
            <div className="space-y-3">
              {voiceMode && (
                <div className="space-y-2">
                  {voice.supported ? (
                    <>
                      <p className="text-xs text-muted-foreground">{t("voice.consent")}</p>
                      <Button variant="outline" aria-pressed={voice.listening} onClick={voice.listening ? voice.stop : voice.start}>
                        {voice.listening ? t("voice.stop") : t("voice.record")}
                      </Button>
                    </>
                  ) : (
                    <p role="status" className="text-sm">{t("voice.unsupported")}</p>
                  )}
                </div>
              )}
              <Textarea aria-label={t("room.answer")} placeholder={t("room.answer")} value={answer} maxLength={6000} rows={6} onChange={(e) => setAnswer(e.target.value)} />
              <Button onClick={submit} disabled={busy || !answer.trim()}>{t("room.submit")}</Button>
            </div>
          )}
          </div>
          <CameraPanel camera={camera} />
        </div>
      )}
      {!completed && answered.length > 0 && (
        <Button variant="ghost" disabled={pending || busy} onClick={() => startTransition(() => finishInterview(id))}>{t("room.finish")}</Button>
      )}
    </div>
  );
}
