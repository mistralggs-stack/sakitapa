import type { Seed } from "./types";
import * as mod from "./seeds/evergreen";

/** Daftar seed evergreen (ditulis agen riset konten). Toleran bila bentuknya sedikit berbeda. */
export function getSeeds(): Seed[] {
  const raw = ((mod as Record<string, unknown>).evergreenSeeds ?? (mod as Record<string, unknown>).default ?? []) as Partial<Seed>[];
  return raw
    .filter((s) => s && s.slug && s.keyword)
    .map((s) => ({
      slug: String(s.slug),
      keyword: String(s.keyword),
      title: String(s.title ?? s.keyword),
      cluster: String(s.cluster ?? "umum"),
      intent: (s.intent ?? "condition") as Seed["intent"],
      risk: (s.risk ?? "medium") as Seed["risk"],
      demandEvidence: String(s.demandEvidence ?? ""),
      medlineplusQuery: String(s.medlineplusQuery ?? s.keyword),
      authorityLinks: Array.isArray(s.authorityLinks)
        ? s.authorityLinks
        : Array.isArray((s as { authorityUrls?: string[] }).authorityUrls)
          ? (s as { authorityUrls: string[] }).authorityUrls.map((url) => ({ url, title: hostOf(url), publisher: publisherOf(url) }))
          : undefined,
      priority: typeof s.priority === "number" ? s.priority : undefined,
    }));
}

export const getSeed = (slug: string) => getSeeds().find((s) => s.slug === slug);

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
const PUBLISHERS: [RegExp, string][] = [[/kemkes\.go\.id/, "Kementerian Kesehatan RI"], [/who\.int/, "World Health Organization"],
  [/cdc\.gov/, "CDC"], [/nhs\.uk/, "NHS"], [/idai\.or\.id/, "Ikatan Dokter Anak Indonesia"], [/nih\.gov/, "National Institutes of Health"]];
const publisherOf = (url: string) => PUBLISHERS.find(([re]) => re.test(url))?.[1] ?? hostOf(url);
