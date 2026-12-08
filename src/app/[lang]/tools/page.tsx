import { AdSlot } from "@/components/AdSlot";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PartnerSlot } from "@/components/PartnerSlot";
import { tools } from "@/content/tools";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/tools">): Promise<Metadata> {
  const ui = getUI(await resolveLocale(params));
  return { title: ui.tools.indexTitle, description: ui.tools.subtitle };
}

export default async function ToolsIndex({ params }: PageProps<"/[lang]/tools">) {
  const locale = await resolveLocale(params);
  const ui = getUI(locale);
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <header>
        <h1 className="text-3xl font-bold">{ui.tools.indexTitle}</h1>
        <p className="mt-2 text-slate-600">{ui.tools.subtitle}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((t) => (
          <li key={t.slug}>
            <Link href={`/${locale}/tools/${t.slug}`} className="flex h-full flex-col items-center rounded-xl border border-slate-200 bg-white p-5 text-center hover:border-teal-500 hover:shadow-sm">
              <span className={`grid h-12 w-12 place-items-center rounded-lg ${t.tone}`}><Icon name={t.icon} size={26} /></span>
              <span className="mt-3 font-bold">{t.name[locale]}</span>
              <span className="mt-1 text-sm text-slate-600">{t.short[locale]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-600">{ui.tools.note}</p>
      <PartnerSlot locale={locale} />
      <AdSlot placement="toolsIndex" label={locale === "id" ? "Iklan" : "Advertisement"} />
    </div>
  );
}
