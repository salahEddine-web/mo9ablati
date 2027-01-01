"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SPEECH_LANG, type Language } from "@/lib/options";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

const recognitionClass = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Reconnaissance et synthèse vocales, avec repli sur le texte. */
export function useVoice(language: Language, onText: (text: string) => void) {
  const supported = useSyncExternalStore(() => () => {}, () => Boolean(recognitionClass()), () => true);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const callback = useRef(onText);
  const player = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  useEffect(() => {
    callback.current = onText;
  });
  // Coupe toute lecture en cours, y compris une voix encore en chargement.
  const silence = useCallback(() => {
    turn.current++;
    setSpeaking(false);
    player.current?.pause();
    window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => () => {
    recognition.current?.stop();
    silence();
  }, [silence]);

  const start = useCallback(() => {
    const Class = recognitionClass();
    if (!Class) return;
    silence();
    const r = new Class();
    r.lang = SPEECH_LANG[language];
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]!;
        if (result.isFinal) callback.current(result[0]!.transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    r.onerror = () => {
      setListening(false);
      setFailed(true);
    };
    recognition.current = r;
    setFailed(false);
    setListening(true);
    r.start();
  }, [language, silence]);

  const stop = useCallback(() => {
    silence();
    recognition.current?.stop();
  }, [silence]);

  const browserSpeak = useCallback(
    (text: string) => {
      const synth = window.speechSynthesis;
      if (!synth) return setNoVoice(true);
      let done = false;
      const retry = () => say();
      const mine = turn.current;
      const say = (last = false) => {
        if (done || mine !== turn.current) return;
        const wanted = SPEECH_LANG[language].toLowerCase();
        const voices = synth.getVoices();
        const tag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
        // Les voix « Natural » (intégrées à Edge) passent avant les voix robotiques.
        const natural = (list: SpeechSynthesisVoice[]) => list.find((v) => /natural/i.test(v.name ?? "")) ?? list[0];
        const voice = natural(voices.filter((v) => tag(v) === wanted)) ?? natural(voices.filter((v) => tag(v).startsWith(wanted.slice(0, 2))));
        // Les voix en ligne (Edge) arrivent parfois après les voix locales : on les attend.
        if (!voice && !last) return;
        done = true;
        synth.removeEventListener("voiceschanged", retry);
        setNoVoice(!voice);
        // Aucune voix pour cette langue : on le signale, la question reste affichée.
        if (!voice && voices.length) return;
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LANG[language];
        if (voice) utterance.voice = voice;
        const spoken = (now: boolean) => () => void (mine === turn.current && setSpeaking(now));
        utterance.onstart = spoken(true);
        utterance.onend = utterance.onerror = spoken(false);
        synth.speak(utterance);
      };
      say();
      if (done) return;
      synth.addEventListener("voiceschanged", retry);
      setTimeout(() => say(true), 3000);
    },
    [language],
  );

  /** Voix Azure si le serveur la fournit, sinon voix du navigateur. */
  const speak = useCallback(
    async (text: string, source?: { interviewId: string; questionId: string }) => {
      silence();
      const mine = turn.current;
      if (source) {
        try {
          const response = await fetch(`/api/interviews/${source.interviewId}/speech`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ questionId: source.questionId }),
          });
          const audio = response.status === 200 ? await response.blob() : null;
          if (mine !== turn.current) return;
          if (audio) {
            const url = URL.createObjectURL(audio);
            const next = new Audio(url);
            next.onplay = () => setSpeaking(true);
            next.onended = () => {
              URL.revokeObjectURL(url);
              if (mine === turn.current) setSpeaking(false);
            };
            player.current = next;
            setNoVoice(false);
            // Lecture automatique parfois bloquée : le bouton « Réécouter » reste disponible.
            await next.play().catch(() => {});
            return;
          }
        } catch {
          if (mine !== turn.current) return;
        }
      }
      browserSpeak(text);
    },
    [browserSpeak, silence],
  );

  return { supported: supported && !failed, noVoice, listening, speaking, start, stop, speak };
}
