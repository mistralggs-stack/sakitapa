import type { Locale } from "@/i18n/config";
import { articles as staticArticles } from "@/content/articles";
import type { Article } from "@/content/types";
import { getPublishedArticles, type PublishedArticle } from "@/lib/published";

/** Kategori menu situs. */
export type SiteCategory = "penyakit" | "nutrisi" | "fitness";

/**
 * Topik gejala di situs -> slug topik mesin yang relevan. Satu artikel boleh muncul di beberapa topik.
 * Slug yang sama dengan topik situs otomatis cocok.
 */
const SITE_TOPIC_MAP: Record<string, string[]> = {
  demam: ["tipes", "demam-berdarah", "flu", "campak", "flu-singapura", "malaria"],
  batuk: ["gejala-tbc", "ispa", "pneumonia", "flu"],
  pilek: ["flu", "ispa", "rinitis-alergi"],
  "sakit-kepala": ["migrain"],
  pusing: ["vertigo", "dehidrasi", "anemia", "hipertensi"],
  diare: ["dehidrasi", "keracunan-makanan"],
  "mual-muntah": ["maag", "asam-lambung-gerd", "keracunan-makanan", "mabuk-perjalanan"],
  "sakit-perut": ["maag", "sembelit", "nyeri-haid", "asam-lambung-gerd"],
  "ruam-kulit": ["campak", "flu-singapura", "biduran", "eksim", "kudis", "panu"],
  "nyeri-sendi": ["asam-urat", "pola-makan-asam-urat", "osteoartritis"],
};

export function siteTopicsFor(engineSlug: string): string[] {
  return Object.entries(SITE_TOPIC_MAP)
    .filter(([site, list]) => site === engineSlug || list.includes(engineSlug))
    .map(([site]) => site);
}

const FITNESS = new Set(["aktivitas-fisik", "jam-tidur-ideal", "insomnia", "olahraga-pemula", "jalan-kaki", "latihan-kekuatan", "peregangan", "olahraga-jantung"]);

export function categoryFor(engineSlug: string, cluster?: string | null, intent?: string | null): SiteCategory {
  if (FITNESS.has(engineSlug) || cluster === "Kebugaran" || cluster === "Gaya Hidup" || cluster === "Tidur") return "fitness";
  if (cluster === "Gizi" || intent === "nutrition") return "nutrisi";
  return "penyakit";
}

export type SiteArticle = (Article | PublishedArticle) & { siteTopics: string[]; category: SiteCategory };

/** Semua artikel yang tampil di situs: terbit dari database + artikel statis yang bukan draf/contoh. Terbaru dulu. */
export async function getSiteArticles(locale: Locale): Promise<SiteArticle[]> {
  const db = (await getPublishedArticles(locale)).map((a) => {
    const engineSlug = a.engineTopic ?? a.slug;
    const siteTopics = siteTopicsFor(engineSlug);
    return { ...a, topic: siteTopics[0] ?? a.topic, siteTopics, category: categoryFor(engineSlug, a.cluster, a.intent) };
  });
  const seen = new Set(db.map((a) => a.slug));
  const st = staticArticles
    .filter((a) => a.locale === locale && !a.placeholder && a.reviewStatus !== "draft" && !seen.has(a.slug))
    .map((a) => ({ ...a, siteTopics: [a.topic], category: "penyakit" as const }));
  return [...db, ...st].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function siteArticlesForTopic(locale: Locale, siteTopic: string) {
  return (await getSiteArticles(locale)).filter((a) => a.siteTopics.includes(siteTopic));
}

export async function siteArticlesForCategory(locale: Locale, category: SiteCategory) {
  return (await getSiteArticles(locale)).filter((a) => a.category === category);
}
