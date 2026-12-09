import { z } from "zod";

export const RiskLevel = z.enum(["low", "medium", "high"]);
export type RiskLevel = z.infer<typeof RiskLevel>;

/** Satu sumber dalam paket riset. id dipakai penulis untuk sitasi ("S1", "S2", ...). */
export const ResearchSource = z.object({
  id: z.string(),
  title: z.string(),
  publisher: z.string(),
  url: z.string().url(),
  kind: z.enum(["medlineplus", "pubmed", "authority"]),
  excerpt: z.string(),
  year: z.number().optional(),
  accessed: z.string(),
});
export type ResearchSource = z.infer<typeof ResearchSource>;

export const ResearchPackage = z.object({
  topicSlug: z.string(),
  query: z.string(),
  sources: z.array(ResearchSource),
  notes: z.array(z.string()),
  gatheredAt: z.string(),
});
export type ResearchPackage = z.infer<typeof ResearchPackage>;

export const Outline = z.object({
  intent: z.string(),
  targetKeyword: z.string(),
  workingTitle: z.string(),
  headings: z.array(z.string()),
  mustInclude: z.array(z.string()),
  internalLinks: z.array(z.object({ href: z.string(), label: z.string() })),
  wordTarget: z.tuple([z.number(), z.number()]),
});
export type Outline = z.infer<typeof Outline>;

/** Potong teks terlalu panjang di batas kalimat/kata, bukan menolak seluruh draf (hemat biaya AI). */
export function clip(max: number) {
  return (v: unknown) => {
    if (typeof v !== "string" || v.length <= max) return v;
    const cut = v.slice(0, max);
    const sentence = cut.lastIndexOf(". ");
    if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
    const word = cut.lastIndexOf(" ");
    return (word > 0 ? cut.slice(0, word) : cut).replace(/[,;:]$/, "") + "…";
  };
}

/** Output terstruktur Content Writer (divalidasi zod). */
export const ArticleDraft = z.object({
  title: z.string().min(10).max(120),
  summary: z.preprocess(clip(400), z.string().min(40).max(400)),
  sections: z.array(z.object({
    heading: z.string().min(3),
    paragraphs: z.array(z.string().min(20)).min(1),
    sourceIds: z.array(z.string()).min(1),
  })).min(4),
  seekCare: z.array(z.string().min(5)).min(2),
  faq: z.array(z.object({ q: z.string().min(5), a: z.string().min(10) })).min(2).max(6),
});
export type ArticleDraft = z.infer<typeof ArticleDraft>;

export const ClaimCheck = z.object({
  claims: z.array(z.object({
    text: z.string(),
    verdict: z.enum(["supported", "unsupported", "needs_expert"]),
    sourceIds: z.array(z.string()),
    note: z.string().optional(),
  })),
  overall: z.string(),
});
export type ClaimCheck = z.infer<typeof ClaimCheck>;

export type Seed = {
  slug: string;
  keyword: string;
  title: string;
  cluster: string;
  intent: "symptom" | "condition" | "prevention" | "nutrition" | "lifestyle";
  risk: RiskLevel;
  demandEvidence: string;
  medlineplusQuery: string;
  authorityLinks?: { title: string; publisher: string; url: string }[];
  /** 1 = prioritas tertinggi (gelombang konten pertama). */
  priority?: number;
};
