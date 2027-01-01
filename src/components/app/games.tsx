"use client";

import { ArrowLeft, ArrowRight, Check, Pause, Play, RotateCcw, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useEffect, useEffectEvent, useState, type PointerEvent, type ReactNode } from "react";
import { recordGame } from "@/app/actions/user";
import { Button } from "@/components/ui/button";
import { Badge, order, Scene, ScoreRing, Title } from "@/components/ui/card";
import { Choice } from "@/components/ui/field";
import { Link } from "@/i18n/routing";
import { bestStreak, deal, GAME_IDS, GAMES, gameScore, readingTime, storyPoints, type GameId, type Item, type Round } from "@/lib/games";
import { cn } from "@/lib/utils";
import { Burst, Logo, Star, type StarState } from "./star";

type RoundProps = { round: Round; index: number; timed: boolean; paused: boolean; onDone: (points: number) => void };

const ROUNDS = { eclair: Flash, precis: Precise, star: Order };

/** Place le lecteur d'écran et le clavier sur la nouvelle étape. */
const focusHere = (node: HTMLElement | null) => node?.focus({ preventScroll: true });

/** Compte à rebours en secondes, arrêté pendant une pause. */
function useCountdown(seconds: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(seconds);
  const tick = useEffectEvent(() => {
    setLeft(left - 1);
    if (left <= 1) onEnd();
  });
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => tick(), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return left;
}

