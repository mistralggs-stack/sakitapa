import type { Locale } from "@/i18n/config";
import type { Source } from "@/content/types";

/** Status tinjauan draf. Draf TIDAK pernah terbit otomatis. */
export type DraftStatus = "pending" | "approved" | "rejected";

export type DraftInput = {
  locale: Locale;
  title: string;
  summary: string;
  topic: string;
  sections: { heading: string; paragraphs: string[] }[];
  seekCare?: string[];
  sources: Source[];
  /** Kunci yang sama untuk versi id & en dari satu artikel. */
  translationKey?: string;
  /** Info dari n8n (nama workflow, execution id, model) untuk jejak audit. */
  origin?: { workflow?: string; executionId?: string; model?: string };
};

export type Draft = DraftInput & {
  id: string;
  slug: string;
  status: DraftStatus;
  aiAssisted: true;
  createdAt: string;
  updatedAt: string;
  reviewNote?: string;
};
