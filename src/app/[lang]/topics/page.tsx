import type { Metadata } from "next";
import Link from "next/link";
import { getSiteArticles } from "@/lib/siteArticles";
import { topicsByGroup } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";

export async function generateMetadata({ params }: PageProps<"/[lang]/topics">): Promise<Metadata> {
  const d = getDictionary(await resolveLocale(params));
  return { title: d.topics.indexTitle, description: d.topics.indexMetaDesc };
}

export default async function TopicIndex({ params }: PageProps<"/[lang]/topics">) {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale);
  const all = await getSiteArticles(locale);
  const count = (slug: string) => all.filter((a) => a.siteTopics.includes(slug)).length;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">{d.topics.indexTitle}</h1>
      <p className="mt-2 text-slate-600">{d.topics.indexIntro}</p>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        {topicsByGroup(locale).map(([group, items]) => (
          <section key={group}>
            <h2 className="border-b border-slate-200 pb-2 text-lg font-semibold text-teal-800">{d.groups[group] ?? group}</h2>
            <ul className="mt-3 space-y-3">
              {items.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${locale}/topics/${t.slug}`} className="font-medium hover:text-teal-700 hover:underline">{t.name[locale]}</Link>
                  <span className="ml-2 text-xs text-slate-500">({count(t.slug)} {d.topics.articles})</span>
                  <p className="text-sm text-slate-600">{t.description[locale]}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
