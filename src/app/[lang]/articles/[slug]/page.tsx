import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/Disclaimer";
import { articles, getArticle } from "@/content/articles";
import { getTopic } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";
import { fill, formatDate } from "@/lib/site";

export function generateStaticParams({ params }: { params: { lang: string } }) {
  return articles.filter((a) => a.locale === params.lang).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/articles/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const article = getArticle(locale, (await params).slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.summary,
    // Draf yang belum ditinjau tidak diindeks mesin pencari.
    robots: article.reviewStatus === "reviewed" ? undefined : { index: false, follow: false },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/articles/[slug]">) {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale).article;
  const article = getArticle(locale, (await params).slug);
  if (!article) notFound();
  const topic = getTopic(article.topic);

  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <header className="space-y-3">
        {topic && (
          <Link href={`/${locale}/topics/${topic.slug}`} className="text-sm font-semibold uppercase tracking-wide text-teal-700 hover:underline">
            {topic.name[locale]}
          </Link>
        )}
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{article.title}</h1>
        <p className="text-lg text-slate-700">{article.summary}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-slate-200 px-3 py-1">{d.updated} {formatDate(article.updatedAt, locale)}</span>
          {article.reviewStatus === "reviewed" ? (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">
              {d.reviewed}{article.reviewedBy ? ` ${d.reviewedBy} ${article.reviewedBy}` : ""}
            </span>
          ) : (
            <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-900">{d.draft}</span>
          )}
          {article.aiAssisted && <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{d.ai}</span>}
        </div>
      </header>

      {article.placeholder && (
        <p className="rounded-lg border border-dashed border-rose-400 bg-rose-50 p-4 text-sm text-rose-900">{d.placeholder}</p>
      )}

      <Disclaimer locale={locale} />

      <div className="space-y-6 leading-relaxed text-slate-800">
        {article.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="mb-2 text-xl font-semibold">{s.heading}</h2>
            {s.paragraphs.map((p, i) => <p key={i} className="mb-3">{p}</p>)}
          </section>
        ))}
      </div>

      {article.seekCare.length > 0 && (
        <section className="rounded-lg border border-rose-300 bg-rose-50 p-5">
          <h2 className="text-lg font-semibold text-rose-900">{d.seekCare}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-rose-950">
            {article.seekCare.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="mt-3 text-sm text-rose-900">{fill(d.emergency)}</p>
        </section>
      )}

      <section aria-labelledby="sources">
        <h2 id="sources" className="text-lg font-semibold">{d.sources}</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">
          {article.sources.map((src) => (
            <li key={src.url}>
              {src.publisher}.{" "}
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">{src.title}</a>.{" "}
              {d.accessed} {formatDate(src.accessed, locale)}.
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
