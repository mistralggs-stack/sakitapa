import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/Disclaimer";
import { Icon } from "@/components/Icon";
import { bodyParts } from "@/content/bodyParts";
import { getTopic } from "@/content/topics";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";
import { fill } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/symptom-check">): Promise<Metadata> {
  const ui = getUI(await resolveLocale(params));
  return { title: ui.symptomCheck.title, description: ui.symptomCheck.body };
}

// Sengaja tanpa formulir: halaman ini hanya navigasi info, tidak mengumpulkan data kesehatan (UU PDP).
export default async function SymptomCheck({ params }: PageProps<"/[lang]/symptom-check">) {
  const locale = await resolveLocale(params);
  const ui = getUI(locale);
  const s = ui.symptomCheck;
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold"><Icon name="stethoscope" size={30} className="text-teal-600" />{s.title}</h1>
        <p className="mt-2 max-w-3xl text-slate-600">{s.pageIntro}</p>
      </header>
      <section className="rounded-xl border border-red-300 bg-red-50 p-5 text-red-950">
        <h2 className="font-bold">{fill(s.redFlagsTitle)}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {s.redFlags.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {bodyParts.map((b) => (
          <section key={b.slug} id={b.slug} className="scroll-mt-32 rounded-xl border border-slate-200 bg-white p-5 target:border-teal-500 target:ring-2 target:ring-teal-100">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className={`grid h-10 w-10 place-items-center rounded-full ${b.tone}`}><Icon name={b.icon} size={20} /></span>
              {b.name[locale]}
            </h2>
            {b.topics.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">{s.noTopics}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {b.topics.map((slug) => {
                  const t = getTopic(slug);
                  return t ? (
                    <li key={slug}>
                      <Link href={`/${locale}/topics/${slug}`} className="font-medium text-teal-800 hover:underline">{t.name[locale]}</Link>
                      <p className="text-xs text-slate-600">{t.description[locale]}</p>
                    </li>
                  ) : null;
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
      <Disclaimer locale={locale} />
    </div>
  );
}
