import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/ArticleCard";
import { Disclaimer } from "@/components/Disclaimer";
import { articlesForTopic } from "@/content/articles";
import { getTopic, topics } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";

export function generateStaticParams() {
  return topics.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/topics/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const topic = getTopic((await params).slug);
  if (!topic) return {};
  // Only index topics that have at least one reviewed, non-placeholder article.
  const hasContent = articlesForTopic(locale, topic.slug).some((a) => a.reviewStatus === "reviewed" && !a.placeholder);
  return {
    title: topic.name[locale],
    description: topic.description[locale],
    ...(hasContent ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function TopicPage({ params }: PageProps<"/[lang]/topics/[slug]">) {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale);
  const topic = getTopic((await params).slug);
  if (!topic) notFound();
  const list = articlesForTopic(locale, topic.slug);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <nav className="text-sm text-slate-500">
        <Link href={`/${locale}/topics`} className="hover:underline">{d.topics.breadcrumb}</Link> / {d.groups[topic.group] ?? topic.group}
      </nav>
      <h1 className="text-3xl font-bold">{topic.name[locale]}</h1>
      <p className="text-slate-700">{topic.description[locale]}</p>
      <Disclaimer locale={locale} compact />
      {list.length === 0 ? (
        <p className="text-slate-600">{d.topics.empty}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((a) => <ArticleCard key={a.slug} article={a} />)}
        </div>
      )}
    </div>
  );
}
