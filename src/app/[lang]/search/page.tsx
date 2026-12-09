import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults, type SearchItem } from "@/components/SearchResults";
import { articles } from "@/content/articles";
import { topics } from "@/content/topics";
import { tools } from "@/content/tools";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";
import { toHaystack } from "@/lib/search";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const ui = getUI(await resolveLocale(params));
  return { title: ui.search.title, robots: { index: false } };
}

// Pencarian sederhana di browser atas topik, artikel, dan tools. Kata kunci tidak dikirim ke server.
export default async function SearchPage({ params }: PageProps<"/[lang]/search">) {
  const locale = await resolveLocale(params);
  const ui = getUI(locale);
  const items: SearchItem[] = [
    ...topics.map((t) => ({ kind: "topics" as const, href: `/${locale}/topics/${t.slug}`, title: t.name[locale], text: t.description[locale],
      haystack: toHaystack(t.name.id, t.name.en, t.description[locale], t.slug) })),
    ...articles.filter((a) => a.locale === locale).map((a) => ({ kind: "articles" as const, href: `/${locale}/articles/${a.slug}`, title: a.title, text: a.summary,
      haystack: toHaystack(a.title, a.summary, a.topic, ...a.sections.map((s) => s.heading)) })),
    ...tools.map((t) => ({ kind: "tools" as const, href: `/${locale}/tools/${t.slug}`, title: t.name[locale], text: t.short[locale],
      haystack: toHaystack(t.name.id, t.name.en, t.keywords) })),
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Suspense>
        <SearchResults items={items} action={`/${locale}/search`} copy={{ ...ui.search, placeholder: ui.hero.placeholder, submit: ui.hero.submit }} />
      </Suspense>
    </div>
  );
}
