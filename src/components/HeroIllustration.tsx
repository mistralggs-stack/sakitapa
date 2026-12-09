/** Ilustrasi generik untuk hero: perisai kesehatan, stetoskop, dan daun. Tanpa foto orang. */
export function HeroIllustration({ title }: { title: string }) {
  return (
    <svg viewBox="0 0 360 320" role="img" aria-label={title} className="h-auto w-full max-w-[220px] sm:max-w-sm">
      <defs>
        <linearGradient id="hi-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ccfbf1" />
          <stop offset="1" stopColor="#99f6e4" />
        </linearGradient>
        <linearGradient id="hi-shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="165" r="140" fill="url(#hi-bg)" />
      <circle cx="70" cy="70" r="18" fill="#5eead4" opacity=".6" />
      <circle cx="300" cy="255" r="12" fill="#2dd4bf" opacity=".5" />
      {/* daun */}
      <path d="M270 70c-40 0-60 25-60 55 30 0 60-20 60-55Z" fill="#34d399" />
      <path d="M212 123c15-18 32-32 52-46" stroke="#047857" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* perisai */}
      <path d="M180 50l85 30v60c0 60-38 100-85 120-47-20-85-60-85-120V80Z" fill="url(#hi-shield)" />
      <path d="M180 66l70 25v50c0 50-31 83-70 100-39-17-70-50-70-100V91Z" fill="#fff" opacity=".12" />
      {/* tanda plus */}
      <rect x="164" y="102" width="32" height="96" rx="8" fill="#fff" />
      <rect x="132" y="134" width="96" height="32" rx="8" fill="#fff" />
      {/* garis detak */}
      <path d="M60 230h50l14-24 18 44 16-34 10 14h52" fill="none" stroke="#0f766e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* stetoskop */}
      <path d="M262 200v38a28 28 0 0 1-56 0v-20" fill="none" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
      <circle cx="262" cy="196" r="12" fill="#334155" />
      <circle cx="262" cy="196" r="6" fill="#94a3b8" />
      <path d="M196 196v22M216 196v22" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
