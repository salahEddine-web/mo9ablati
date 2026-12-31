/** Dessin original : un entretien en visio, avec les bulles de la conversation. */
export function InterviewArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 160" className={className} aria-hidden fill="none">
      <path d="M8 148h204" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
      <path d="M36 132h148l10 14a2 2 0 0 1-2 2H28a2 2 0 0 1-2-2z" fill="var(--chart-3)" />
      <rect x="46" y="44" width="128" height="88" rx="8" fill="var(--primary)" />
      <rect x="52" y="50" width="116" height="76" rx="4" fill="var(--card)" />
      <rect x="57" y="55" width="50" height="66" rx="4" fill="var(--muted)" />
      <rect x="113" y="55" width="50" height="66" rx="4" fill="var(--muted)" />
      <path d="M62 121c0-13 8-21 20-21s20 8 20 21z" fill="var(--primary)" />
      <circle cx="82" cy="85" r="11" fill="#e8b796" />
      <path d="M70 85c-2-12 5-18 13-18 9 0 13 7 11 17-3-3-4-6-5-8-5 4-12 4-16 3-1 2-2 4-3 6z" fill="#3b2a20" />
      <path d="M118 121c0-13 8-21 20-21s20 8 20 21z" fill="var(--chart-2)" />
      <circle cx="138" cy="85" r="11" fill="#b97f5b" />
      <path d="M126 92c-4-16 2-26 12-26s16 10 12 26c-1-6-2-10-4-13-5 1-11 0-14-3-2 4-5 9-6 16z" fill="var(--primary)" />
      <path d="M14 22a8 8 0 0 1 8-8h42a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H36l-9 9v-9h-5a8 8 0 0 1-8-8z" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.5" />
      <path d="M26 24h34M26 32h22" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M154 18a8 8 0 0 1 8-8h36a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-4v9l-9-9h-23a8 8 0 0 1-8-8z" fill="#10b981" />
      <path d="m172 24 6 6 11-12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
