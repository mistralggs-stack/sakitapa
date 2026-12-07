import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { site } from "@/lib/site";

export function SiteHeader({ locale }: { locale: Locale }) {
  const d = getDictionary(locale);
  const other: Locale = locale === "id" ? "en" : "id";
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Link href={`/${locale}`} className="text-xl font-bold text-teal-700">{site.name}</Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-700">
          <Link href={`/${locale}/topics`} className="hover:text-teal-700">{d.nav.topics}</Link>
          <Link href={`/${locale}/disclaimer`} className="hover:text-teal-700">{d.nav.disclaimer}</Link>
          <Link href={`/${other}`} hrefLang={other} className="rounded border border-slate-300 px-2 py-1 hover:border-teal-600">
            {d.nav.switchTo}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const d = getDictionary(locale);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-slate-600">
        <p>{site.name}. {d.footer} {site.emergencyNumbers}.</p>
      </div>
    </footer>
  );
}
