"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { Icon, type IconName } from "./Icon";

export type NavItem = { href: string; label: string; icon: IconName };

export function NavLinks({ items, locale }: { items: NavItem[]; locale: Locale }) {
  const pathname = usePathname();
  return (
    <ul className="flex min-w-max items-center gap-1">
      {items.map((it) => {
        const active = it.href === `/${locale}` ? pathname === it.href : pathname.startsWith(it.href);
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active ? "bg-teal-600 text-white shadow-sm" : "text-slate-700 hover:bg-teal-50 hover:text-teal-700"
              }`}
            >
              <Icon name={it.icon} size={16} />
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();
  const other: Locale = locale === "id" ? "en" : "id";
  const href = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), `/${other}`);
  return (
    <Link href={href} hrefLang={other} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700">
      <span className="sm:hidden">{other.toUpperCase()}</span>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
