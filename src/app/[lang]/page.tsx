import { AdSlot } from "@/components/AdSlot";
import Link from "next/link";
import { HeroIllustration } from "@/components/HeroIllustration";
import { Icon, type IconName } from "@/components/Icon";
import { NewsletterForm } from "@/components/NewsletterForm";
import { PartnerSlot } from "@/components/PartnerSlot";
import { SectionHeader } from "@/components/Section";
import { readingMinutes } from "@/content/articles";
import { getSiteArticles } from "@/lib/siteArticles";
import { bodyParts } from "@/content/bodyParts";
import { latestNews } from "@/content/news";
import { referenceSources } from "@/content/sources";
import { getTopic, topics } from "@/content/topics";
import { tools } from "@/content/tools";
import type { Locale } from "@/i18n/config";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";
import { formatDate } from "@/lib/site";

const pillIcons: IconName[] = ["shield", "clipboard", "book", "leaf"];
const tryTopics = ["sakit-kepala", "demam", "batuk", "diare"];

// Kartu "segera hadir" untuk mengisi grid sampai artikel asli tersedia. Tidak bisa diklik.
const plannedArticles: { cat: Record<Locale, string>; icon: IconName; tone: string; title: Record<Locale, string> }[] = [
  { cat: { id: "Nutrisi", en: "Nutrition" }, icon: "salad", tone: "from-amber-100 to-lime-100 text-lime-700",
    title: { id: "Makan bergizi seimbang untuk daya tahan tubuh", en: "Balanced eating for a healthy immune system" } },
  { cat: { id: "Wellness", en: "Wellness" }, icon: "moon", tone: "from-sky-100 to-indigo-100 text-indigo-600",
    title: { id: "Berapa jam tidur yang ideal sesuai usia?", en: "How much sleep do you need at each age?" } },
  { cat: { id: "Gejala", en: "Symptoms" }, icon: "stethoscope", tone: "from-rose-100 to-orange-100 text-rose-600",
    title: { id: "Perut kembung: penyebab umum dan kapan ke dokter", en: "Bloating: common causes and when to see a doctor" } },
  { cat: { id: "Fitness", en: "Fitness" }, icon: "dumbbell", tone: "from-emerald-100 to-teal-100 text-teal-700",
    title: { id: "Manfaat olahraga rutin untuk jantung", en: "How regular exercise helps your heart" } },
];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const ui = getUI(locale);
  const latest = (await getSiteArticles(locale)).slice(0, 4);
  const planned = plannedArticles.slice(0, Math.max(0, 4 - latest.length));
  const news = latestNews(locale);

  return (
    <div className="full-bleed">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-white to-teal-100">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 lg:grid-cols-[1.3fr_1fr] lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
              <Icon name="sparkles" size={14} /> {ui.hero.eyebrow}
            </p>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">{ui.hero.title}</h1>
            <p className="mt-4 max-w-xl text-slate-600">{ui.hero.body}</p>
            <form action={`/${locale}/search`} method="get" role="search" className="mt-6 flex max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm focus-within:border-teal-500">
              <span className="grid place-items-center pl-4 text-slate-400"><Icon name="search" size={18} /></span>
              <label htmlFor="hero-q" className="sr-only">{ui.hero.submit}</label>
              <input id="hero-q" name="q" type="search" placeholder={ui.hero.placeholder} className="min-w-0 flex-1 px-3 py-3 text-sm outline-none" />
              <button type="submit" className="bg-teal-600 px-5 font-semibold text-white hover:bg-teal-700">{ui.hero.submit}</button>
            </form>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span className="font-semibold text-slate-800">{ui.hero.try}</span>
              {tryTopics.map((slug) => {
                const t = getTopic(slug);
                return t ? <Link key={slug} href={`/${locale}/topics/${slug}`} className="hover:text-teal-700 hover:underline">{t.name[locale]}</Link> : null;
              })}
              <Link href={`/${locale}/tools/bmi`} className="hover:text-teal-700 hover:underline">{tools[0].name[locale]}</Link>
            </p>
          </div>
          <div className="flex flex-col items-center gap-6 sm:flex-row lg:justify-end">
            <HeroIllustration title={ui.hero.illoAlt} />
            <ul className="grid w-full grid-cols-2 gap-3 sm:w-56 sm:shrink-0 sm:grid-cols-1">
              {ui.hero.pills.map((p, i) => (
                <li key={p} className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-100">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-600"><Icon name={pillIcons[i]} size={18} /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12">
        {/* BAGIAN TUBUH */}
        <section>
          <SectionHeader icon="stethoscope" title={ui.body.title} href={`/${locale}/symptom-check`} linkLabel={ui.body.seeAll} />
          <ul className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-6 lg:grid-cols-11">
            {bodyParts.map((b) => (
              <li key={b.slug}>
                <Link href={`/${locale}/symptom-check#${b.slug}`} className="flex h-full flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-4 text-center text-sm font-medium text-slate-800 transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-sm">
                  <span className={`grid h-11 w-11 place-items-center rounded-full ${b.tone}`}><Icon name={b.icon} size={22} /></span>
                  {b.name[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* HEALTH TOOLS + CEK GEJALA */}
        <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <div>
            <SectionHeader icon="activity" title={ui.tools.title} subtitle={ui.tools.subtitle} href={`/${locale}/tools`} linkLabel={ui.tools.seeAll} />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {tools.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${locale}/tools/${t.slug}`} className="flex h-full flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-sm">
                    <span className={`grid h-11 w-11 place-items-center rounded-lg ${t.tone}`}><Icon name={t.icon} size={24} /></span>
                    <span className="mt-2 font-bold text-slate-900">{t.name[locale]}</span>
                    <span className="mt-1 text-xs text-slate-600">{t.short[locale]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <aside className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100 p-6 ring-1 ring-teal-100">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
                <Icon name="stethoscope" size={26} className="text-teal-600" /> {ui.symptomCheck.title}
              </h2>
              <p className="mt-3 text-sm text-slate-700">{ui.symptomCheck.body}</p>
            </div>
            <div className="mt-6 flex items-end justify-between gap-4">
              <Link href={`/${locale}/symptom-check`} className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
                {ui.symptomCheck.cta} <Icon name="arrowRight" size={16} />
              </Link>
              <span className="grid h-20 w-20 place-items-center rounded-2xl bg-white text-teal-600 shadow-sm"><Icon name="clipboard" size={40} /></span>
            </div>
          </aside>
        </section>

        {/* ARTIKEL */}
        <section>
          <SectionHeader icon="file" title={ui.articles.title} subtitle={ui.articles.subtitle} href={`/${locale}/topics`} linkLabel={ui.articles.seeAll} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((a) => {
              const topic = getTopic(a.topic);
              return (
                <li key={a.slug}>
                  <Link href={`/${locale}/articles/${a.slug}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-teal-500 hover:shadow-sm">
                    <div className="relative grid h-32 place-items-center bg-gradient-to-br from-teal-100 to-cyan-100 text-teal-700">
                      <Icon name="stethoscope" size={44} />
                      {topic && <span className="absolute bottom-2 left-3 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{topic.name[locale]}</span>}
                      {a.placeholder && <span className="absolute right-3 top-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-xs font-semibold text-white">{ui.articles.sample}</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="font-bold leading-snug text-slate-900">{a.title}</h3>
                      <p className="mt-auto flex justify-between pt-3 text-xs text-slate-500">
                        <span>{readingMinutes(a)} {ui.articles.minRead}</span>
                        <span>{formatDate(a.updatedAt, locale)}</span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
            {planned.map((p) => (
              <li key={p.title.id} className="flex flex-col overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white">
                <div className={`relative grid h-32 place-items-center bg-gradient-to-br ${p.tone}`}>
                  <Icon name={p.icon} size={44} />
                  <span className="absolute bottom-2 left-3 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-slate-800">{p.cat[locale]}</span>
                  <span className="absolute right-3 top-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-xs font-semibold text-white">{ui.articles.comingSoon}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold leading-snug text-slate-700">{p.title[locale]}</h3>
                  <p className="mt-2 text-xs text-slate-500">{ui.articles.comingSoonBody}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <PartnerSlot locale={locale} />
        <AdSlot placement="home" label={locale === "id" ? "Iklan" : "Advertisement"} />

        {/* BERITA + TOPIK + NEWSLETTER */}
        <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <SectionHeader icon="news" title={ui.news.title} subtitle={ui.news.subtitle} />
            {news.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">{ui.news.empty}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {news.map((n) => (
                  <li key={n.url} className="py-3">
                    <a href={n.url} target="_blank" rel="noopener" className="font-semibold text-slate-900 hover:text-teal-700">{n.title}</a>
                    <p className="mt-1 text-xs text-slate-500">{n.source} · {formatDate(n.publishedAt, locale)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl bg-teal-50 p-5">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Icon name="flame" size={22} className="text-orange-500" />{ui.topics.title}</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {topics.map((t) => (
                <li key={t.slug}>
                  <Link href={`/${locale}/topics/${t.slug}`} className="flex items-center gap-1 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:border-teal-500 hover:text-teal-700">
                    <Icon name="trending" size={14} className="text-teal-600" />{t.name[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-teal-800 p-6 text-white">
            <h2 className="flex items-start gap-3 text-xl font-bold"><Icon name="mail" size={28} className="shrink-0" />{ui.newsletter.title}</h2>
            <p className="mt-3 text-sm text-teal-50">{ui.newsletter.body}</p>
            <NewsletterForm copy={ui.newsletter} />
          </div>
        </section>

        {/* SUMBER */}
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:flex-row lg:items-center">
          <div className="lg:w-72 lg:shrink-0">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Icon name="shield" size={22} className="text-teal-600" />{ui.sources.title}</h2>
            <p className="mt-1 text-xs text-slate-600">{ui.sources.body}</p>
          </div>
          <ul className="flex flex-1 flex-wrap gap-2">
            {referenceSources.map((s) => (
              <li key={s.name}>
                <a href={s.url} target="_blank" rel="noopener" className="block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-500">{s.name}</a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 lg:w-48">{ui.sources.note}</p>
        </section>
      </div>
    </div>
  );
}
