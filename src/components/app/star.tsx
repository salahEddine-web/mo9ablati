import { cn } from "@/lib/utils";

/** Khatam : l'étoile à huit branches du zellige. */
const OUTER = "M98 50L83.9 64.1L83.9 83.9L64.1 83.9L50 98L35.9 83.9L16.1 83.9L16.1 64.1L2 50L16.1 35.9L16.1 16.1L35.9 16.1L50 2L64.1 16.1L83.9 16.1L83.9 35.9z";
const MID = "M81.4 63L63 63L63 81.4L50 68.4L37 81.4L37 63L18.6 63L31.6 50L18.6 37L37 37L37 18.6L50 31.6L63 18.6L63 37L81.4 37L68.4 50z";
const CORE = "M63 50L59.2 53.8L59.2 59.2L53.8 59.2L50 63L46.2 59.2L40.8 59.2L40.8 53.8L37 50L40.8 46.2L40.8 40.8L46.2 40.8L50 37L53.8 40.8L59.2 40.8L59.2 46.2z";

export type StarState = "still" | "idle" | "thinking" | "speaking" | "listening";

/** Le recruteur : son mouvement dit s'il attend, réfléchit, parle ou écoute. */
export function Star({ state = "idle", className }: { state?: StarState; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" data-state={state} className={cn("khatam", className)} aria-hidden>
      {[0, 1, 2].map((i) => <path key={i} className="halo" d={OUTER} />)}
      <path className="outer" d={OUTER} fill="#4053f0" />
      <path className="mid" d={MID} fill="#e4e8ff" />
      <path className="core" d={CORE} fill="#f5b301" />
    </svg>
  );
}

export function Logo({ className, plain }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-8 shrink-0", className)} aria-hidden>
      <path d={OUTER} fill="var(--primary)" />
      {!plain && <text x="50" y="62" textAnchor="middle" fontSize="48" fontWeight="700" fill="var(--primary-foreground)" fontFamily="Readex Pro Variable, sans-serif">م</text>}
    </svg>
  );
}

/** Logo des écrans de chargement : l'étoile tourne, la lettre reste droite et lisible. */
export function SpinningLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" data-state="loading" className={cn("khatam shrink-0", className)} aria-hidden>
      <path className="orbit" d={OUTER} pathLength={80} />
      <path className="outer" d={OUTER} fill="#4053f0" />
      <text x="50" y="62" textAnchor="middle" fontSize="48" fontWeight="700" fill="#fff" fontFamily="Readex Pro Variable, sans-serif">م</text>
    </svg>
  );
}

const PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const far = 90 + ((i * 47) % 70);
  return { x: `${Math.round(Math.cos(angle) * far)}px`, y: `${Math.round(Math.sin(angle) * far)}px`, r: `${(i % 2 ? 1 : -1) * (90 + i * 12)}deg`, color: ["#4053f0", "#f5b301", "#0f8f7a", "#e4e8ff"][i % 4], size: 10 + ((i * 5) % 9) };
});

/** Éclats de zellige, une seule fois, pour un entretien réussi. */
export function Burst() {
  return (
    <div className="no-print pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
      {PIECES.map((p, i) => (
        <svg key={i} viewBox="0 0 100 100" width={p.size} height={p.size} className="col-start-1 row-start-1" style={{ "--x": p.x, "--y": p.y, "--r": p.r, opacity: 0, animation: "burst 1.5s var(--ease) 0.9s" } as React.CSSProperties}>
          <path d={OUTER} fill={p.color} />
        </svg>
      ))}
    </div>
  );
}