function useKey(active: boolean, onKey: (key: string) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) onKey(event.key);
  });
  useEffect(() => {
    if (!active) return;
    const listen = (event: KeyboardEvent) => handle(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [active]);
}

export function GameRoom({ game, pool, best }: { game: GameId; pool: Item[]; best: number | null }) {
  const t = useTranslations("game");
  const room = useTranslations("room");
  const [timed, setTimed] = useState(true);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [points, setPoints] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [previous, setPrevious] = useState(best);
  const [unsaved, setUnsaved] = useState(false);

  const index = points.length;
  const round = rounds[index];
  const ended = rounds.length > 0 && !round;
  const streak = index - 1 - points.findLastIndex((p) => p < 1);
  const View = ROUNDS[game];

  // Quitter l'onglet met la partie en pause.
  useEffect(() => {
    if (!round) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round]);

  function start(withTimer: boolean) {
    if (ended) setPrevious(Math.max(previous ?? 0, gameScore(points)));
    setTimed(withTimer);
    setUnsaved(false);
    setPoints([]);
    setRounds(deal(pool, game));
  }

  function done(earned: number) {
    const all = [...points, earned];
    setPoints(all);
    if (all.length < rounds.length) return;
    startTransition(async () => {
      const result = await recordGame(game, gameScore(all)).catch(() => ({ error: "generic" }));
      setUnsaved(Boolean(result.error));
    });
  }

  return (
    <Scene className="flex flex-1 flex-col max-lg:-m-4 max-lg:rounded-none sm:max-lg:-m-5">
      <div className="space-y-3 border-b border-white/10 p-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon"><Link href="/entrainement" aria-label={t("quit")}><X className="size-4.5" aria-hidden /></Link></Button>
          <div className="min-w-0 flex-1">
            <Title className="truncate text-nowrap text-base">{t(game)}</Title>
            <p className="text-sm text-ink-muted">{round ? t("round", { n: index + 1, total: rounds.length }) : t(`${game}Goal`)}</p>
          </div>
          {round && streak > 1 && <Badge key={streak} className="pop border-transparent bg-star text-[#2b1d00]">{t("streak", { n: streak })}</Badge>}
          {round && !paused && <Button variant="outline" size="icon" aria-label={room("pause")} onClick={() => setPaused(true)}><Pause className="size-4" aria-hidden /></Button>}
        </div>
        {rounds.length > 0 && (
          <div className="flex gap-1.5" aria-hidden>
            {rounds.map((r, i) => <span key={r.text} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", i < index ? (points[i] === 1 ? "bg-success" : "bg-star") : i === index ? "bg-primary/60" : "bg-white/12")} />)}
          </div>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-6">
        {rounds.length === 0 && <Intro game={game} best={best} onStart={start} />}
        {round && paused && (
          <div className="flex flex-col items-center gap-5 text-center">
            <Star state="still" className="size-28" />
            <p role="status" className="font-display text-xl font-semibold">{t("paused")}</p>
            <Button ref={focusHere} size="lg" className="pop" onClick={() => setPaused(false)}><Play className="size-5" aria-hidden />{room("resume")}</Button>
          </div>
        )}
        {/* Gardée en place pendant la pause, mais cachée : la question ne se relit pas hors chrono. */}
        {round && <div key={index} hidden={paused} className="rise"><View round={round} index={index} timed={timed} paused={paused} onDone={done} /></div>}
        {ended && <End game={game} rounds={rounds} points={points} previous={previous} unsaved={unsaved} onAgain={() => start(timed)} />}
      </div>
    </Scene>
  );
}

function Intro({ game, best, onStart }: { game: GameId; best: number | null; onStart: (timed: boolean) => void }) {
  const t = useTranslations("game");
  return (
    <form
      className="mx-auto flex w-full max-w-md flex-col items-center gap-6 text-center"
      onSubmit={(event) => {
        event.preventDefault();
        onStart(new FormData(event.currentTarget).get("pace") !== "free");
      }}
    >
      <Star className="size-28" />
      <p className="rise font-display text-xl font-semibold leading-snug text-pretty" dir="auto">{t(`${game}Rule`)}</p>
      {GAMES[game].timed && (
        <div className="rise w-full text-start" style={order(1)}>
          <Choice label={t("pace")} name="pace" initial="timer" options={[{ value: "timer", label: t("timed") }, { value: "free", label: t("untimed") }]} />
        </div>
      )}
      <Button size="lg" className="rise w-full" style={order(2)}><Play className="size-5 rtl:rotate-180" aria-hidden />{t("play")}</Button>
      <p className="rise text-sm text-ink-muted" style={order(3)}>{best === null ? t("never") : t("best", { score: best })} · {t("fictional")}</p>
    </form>
  );
}

/** Consigne de l'étape : l'étoile montre l'état, le chrono reste à droite. */
function Prompt({ star, children, left }: { star: StarState; children: ReactNode; left?: number }) {
  const t = useTranslations("game");
  return (
    <div className="flex items-center gap-4">
      <Star state={star} className="size-14 shrink-0 sm:size-18" />
      <p className="min-w-0 flex-1 text-base font-medium">{children}</p>
      {left !== undefined && <span role="timer" className={cn("rounded-full px-3 py-1 font-display text-lg font-semibold tabular-nums transition-colors", left <= 2 ? "bg-star text-[#2b1d00]" : "bg-white/10")}>{t("seconds", { n: left })}</span>}
    </div>
  );
}

function TimeBar({ seconds, paused }: { seconds: number; paused: boolean }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-white/12" aria-hidden><div className="drain h-full rounded-full bg-primary" style={{ animationDuration: `${seconds}s`, animationPlayState: paused ? "paused" : "running" }} /></div>;
}

/** Résultat d'une manche. La zone existe avant le texte, pour être annoncée. */
function Verdict({ show, ok, label, children, onNext }: { show: boolean; ok: boolean; label: string; children?: ReactNode; onNext?: () => void }) {
  const t = useTranslations("game");
  const Icon = ok ? Check : X;
  return (
    <div aria-live="polite">
      {show && (
        <div className="rise space-y-4 rounded-2xl border border-white/12 bg-white/6 p-4">
          <div className="flex items-start gap-3">
            <span className={cn("pop grid size-9 shrink-0 place-items-center rounded-full text-[#0b0d1c]", ok ? "bg-success" : "bg-star")}><Icon className="size-5" strokeWidth={3} aria-hidden /></span>
            <div className="min-w-0 space-y-1 pt-1.5" dir="auto"><p className="font-semibold">{label}</p>{children}</div>
          </div>
          {onNext && <Button ref={focusHere} size="lg" className="w-full" onClick={onNext}>{t("next")}<ArrowRight className="size-5 rtl:rotate-180" aria-hidden /></Button>}
        </div>
      )}
    </div>
  );
}

const OPTION = "group flex w-full min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-white/15 bg-ink-soft px-4 py-3 text-start text-base transition duration-200 enabled:hover:border-primary enabled:active:scale-[0.98] disabled:cursor-default";
const Key = ({ children }: { children: ReactNode }) => <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-sm font-semibold tabular-nums">{children}</span>;

/** Question éclair : lire, retenir, puis reconnaître la demande exacte. */
function Flash({ round, index, timed, paused, onDone }: RoundProps) {
  const t = useTranslations("game");
  const seconds = readingTime(round.text, index);
  const [gone, setGone] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const left = useCountdown(seconds, timed && !paused && !gone, () => setGone(true));
  const right = round.options[0];
  useKey(gone && !picked && !paused, (key) => setPicked(round.shown[Number(key) - 1] ?? null));

  if (!gone) {
    return (
      <div className="space-y-6">
        <Prompt star="speaking" left={timed ? left : undefined}>{t("memorise")}</Prompt>
        <p ref={focusHere} tabIndex={-1} className="min-h-36 font-display text-[1.375rem] font-semibold leading-snug text-pretty outline-none sm:text-[1.75rem]" dir="auto">{round.text}</p>
        {timed && <TimeBar seconds={seconds} paused={paused} />}
        <Button variant="outline" size="lg" className="w-full" onClick={() => setGone(true)}>{t("read")}</Button>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <Prompt star={picked ? "idle" : "listening"}><span ref={focusHere} tabIndex={-1} className="outline-none">{t("ask")}</span></Prompt>
      <div className="space-y-2.5">
        {round.shown.map((option, i) => {
          const good = picked && option === right;
          const bad = picked === option && !good;
          return (
            <button key={option} type="button" disabled={Boolean(picked)} onClick={() => setPicked(option)} style={order(i)} className={cn(OPTION, "rise", good && "border-success bg-success/15", bad && "border-star bg-star/10", picked && !good && !bad && "opacity-50")}>
              <Key>{good ? <Check className="size-4 text-success" strokeWidth={3} /> : bad ? <X className="size-4 text-star" strokeWidth={3} /> : i + 1}</Key>
              <span className="min-w-0 flex-1" dir="auto">{option}</span>
            </button>
          );
        })}
      </div>
      <Verdict show={Boolean(picked)} ok={picked === right} label={t(picked === right ? "right" : "wrong")} onNext={() => onDone(picked === right ? 1 : 0)}>
        <p className="text-sm text-ink-muted">{round.text}</p>
      </Verdict>
    </div>
  );
}

const DECIDE = 6;
const SWIPE = 80;

/** Vague ou précis ? Boutons, flèches du clavier ou glissement du doigt. */
function Precise({ round, timed, paused, onDone }: RoundProps) {
  const t = useTranslations("game");
  const rtl = useLocale() === "ar";
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const kind = round.options[0]!;
  const ok = picked === kind;
  const left = useCountdown(DECIDE, timed && !paused && !picked, () => setPicked("timeout"));
  // De gauche à droite, tels qu'affichés.
  const [atLeft, atRight] = rtl ? ["precise", "vague"] : ["vague", "precise"];
  useKey(!picked && !paused, (key) => {
    if (key === "ArrowLeft") setPicked(atLeft!);
    if (key === "ArrowRight") setPicked(atRight!);
  });

  // Bonne réponse avec chrono : on enchaîne pour garder le rythme.
  const flow = timed && ok && !paused;
  const advance = useEffectEvent(() => onDone(1));
  useEffect(() => {
    if (!flow) return;
    const timer = setTimeout(() => advance(), 1100);
    return () => clearTimeout(timer);
  }, [flow]);

  const x = drag ? drag.to - drag.from : 0;
  const aimed = Math.abs(x) < SWIPE ? null : x < 0 ? atLeft : atRight;
  const release = (event: PointerEvent) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    if (aimed) setPicked(aimed);
    setDrag(null);
  };
  return (
    <div className="space-y-6">
      <Prompt star={picked ? "idle" : "thinking"} left={timed ? left : undefined}>{t("sentence")}</Prompt>
      <div
        ref={focusHere}
        tabIndex={-1}
        className={cn("grid min-h-44 touch-pan-y select-none place-items-center rounded-3xl border bg-ink-soft p-6 text-center shadow-2xl outline-none transition-colors duration-300", !picked && "cursor-grab active:cursor-grabbing", picked ? (ok ? "border-success" : "border-star") : aimed ? "border-primary" : "border-white/15")}
        style={{ translate: `${x}px 0`, rotate: `${x / 30}deg`, transition: drag ? undefined : "translate 0.35s var(--ease), rotate 0.35s var(--ease), border-color 0.3s" }}
        onPointerDown={(event) => {
          if (picked) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag({ from: event.clientX, to: event.clientX });
        }}
        onPointerMove={(event) => drag && setDrag({ ...drag, to: event.clientX })}
        onPointerUp={(event) => drag && release(event)}
        onPointerCancel={() => setDrag(null)}
      >
        <p className="font-display text-[1.375rem] font-semibold leading-snug text-pretty sm:text-[1.75rem]" dir="auto">{round.text}</p>
      </div>
      {timed && !picked && <TimeBar seconds={DECIDE} paused={paused} />}
      {!picked && (
        <div className="grid grid-cols-2 gap-3">
          {["vague", "precise"].map((option) => {
            const Arrow = option === "vague" ? ArrowLeft : ArrowRight;
            return (
              <button key={option} type="button" onClick={() => setPicked(option)} className={cn(OPTION, "min-h-18 justify-center font-display text-lg font-semibold", option === "precise" && "flex-row-reverse", aimed === option && "scale-105 border-primary bg-primary/25")}>
                <Arrow className="size-5 text-primary rtl:rotate-180" aria-hidden />{t(option)}
              </button>
            );
          })}
        </div>
      )}
      <Verdict show={Boolean(picked)} ok={ok} label={t(ok ? "right" : picked === "timeout" ? "timeout" : "wrong")} onNext={timed && ok ? undefined : () => onDone(ok ? 1 : 0)}>
        <p>{t(kind === "vague" ? "isVague" : "isPrecise")}</p>
        <p className="text-sm text-ink-muted">{round.note}</p>
      </Verdict>
    </div>
  );
}

const STEPS = ["S", "T", "A", "R"] as const;

/** L'ordre STAR : reconstruire une réponse phrase par phrase. */
function Order({ round, paused, onDone }: RoundProps) {
  const t = useTranslations("game");
  const [placed, setPlaced] = useState(0);
  const [errors, setErrors] = useState(0);
  const [missed, setMissed] = useState(false);
  const step = STEPS[placed];
  const rest = round.shown.filter((sentence) => round.options.indexOf(sentence) >= placed);

  function choose(sentence: string | undefined, button?: HTMLElement) {
    if (!sentence) return;
    const right = sentence === round.options[placed];
    setMissed(!right);
    if (right) return setPlaced(placed + 1);
    setErrors(errors + 1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) button?.animate({ translate: ["0", "-7px", "7px", "-5px", "5px", "0"] }, 360);
  }
  useKey(Boolean(step) && !paused, (key) => choose(rest[Number(key) - 1]));

  return (
    <div className="space-y-4">
      <Prompt star={step ? "listening" : "idle"}><span className="font-display text-lg font-semibold" dir="auto">{round.text}</span></Prompt>
      <ol className="grid grid-cols-4 gap-1.5 text-center">
        {STEPS.map((letter, i) => (
          <li key={letter} aria-current={i === placed ? "step" : undefined} className={cn("rounded-2xl py-2 transition-colors duration-500", i === placed && "bg-primary/20")}>
            <span className={cn("relative mx-auto grid size-10 place-items-center font-display font-semibold text-primary-foreground transition-opacity duration-500", i > placed && "opacity-45")} aria-hidden>
              <Logo plain className="absolute inset-0 size-full" />
              {i < placed ? <Check className="pop relative size-5" strokeWidth={3} /> : <span className="relative">{letter}</span>}
            </span>
            <span className={cn("mt-1 block text-xs", i === placed ? "font-semibold" : "text-ink-muted")}>{t(letter)}</span>
          </li>
        ))}
      </ol>
      {placed > 0 && (
        <ol className="space-y-1.5 border-s-2 border-success/60 ps-3.5">
          {round.options.slice(0, placed).map((sentence) => <li key={sentence} className="rise text-[0.9375rem] leading-snug" dir="auto">{sentence}</li>)}
        </ol>
      )}
      {step && (
        <div className="space-y-2.5">
          <p key={placed} ref={focusHere} tabIndex={-1} role="status" className={cn("font-medium outline-none", missed && "text-star")}>{t(missed ? "miss" : "find", { step: t(step) })}</p>
          {rest.map((sentence, i) => (
            <button key={sentence} type="button" className={OPTION} onClick={(event) => choose(sentence, event.currentTarget)}>
              <Key>{i + 1}</Key><span className="min-w-0 flex-1" dir="auto">{sentence}</span>
            </button>
          ))}
        </div>
      )}
      <Verdict show={!step} ok label={t(errors ? "ordered" : "right")} onNext={() => onDone(storyPoints(errors))} />
    </div>
  );
}

function End({ game, rounds, points, previous, unsaved, onAgain }: { game: GameId; rounds: Round[]; points: number[]; previous: number | null; unsaved: boolean; onAgain: () => void }) {
  const t = useTranslations("game");
  const score = gameScore(points);
  const record = previous !== null && score > previous;
  const review = rounds.filter((_, i) => points[i]! < 1);
  const other = GAME_IDS[(GAME_IDS.indexOf(game) + 1) % GAME_IDS.length]!;
  const facts = [
    { label: t("flawless"), value: `${points.filter((p) => p === 1).length}/${points.length}` },
    { label: t("longest"), value: bestStreak(points) },
  ];
  return (
    <div className="space-y-6">
      <div className="relative flex flex-col items-center gap-4 text-center">
        {score >= 70 && (previous === null || record) && <Burst />}
        <ScoreRing score={score} label={t("score")} className="size-40" />
        {record && <Badge className="pop border-transparent bg-star text-[#2b1d00]">{t("newBest")}</Badge>}
        <h2 ref={focusHere} tabIndex={-1} className="font-display text-2xl font-semibold text-balance outline-none">{t(score >= 80 ? "high" : score >= 50 ? "middle" : "low")}</h2>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        {facts.map(({ label, value }, i) => (
          <div key={label} className="rise flex flex-col-reverse rounded-2xl bg-white/8 p-4 text-center" style={order(i)}>
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="font-display text-2xl font-semibold tabular-nums" dir="ltr">{value}</dd>
          </div>
        ))}
      </dl>
      {unsaved && <p role="alert" className="rounded-xl bg-warning p-3 text-sm text-warning-foreground">{t("unsaved")}</p>}
      {review.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold">{t("review")}</h3>
          <ul className="space-y-2">
            {review.map((r) => (
              <li key={r.text} className="rounded-2xl border border-white/12 bg-white/6 p-4" dir="auto">
                <p className="font-medium">{r.text}</p>
                <p className="mt-1 text-sm text-ink-muted">{game === "precis" && `${t(r.options[0] === "vague" ? "isVague" : "isPrecise")} `}{r.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button size="lg" onClick={onAgain}><RotateCcw className="size-5" aria-hidden />{t("again")}</Button>
        <Button asChild size="lg" variant="outline"><Link href={`/entrainement/jeux/${other}`}>{t("other", { name: t(other) })}</Link></Button>
      </div>
      <p className="text-center"><Link href="/entrainement" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">{t("back")}</Link></p>
    </div>
  );
}
