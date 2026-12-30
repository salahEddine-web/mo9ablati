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
      if (!synth) return setNoVoice(true);
      let done = false;
      const say = () => {
        if (done) return;
        done = true;
        synth.removeEventListener("voiceschanged", say);
        const wanted = SPEECH_LANG[language].toLowerCase();
        const voices = synth.getVoices();
        const tag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
        const voice = voices.find((v) => tag(v) === wanted) ?? voices.find((v) => tag(v).startsWith(wanted.slice(0, 2)));
        setNoVoice(!voice);
        // Aucune voix pour cette langue : on le signale, la question reste affichée.
        if (!voice && voices.length) return;
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LANG[language];
        if (voice) utterance.voice = voice;
        synth.speak(utterance);
      };
      // Certains navigateurs chargent la liste des voix en différé.
      if (synth.getVoices().length) return say();
      synth.addEventListener("voiceschanged", say);
      setTimeout(say, 1000);
    },
    [language],
  );

  return { supported: supported && !failed, noVoice, listening, start, stop, speak };
}
