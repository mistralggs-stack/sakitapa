import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getUI } from "@/i18n/ui";
import { site } from "@/lib/site";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";
import { LanguageSwitch, NavLinks, type NavItem } from "./NavLinks";

const trustIcons: IconName[] = ["file", "bot", "shield"];

export function navItems(locale: Locale): NavItem[] {
  const n = getUI(locale).nav;
  return [
    { href: `/${locale}`, label: n.home, icon: "grid" },
    { href: `/${locale}/topics`, label: n.symptoms, icon: "stethoscope" },
    { href: `/${locale}/category/penyakit`, label: n.diseases, icon: "heartPulse" },
    { href: `/${locale}/category/nutrisi`, label: n.nutrition, icon: "salad" },
    { href: `/${locale}/tools`, label: n.tools, icon: "clipboard" },
    { href: `/${locale}/category/fitness`, label: n.fitness, icon: "dumbbell" },
    { href: `/${locale}/category/berita`, label: n.news, icon: "news" },
  ];
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const ui = getUI(locale);
  const d = getDictionary(locale);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Logo locale={locale} tagline={ui.brandTagline} />
        <ul className="hidden items-center gap-5 text-xs text-slate-600 lg:flex">
          {ui.trust.map((t, i) => (
            <li key={t} className="flex items-center gap-1.5">
              <Icon name={trustIcons[i]} size={16} className="text-teal-600" />
              {t}
            </li>
          ))}
        </ul>
        <LanguageSwitch locale={locale} label={d.nav.switchTo} />
      </div>
      <nav aria-label={ui.nav.menu} className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
          <div className="-mx-1 flex-1 overflow-x-auto px-1">
            <NavLinks items={navItems(locale)} locale={locale} />
          </div>
          <Link href={`/${locale}/search`} aria-label={ui.nav.search} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-600 text-white hover:bg-teal-700">
            <Icon name="search" size={18} />
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const ui = getUI(locale);
  const f = ui.footer;
  const info = [
    { href: `/${locale}/about`, label: f.aboutLink },
    { href: `/${locale}/about#editorial`, label: f.editorial },
    { href: `/${locale}/about#affiliate`, label: f.affiliate },
    { href: `/${locale}/about#privacy`, label: f.privacy },
    { href: `/${locale}/disclaimer`, label: f.disclaimer },
  ];
  return (
    <footer className="mt-16 bg-teal-950 text-teal-50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <Logo locale={locale} tagline={ui.brandTagline} inverted />
          <p className="mt-4 max-w-sm text-sm text-teal-100">{f.about}</p>
        </div>
        <div>
          <h2 className="font-semibold text-white">{f.navTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {navItems(locale).map((n) => (
              <li key={n.href}><Link href={n.href} className="text-teal-100 hover:text-white hover:underline">{n.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-semibold text-white">{f.infoTitle}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {info.map((n) => (
              <li key={n.href}><Link href={n.href} className="text-teal-100 hover:text-white hover:underline">{n.label}</Link></li>
            ))}
          </ul>
        </div>
        <div className="h-fit rounded-xl border border-teal-700 bg-teal-900/60 p-5 text-sm">
          <h2 className="flex items-center gap-2 font-semibold text-white"><Icon name="info" size={18} />{f.disclaimerTitle}</h2>
          <p className="mt-2 text-teal-100">{f.disclaimerBody}</p>
          <p className="mt-3 font-semibold text-white">{f.emergency} {site.emergencyNumbers}</p>
        </div>
      </div>
      <div className="border-t border-teal-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-teal-200 sm:flex-row sm:justify-between">
          <p>© 2026 {site.domain}. {f.rights}</p>
          <p>{f.madeFor}</p>
        </div>
      </div>
    </footer>
  );
}
