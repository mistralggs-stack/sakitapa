import type { MetadataRoute } from "next";
import { articles } from "@/content/articles";
import { tools } from "@/content/tools";
import { locales } from "@/i18n/config";
import { getPublishedArticles } from "@/lib/published";
import { site } from "@/lib/site";

/**
 * Sitemap: hanya halaman final. Draf, artikel contoh (placeholder), halaman kategori
 * yang belum selesai, pencarian, dan admin TIDAK dimasukkan.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${site.url}${p}`;
  const out: MetadataRoute.Sitemap = [];
  for (const l of locales) {
    out.push({ url: u(`/${l}`), changeFrequency: "daily", priority: 1 });
    out.push({ url: u(`/${l}/tools`), changeFrequency: "monthly", priority: 0.6 });
    for (const t of tools) out.push({ url: u(`/${l}/tools/${t.slug}`), changeFrequency: "monthly", priority: 0.7 });
    out.push({ url: u(`/${l}/topics`), changeFrequency: "weekly", priority: 0.5 });
    // Halaman topik per gejala masih noindex sampai punya artikel yang sudah ditinjau.
    out.push({ url: u(`/${l}/about`), changeFrequency: "yearly", priority: 0.2 });
    out.push({ url: u(`/${l}/disclaimer`), changeFrequency: "yearly", priority: 0.2 });
  }
  for (const a of articles.filter((x) => x.reviewStatus === "reviewed" && !x.placeholder)) {
    out.push({ url: u(`/${a.locale}/articles/${a.slug}`), lastModified: a.updatedAt, priority: 0.8 });
  }
  for (const a of await getPublishedArticles()) {
    out.push({ url: u(`/${a.locale}/articles/${a.slug}`), lastModified: a.updatedAt, priority: 0.8 });
  }
  return out;
}
