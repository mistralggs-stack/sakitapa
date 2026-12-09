import Link from "next/link";
import type { Locale } from "@/i18n/config";

/** Logo Sakitapa: hati dengan garis detak. Dibuat sendiri, bukan logo pihak lain. */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lg-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <path d="M24 42S5 30.5 5 17.5C5 11 9.8 6.5 15.5 6.5c3.7 0 6.7 2 8.5 5 1.8-3 4.8-5 8.5-5C38.2 6.5 43 11 43 17.5 43 30.5 24 42 24 42Z" fill="url(#lg-heart)" />
      <path d="M9 23h8l3-6 4 12 3-7 2 3h10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ locale, tagline, inverted = false }: { locale: Locale; tagline: string; inverted?: boolean }) {
  return (
    <Link href={`/${locale}`} className="flex items-center gap-3">
      <LogoMark />
      <span className="leading-tight">
        <span className={`block text-2xl font-extrabold tracking-tight ${inverted ? "text-white" : "text-slate-900"}`}>
          Sakit<span className={inverted ? "text-teal-300" : "text-teal-600"}>apa</span>.com
        </span>
        <span className={`block text-xs ${inverted ? "text-teal-100" : "text-slate-600"}`}>{tagline}</span>
      </span>
    </Link>
  );
}
