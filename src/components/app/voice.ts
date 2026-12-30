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
  const recognition = useRef<Recognition | null>(null);
  const callback = useRef(onText);
  useEffect(() => {
    callback.current = onText;
  });
  useEffect(() => () => {
    recognition.current?.stop();
    window.speechSynthesis?.cancel();
  }, []);

  const start = useCallback(() => {
    const Class = recognitionClass();
    if (!Class) return;
    window.speechSynthesis?.cancel();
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
  }, [language]);

  const stop = useCallback(() => recognition.current?.stop(), []);

  const speak = useCallback(
    (text: string) => {
      const synth = window.speechSynthesis;
      if (!synth) return;
      const prefix = SPEECH_LANG[language].slice(0, 2);
      const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
      // Pas de voix installée pour cette langue : la question reste affichée.
      if (!voice && synth.getVoices().length) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LANG[language];
      if (voice) utterance.voice = voice;
      synth.speak(utterance);
    },
    [language],
  );

  return { supported: supported && !failed, listening, start, stop, speak };
}
