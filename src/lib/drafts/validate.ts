import { topics } from "@/content/topics";
import { hasLocale } from "@/i18n/config";
import type { DraftInput } from "./types";

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

const LIMITS = { title: 200, summary: 600, sections: 20, paragraphs: 30, paragraph: 4000, sources: 20 };

export function validateDraft(body: unknown): { ok: true; draft: DraftInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const b = (body ?? {}) as Record<string, unknown>;
  if (!isStr(b.locale) || !hasLocale(b.locale)) errors.push('locale harus "id" atau "en"');
  if (!isStr(b.title) || b.title.length > LIMITS.title) errors.push(`title wajib diisi (maks ${LIMITS.title} karakter)`);
  if (!isStr(b.summary) || b.summary.length > LIMITS.summary) errors.push(`summary wajib diisi (maks ${LIMITS.summary} karakter)`);
  if (!isStr(b.topic) || !topics.some((t) => t.slug === b.topic)) errors.push("topic harus slug topik yang terdaftar");
  if (
    !Array.isArray(b.sections) ||
    b.sections.length === 0 ||
    b.sections.length > LIMITS.sections ||
    !b.sections.every(
      (s) =>
        isStr(s?.heading) &&
        Array.isArray(s?.paragraphs) &&
        s.paragraphs.length > 0 &&
        s.paragraphs.length <= LIMITS.paragraphs &&
        s.paragraphs.every((p: unknown) => isStr(p) && p.length <= LIMITS.paragraph),
    )
  )
    errors.push("sections wajib berisi minimal satu bagian {heading, paragraphs[]}");
  if (
    !Array.isArray(b.sources) ||
    b.sources.length === 0 ||
    b.sources.length > LIMITS.sources ||
    !b.sources.every(
      (s) => isStr(s?.title) && isStr(s?.publisher) && isDate(s?.accessed) && isStr(s?.url) && /^https:\/\/\S+$/.test(s.url),
    )
  )
    errors.push("sources wajib berisi minimal satu sumber {title, publisher, url (https), accessed (YYYY-MM-DD)}");
  if (b.seekCare !== undefined && (!Array.isArray(b.seekCare) || !b.seekCare.every(isStr)))
    errors.push("seekCare harus array string");
  if (b.translationKey !== undefined && (!isStr(b.translationKey) || !/^[a-z0-9-]{1,80}$/.test(b.translationKey)))
    errors.push("translationKey harus huruf kecil/angka/tanda hubung (maks 80)");
  if (errors.length) return { ok: false, errors };

  const o = (b.origin ?? {}) as Record<string, unknown>;
  const draft: DraftInput = {
    locale: b.locale as DraftInput["locale"],
    title: (b.title as string).trim(),
    summary: (b.summary as string).trim(),
    topic: b.topic as string,
    sections: (b.sections as DraftInput["sections"]).map((s) => ({ heading: s.heading.trim(), paragraphs: s.paragraphs.map((p) => p.trim()) })),
    seekCare: (b.seekCare as string[] | undefined)?.map((s) => s.trim()) ?? [],
    sources: (b.sources as DraftInput["sources"]).map(({ title, publisher, url, accessed }) => ({ title, publisher, url, accessed })),
    translationKey: b.translationKey as string | undefined,
    origin: {
      workflow: isStr(o.workflow) ? o.workflow.slice(0, 120) : undefined,
      executionId: isStr(o.executionId) ? o.executionId.slice(0, 60) : undefined,
      model: isStr(o.model) ? o.model.slice(0, 60) : undefined,
    },
  };
  return { ok: true, draft };
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
