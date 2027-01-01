"use client";

import { ChevronDown, Mic, Pause, Play, SendHorizontal, Square, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishInterview, pauseInterview, saveDraft } from "@/app/actions/user";
import { Button } from "@/components/ui/button";
import { Badge, Scene, Title } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { useRouter } from "@/i18n/routing";
import type { Language } from "@/lib/options";
import { cn } from "@/lib/utils";
import { CameraControl, CameraView, useCamera } from "./camera";
import { Star, type StarState } from "./star";
import { useVoice } from "./voice";
import { Words } from "./words";

type Props = {
  id: string;
  role: string;
  language: Language;
  voiceMode: boolean;
  paused: boolean;
  completed: boolean;
  planned: number;
  elapsed: number;
  draft: string;
  questions: { id: string; text: string; isFollowUp: boolean; answer: string | null }[];
};

const clock = (s: number) => {
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(s / 3600);
  return `${hours ? `${hours}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};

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

  function togglePause() {
    voice.stop();
    camera.stop();
    startTransition(() => pauseInterview(id, !paused));
  }

  const steps = questions.filter((q) => !q.isFollowUp && q.answer !== null).length;
  const live = !paused && !completed;
  const star: StarState = paused ? "still" : completed ? "idle" : voice.listening ? "listening" : voice.speaking ? "speaking" : open ? "idle" : streamed ? "speaking" : "thinking";
  const status = voice.listening ? "listening" : voice.speaking ? "speaking" : open ? "yourTurn" : streamed ? "speaking" : "thinking";
  const text = open?.text ?? streamed;

  return (
    // Sur téléphone la scène occupe tout l'écran ; sur ordinateur elle garde ses marges.
    <Scene className="flex flex-1 flex-col max-lg:-m-4 max-lg:rounded-none sm:max-lg:-m-5">
      <div className="space-y-3 border-b border-white/10 p-4 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <Title className="truncate text-nowrap text-base" dir="auto">{props.role}</Title>
            <p className="text-sm text-ink-muted">{t("room.progress", { current: Math.min(current, planned), total: planned })}</p>
          </div>
          <time className="text-sm tabular-nums text-ink-muted" dir="ltr">{clock(elapsed)}</time>
          {live && (
            <Button variant="outline" aria-label={t("room.pause")} className="max-sm:w-11 max-sm:px-0" disabled={pending || busy} onClick={togglePause}>
              <Pause className="size-4" aria-hidden /><span className="max-sm:hidden">{t("room.pause")}</span>
            </Button>
          )}
        </div>
        <div className="flex gap-1.5" role="progressbar" aria-label={t("dash.colProgress")} aria-valuemin={0} aria-valuemax={planned} aria-valuenow={steps}>
          {Array.from({ length: planned }, (_, i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-700", i < steps ? "bg-primary" : i === steps && live ? "bg-primary/45" : "bg-white/12")} />)}
        </div>
      </div>

      {answered.length > 0 && (
        <details className="border-b border-white/10 px-4 lg:px-6">
          <summary className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-ink-muted">{t("dash.history")} ({answered.length})<ChevronDown className="turn size-4" aria-hidden /></summary>
          <ul className="space-y-4 pb-4">
            {answered.map((q) => (
              <li key={q.id} dir="auto" className="space-y-1">
                <p className="font-medium">{q.text}</p>
                <p className="whitespace-pre-wrap border-s-2 border-primary/50 ps-3 text-ink-muted">{q.answer}</p>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-5 px-4 py-6 sm:px-6">
        <div className={cn("flex items-center gap-4", !live && "flex-col text-center")}>
          <Star state={star} className={cn("shrink-0", live ? "size-18 sm:size-24" : "size-28")} />
          <div className="min-w-0 flex-1">
            {live ? (
              <>
                <p className="text-base font-medium">{t(`room.${status}`)}</p>
                {open?.isFollowUp && <Badge tone="warning" className="mt-1.5">{t("room.followUp")}</Badge>}
              </>
            ) : (
              <p className="font-display text-xl font-semibold">{t(paused ? "room.paused" : "room.finished")}</p>
            )}
          </div>
          {live && <CameraView camera={camera} />}
        </div>

        {paused && <Button size="lg" className="pop mx-auto" disabled={pending} onClick={togglePause}><Play className="size-5" aria-hidden />{t("room.resume")}</Button>}
        {completed && <Button size="lg" className="pop mx-auto" onClick={() => router.push(`/rapports/${id}`)}>{t("dash.report")}</Button>}

        {live && (
          <>
            <div aria-live="polite" aria-busy={busy} className="min-h-20">
              <p className="font-display text-[1.375rem] font-semibold leading-snug text-pretty sm:text-[1.75rem]" dir="auto"><Words text={text} /></p>
            </div>
            {voiceMode && open && (
              <Button variant="ghost" className="-ms-2 self-start text-primary" onClick={() => void voice.speak(open.text, { interviewId: id, questionId: open.id })}><Volume2 className="size-4.5" aria-hidden />{t("voice.listen")}</Button>
            )}
            {voiceMode && voice.noVoice && <p role="status" className="rounded-xl bg-warning p-3 text-sm text-warning-foreground">{t("voice.noVoice")}</p>}
            {error && (
              <div role="alert" className="rise flex flex-wrap items-center gap-3 rounded-2xl bg-danger/10 p-3 text-danger">
                <p className="min-w-48 flex-1">{t(`error.${error}`)}</p>
                <Button variant="outline" onClick={() => { setError(null); router.refresh(); }}>{t("common.retry")}</Button>
              </div>
            )}
            {open && <CameraControl camera={camera} />}
          </>
        )}
        {!completed && answered.length > 0 && (
          <Button variant="ghost" className={cn("text-ink-muted", live ? "-ms-4 self-start" : "mx-auto")} disabled={pending || busy} onClick={() => startTransition(() => finishInterview(id))}>{t("room.finish")}</Button>
        )}
      </div>

      {/* Réponse : toujours sous le pouce. */}
      {live && open && (
        <div className="rise sticky bottom-0 z-10 border-t border-white/10 bg-ink/90 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur-lg sm:px-6">
          <div className="mx-auto max-w-3xl space-y-2">
            {voiceMode && <p role={voice.supported ? undefined : "status"} className="text-xs text-ink-muted">{t(voice.supported ? "voice.consent" : "voice.unsupported")}</p>}
            <div className={cn("rounded-3xl border bg-ink-soft p-2 transition-[border-color,box-shadow] duration-300 focus-within:border-primary focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_18%,transparent)]", voice.listening ? "border-star" : "border-white/15")}>
              <Textarea aria-label={t("room.answer")} placeholder={t("room.answer")} value={answer} maxLength={6000} rows={2} onChange={(e) => setAnswer(e.target.value)} className="field-sizing-content max-h-[36svh] min-h-16 resize-none border-0 bg-transparent px-3 focus:shadow-none lg:min-h-20 lg:text-base" />
              <div className="flex items-center gap-2">
                {voiceMode && voice.supported && (
                  <Button variant="outline" aria-pressed={voice.listening} className={cn("rounded-full", voice.listening && "border-star bg-star text-[#2b1d00] hover:bg-star/90")} onClick={voice.listening ? voice.stop : voice.start}>
                    {voice.listening ? <Square className="size-4 fill-current" aria-hidden /> : <Mic className="size-4.5" aria-hidden />}
                    {voice.listening ? t("voice.stop") : t("voice.record")}
                  </Button>
                )}
                <span className={cn("flex h-5 items-center gap-0.5", !voice.listening && "invisible")} aria-hidden>
                  {[60, 100, 45, 80, 55].map((h, i) => <span key={i} className="w-1 rounded-full bg-star" style={{ height: `${h}%`, animation: `wave ${0.5 + i * 0.09}s ease-in-out infinite` }} />)}
                </span>
                <Button className="ms-auto rounded-full" onClick={submit} disabled={busy || !answer.trim()}>{t("room.submit")}<SendHorizontal className="size-4 rtl:rotate-180" aria-hidden /></Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Scene>
  );
}
