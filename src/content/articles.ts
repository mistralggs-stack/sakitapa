import type { Locale } from "@/i18n/config";
import type { Article } from "./types";

// Sementara artikel disimpan di file ini. Nanti bisa dipindah ke database/CMS
// (misalnya Supabase) yang diisi lewat webhook n8n setelah ditinjau.
export const articles: Article[] = [
  {
    slug: "contoh-demam-pada-orang-dewasa",
    locale: "id",
    title: "Demam pada Orang Dewasa: Yang Perlu Diketahui",
    summary:
      "Artikel contoh untuk menunjukkan template. Isinya harus ditulis ulang dan ditinjau tenaga kesehatan sebelum diterbitkan.",
    topic: "demam",
    sections: [
      {
        heading: "Apa itu demam?",
        paragraphs: [
          "Demam adalah naiknya suhu tubuh di atas normal. Umumnya demam merupakan tanda tubuh sedang melawan infeksi.",
        ],
      },
      {
        heading: "Perawatan di rumah",
        paragraphs: [
          "Istirahat yang cukup dan minum cukup cairan. Ikuti petunjuk pada kemasan obat atau saran apoteker bila menggunakan obat penurun demam.",
        ],
      },
    ],
    seekCare: [
      "Demam disertai sesak napas, nyeri dada, kaku leher, atau kebingungan.",
      "Demam tidak turun lebih dari beberapa hari.",
      "Muncul ruam, bintik merah, atau perdarahan.",
    ],
    sources: [
      {
        title: "Fever",
        publisher: "MedlinePlus (U.S. National Library of Medicine)",
        url: "https://medlineplus.gov/fever.html",
        accessed: "2026-12-07",
      },
    ],
    aiAssisted: true,
    reviewStatus: "draft",
    publishedAt: "2026-12-07",
    updatedAt: "2026-12-07",
    placeholder: true,
  },
  {
    slug: "sample-fever-in-adults",
    locale: "en",
    title: "Fever in Adults: What to Know",
    summary:
      "Sample article to show the template. Its content must be rewritten and reviewed by a health professional before publishing.",
    topic: "demam",
    sections: [
      {
        heading: "What is a fever?",
        paragraphs: [
          "A fever is a rise in body temperature above normal. It is usually a sign that the body is fighting an infection.",
        ],
      },
      {
        heading: "Care at home",
        paragraphs: [
          "Get plenty of rest and drink enough fluids. If you use medicine to lower a fever, follow the label or a pharmacist's advice.",
        ],
      },
    ],
    seekCare: [
      "Fever with shortness of breath, chest pain, a stiff neck, or confusion.",
      "Fever that lasts more than a few days.",
      "A rash, red spots, or bleeding appears.",
    ],
    sources: [
      {
        title: "Fever",
        publisher: "MedlinePlus (U.S. National Library of Medicine)",
        url: "https://medlineplus.gov/fever.html",
        accessed: "2026-12-07",
      },
    ],
    aiAssisted: true,
    reviewStatus: "draft",
    publishedAt: "2026-12-07",
    updatedAt: "2026-12-07",
    placeholder: true,
  },
];

export function getArticle(locale: Locale, slug: string) {
  return articles.find((a) => a.locale === locale && a.slug === slug);
}

export function articlesForTopic(locale: Locale, topicSlug: string) {
  return articles.filter((a) => a.locale === locale && a.topic === topicSlug);
}

export function latestArticles(locale: Locale, limit = 6) {
  return articles
    .filter((a) => a.locale === locale)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

/** Perkiraan waktu baca (menit), ~200 kata per menit. */
export function readingMinutes(article: Article) {
  const text = [article.summary, ...article.sections.flatMap((s) => [s.heading, ...s.paragraphs]), ...article.seekCare].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).length / 200));
}
