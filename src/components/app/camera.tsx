"use client";

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { Camera as CameraIcon, CameraOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { addReading, emptyCamera, readFace, type Reading } from "@/lib/presence";
import { cn } from "@/lib/utils";

const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/**
 * MediaPipe écrit ses simples informations (« INFO: », « W0000 … ») avec console.error, qu'il
 * mémorise à son chargement. On les redirige vers console.info ; les vraies erreurs passent.
 */
async function quietly<T>(load: () => Promise<T>): Promise<T> {
  const original = console.error;
  console.error = (...args: unknown[]) => (/^(INFO:|[IW]\d{4} )/.test(String(args[0])) ? console.info : original)(...args);
  try {
    return await load();
  } finally {
    console.error = original;
  }
}

type State = "off" | "loading" | "on" | "denied" | "failed";

/** Analyse locale : aucune image ne quitte le navigateur, seuls des compteurs sont conservés. */
export function useCamera(counting: boolean) {
  const [state, setState] = useState<State>("off");
  const [framed, setFramed] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const detector = useRef<FaceLandmarker | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const run = useRef(0);
  const total = useRef(emptyCamera());
  const active = useRef(counting);
  useEffect(() => {
    active.current = counting;
  });

  const release = useCallback(() => {
    run.current++;
    if (timer.current) clearInterval(timer.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    detector.current?.close();
    timer.current = stream.current = detector.current = null;
  }, []);
  useEffect(() => release, [release]);

  const stop = useCallback(() => {
    release();
    setState("off");
  }, [release]);

  const start = useCallback(async () => {
    release();
    const mine = run.current;
    setState("loading");
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
    } catch {
      if (mine === run.current) setState("denied");
      return;
    }
    if (mine !== run.current) return media.getTracks().forEach((track) => track.stop());
    stream.current = media;
    try {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const files = await FilesetResolver.forVisionTasks("/mediapipe");
      const created = await quietly(() =>
        FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        }),
      );
      if (mine !== run.current) return created.close();
      detector.current = created;
      const element = video.current!;
      element.srcObject = media;
      await element.play();
      if (mine !== run.current) return;
      let before: Reading | null = null;
      timer.current = setInterval(() => {
        if (element.readyState < 2) return;
        const result = created.detectForVideo(element, performance.now());
        const shapes = Object.fromEntries((result.faceBlendshapes[0]?.categories ?? []).map((c) => [c.categoryName, c.score]));
        const now = readFace(result.faceLandmarks[0], shapes);
        if (active.current) total.current = addReading(total.current, now, before);
        before = now;
        setFramed(Boolean(now?.framed));
      }, 250);
      setState("on");
    } catch (error) {
      if (mine !== run.current) return;
      console.error("Analyse vidéo indisponible", error);
      release();
      setState("failed");
    }
  }, [release]);

  /** Compteurs de la réponse en cours, puis remise à zéro. */
  const take = useCallback(() => {
    const result = total.current;
    total.current = emptyCamera();
    return result.samples ? result : undefined;
  }, []);

  return { state, framed, video, start, stop, take };
}

/** Image du candidat, en incrustation dans la scène. */
export function CameraView({ camera: { state, framed, video } }: { camera: ReturnType<typeof useCamera> }) {
  const t = useTranslations("camera");
  const on = state === "on";
  return (
    <div className={cn("w-28 shrink-0 sm:w-40 lg:w-56", !on && "hidden")}>
      <div className={cn("pop overflow-hidden rounded-2xl border-2 bg-black transition-colors duration-500", framed ? "border-success" : "border-star")}>
        <video ref={video} muted playsInline aria-label={t("preview")} className="aspect-[3/4] w-full -scale-x-100 object-cover sm:aspect-[4/3]" />
      </div>
      {on && !framed && <p role="status" className="mt-1.5 rounded-lg bg-warning px-2 py-1 text-center text-xs font-medium text-warning-foreground">{t("center")}</p>}
    </div>
  );
}

export function CameraControl({ camera: { state, start, stop } }: { camera: ReturnType<typeof useCamera> }) {
  const t = useTranslations("camera");
  const on = state === "on";
  return (
    <div className="space-y-1.5">
      <Button variant="outline" disabled={state === "loading"} onClick={on ? stop : () => void start()}>
        {on ? <CameraOff className="size-4.5" aria-hidden /> : <CameraIcon className="size-4.5" aria-hidden />}
        {t(state === "loading" ? "loading" : on ? "off" : "on")}
      </Button>
      {(state === "denied" || state === "failed") && <p role="alert" className="text-sm text-danger">{t(state)}</p>}
      <p className="max-w-xl text-xs text-muted-foreground">{t("consent")}</p>
    </div>
  );
}
