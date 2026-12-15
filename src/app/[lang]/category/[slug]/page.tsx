import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/ArticleCard";
import { Icon } from "@/components/Icon";
import { siteArticlesForCategory } from "@/lib/siteArticles";
import type { Locale } from "@/i18n/config";
import { resolveLocale } from "@/i18n/params";
import { getUI, type UI } from "@/i18n/ui";

const categories = ["penyakit", "nutrisi", "fitness", "berita"] as const;
type Category = (typeof categories)[number];
const label = (ui: UI, c: Category) => ({ penyakit: ui.nav.diseases, nutrisi: ui.nav.nutrition, fitness: ui.nav.fitness, berita: ui.nav.news })[c];
const isCategory = (s: string): s is Category => (categories as readonly string[]).includes(s);

export function generateStaticParams() {
  return categories.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const locale: Locale = await resolveLocale(params);
  const { slug } = await params;
  if (!isCategory(slug)) return {};
  // Kategori tanpa artikel tetap noindex; begitu ada artikel, halaman boleh diindeks.
  const has = slug !== "berita" && (await siteArticlesForCategory(locale, slug)).length > 0;
  return { title: label(getUI(locale), slug), ...(has ? {} : { robots: { index: false, follow: true } }) };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/category/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  if (!isCategory(slug)) notFound();
  const ui = getUI(locale);
  const list = slug === "berita" ? [] : await siteArticlesForCategory(locale, slug);
  if (list.length) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <h1 className="text-3xl font-bold">{label(ui, slug)}</h1>
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((a) => <ArticleCard key={a.slug} article={a} />)}
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">{label(ui, slug)}</h1>
      <p className="mt-6 text-lg font-semibold text-slate-800">{ui.category.soon}</p>
      <p className="mt-2 text-slate-600">{slug === "berita" ? ui.news.empty : ui.category.soonBody}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={`/${locale}/symptom-check`} className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 font-semibold text-white hover:bg-teal-700">
          <Icon name="stethoscope" size={18} />{ui.symptomCheck.cta}
        </Link>
        <Link href={`/${locale}/tools`} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-800 hover:border-teal-500">
          <Icon name="clipboard" size={18} />{ui.tools.title}
        </Link>
      </div>
    </div>
  );
}
