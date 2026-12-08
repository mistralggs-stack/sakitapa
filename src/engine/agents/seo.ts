import type { ArticleDraft, Outline } from "../types";
import { site } from "@/lib/site";

/** SEO Agent (deterministik). Template judul situs menambah " | Sakitapa" (11 karakter). */
const SUFFIX = 11;

export function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return cut.replace(/\s+\S*$/, "") + "…";
}

export function seoFor(args: { slug: string; draft: ArticleDraft; plan?: Outline | null; locale?: string }) {
  const { draft, slug } = args;
  const metaTitle = clip(draft.title, 60 - SUFFIX);
  const description = clip(draft.summary.replace(/\s+/g, " "), 155);
  const words = draft.sections.flatMap((s) => s.paragraphs).join(" ").split(/\s+/).length;
  const keyword = args.plan?.targetKeyword ?? draft.title;
  const issues: string[] = [];
  if (words < 600) issues.push(`Konten tipis (${words} kata).`);
  if (!draft.title.toLowerCase().includes(keyword.toLowerCase().split(" ")[0])) issues.push("Kata kunci utama tidak ada di judul.");
  const url = `${site.url}/${args.locale ?? "id"}/articles/${slug}`;
  return {
    slug,
    metaTitle,
    description,
    keyword,
    keywords: [keyword, ...(args.plan?.headings ?? []).slice(0, 3)].map((k) => k.toLowerCase()),
    canonical: url,
    wordCount: words,
    internalLinks: args.plan?.internalLinks ?? [],
    issues,
    faqJsonLd: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: draft.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  };
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
