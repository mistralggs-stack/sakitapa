import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import { Disclaimer } from "@/components/Disclaimer";
import { latestArticles } from "@/content/articles";
import { topics } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale);
  const latest = latestArticles(locale);
  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-teal-700 px-6 py-12 text-white">
        <h1 className="text-3xl font-bold sm:text-4xl">{d.home.heading}</h1>
        <p className="mt-3 max-w-2xl text-lg text-teal-50">{d.tagline}</p>
        <Link href={`/${locale}/topics`} className="mt-6 inline-block rounded-lg bg-white px-5 py-3 font-semibold text-teal-800 hover:bg-teal-50">
          {d.home.cta}
        </Link>
      </section>

      <Disclaimer locale={locale} />

      <section>
        <h2 className="text-2xl font-bold">{d.home.topics}</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {topics.map((t) => (
            <li key={t.slug}>
              <Link href={`/${locale}/topics/${t.slug}`} className="block rounded-lg border border-slate-200 bg-white px-4 py-3 text-center font-medium hover:border-teal-500">
                {t.name[locale]}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-2xl font-bold">{d.home.latest}</h2>
        {latest.length === 0 ? (
          <p className="mt-4 text-slate-600">{d.home.none}</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {latest.map((a) => <ArticleCard key={a.slug} article={a} />)}
          </div>
        )}
      </section>
    </div>
  );
}
