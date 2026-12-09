import { AdSlot } from "@/components/AdSlot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/Disclaimer";
import { articles, getArticle } from "@/content/articles";
import type { Article } from "@/content/types";
import { getTopic } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";
import { fill, formatDate, site } from "@/lib/site";
import { getPublishedArticle, type PublishedArticle } from "@/lib/published";
import type { Locale } from "@/i18n/config";

/** Artikel statis (file) atau artikel terbit dari database. Draf database tidak pernah dirender. */
async function findArticle(locale: Locale, slug: string): Promise<(Article | PublishedArticle) | undefined> {
  return getArticle(locale, slug) ?? (await getPublishedArticle(locale, slug));
}

export function generateStaticParams({ params }: { params: { lang: string } }) {
  return articles.filter((a) => a.locale === params.lang).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/articles/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const article = await findArticle(locale, (await params).slug);
  if (!article) return {};
  const seo = "seo" in article ? article.seo : undefined;
  return {
    title: seo?.metaTitle ?? article.title,
    description: seo?.description ?? article.summary,
    alternates: { canonical: `${site.url}/${locale}/articles/${article.slug}` },
    openGraph: "image" in article && article.image ? { images: [{ url: `${site.url}/media/articles/${article.slug}.svg`, width: article.image.width, height: article.image.height, alt: article.image.alt }] } : undefined,
    // Draf tidak diindeks mesin pencari. Artikel terbit (termasuk yang belum ditinjau dokter) boleh diindeks.
    robots: article.reviewStatus === "draft" ? { index: false, follow: false } : undefined,
  };
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/articles/[slug]">) {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale).article;
  const article = await findArticle(locale, (await params).slug);
  if (!article) notFound();
  const topic = getTopic(article.topic);
  const faq = "faq" in article ? article.faq : [];
  const jsonLd = article.reviewStatus !== "draft" && !article.placeholder ? {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    headline: article.title,
    description: article.summary,
    inLanguage: locale,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    ...(article.reviewStatus === "reviewed" ? { lastReviewed: article.updatedAt } : {}),
    ...(article.reviewedBy ? { reviewedBy: { "@type": "Person", name: article.reviewedBy } } : {}),
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    citation: article.sources.map((s) => s.url),
    ...(faq.length ? { mainEntity: { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } } : {}),
  } : null;

  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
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
          ) : article.reviewStatus === "unreviewed" ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">{d.unreviewed}</span>
          ) : (
            <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-900">{d.draft}</span>
          )}
          {article.aiAssisted && <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{d.ai}</span>}
        </div>
      </header>

      {article.placeholder && (
        <p className="rounded-lg border border-dashed border-rose-400 bg-rose-50 p-4 text-sm text-rose-900">{d.placeholder}</p>
      )}

      {article.reviewStatus === "unreviewed" && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{d.unreviewedNote}</p>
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

      {faq.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">FAQ</h2>
          {faq.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold">{f.q}</h3>
              <p className="text-slate-800">{f.a}</p>
            </div>
          ))}
        </section>
      )}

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
      {article.reviewStatus === "reviewed" && !article.placeholder && <AdSlot placement="articleBottom" label={locale === "id" ? "Iklan" : "Advertisement"} />}
    </article>
  );
}
