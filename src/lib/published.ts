import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import type { Article } from "@/content/types";

/** Artikel dari database yang SUDAH terbit (status published). Draf tidak pernah dikembalikan. */
export type PublishedArticle = Article & {
  faq: { q: string; a: string }[];
  reviewerCredential?: string;
  image?: { alt: string; width: number; height: number };
  seo?: { metaTitle?: string; description?: string; keywords?: string[] };
  publishedIso: string;
  /** Slug topik mesin + kluster/intent, untuk menempatkan artikel di topik & kategori situs. */
  engineTopic?: string;
  cluster?: string | null;
  intent?: string | null;
};

const ymd = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));

export async function getPublishedArticles(locale?: Locale): Promise<PublishedArticle[]> {
  "use cache";
  cacheTag("articles");
  cacheLife("hours");
  try {
    const { query } = await import("@/lib/db");
    const rows = await query<{
      slug: string; locale: Locale; title: string; summary: string; body: { sections: Article["sections"]; seekCare: string[]; faq?: { q: string; a: string }[] };
      sources: Article["sources"]; reviewer_name: string; reviewer_credential: string; reviewed_at: Date; published_at: Date; updated_at: Date;
      image: { alt: string; width: number; height: number } | null; seo: PublishedArticle["seo"] | null; topic_slug: string | null; cluster: string | null; intent: string | null;
    }>(
      `select a.slug, a.locale, a.title, a.summary, a.body, a.sources, a.reviewer_name, a.reviewer_credential, a.reviewed_at, a.published_at, a.updated_at,
         case when a.image is null then null else jsonb_build_object('alt', a.image->>'alt', 'width', (a.image->>'width')::int, 'height', (a.image->>'height')::int) end as image,
         a.seo, t.slug as topic_slug, t.cluster, t.intent
       from articles a left join topics t on t.id = a.topic_id
       where a.status = 'published' and ($1::text is null or a.locale = $1) order by a.published_at desc`,
      [locale ?? null],
    );
    return rows.map((r) => ({
      slug: r.slug, locale: r.locale, title: r.title, summary: r.summary, topic: r.topic_slug ?? "",
      sections: (r.body.sections ?? []).map((s) => ({ heading: s.heading, paragraphs: s.paragraphs })),
      seekCare: r.body.seekCare ?? [], faq: r.body.faq ?? [],
      sources: (r.sources ?? []).map((s) => ({ title: s.title, publisher: s.publisher, url: s.url, accessed: s.accessed })),
      aiAssisted: true, reviewStatus: r.reviewer_credential ? ("reviewed" as const) : ("unreviewed" as const),
      reviewedBy: r.reviewer_credential ? r.reviewer_name : undefined, reviewerCredential: r.reviewer_credential ?? undefined,
      publishedAt: ymd(r.published_at), updatedAt: ymd(r.reviewer_credential ? r.reviewed_at : r.updated_at), publishedIso: new Date(r.published_at).toISOString(),
      image: r.image ?? undefined, seo: r.seo ?? undefined, engineTopic: r.topic_slug ?? undefined, cluster: r.cluster, intent: r.intent,
    }));
  } catch {
    // Database belum dikonfigurasi/terjangkau: situs tetap jalan dengan konten statis.
    return [];
  }
}

export async function getPublishedArticle(locale: Locale, slug: string) {
  return (await getPublishedArticles(locale)).find((a) => a.slug === slug);
}
