import type { Locale } from "@/i18n/config";

export type Source = {
  title: string;
  publisher: string;
  url: string;
  /** Tanggal sumber diakses, format YYYY-MM-DD */
  accessed: string;
};

/** unreviewed = terbit atas keputusan founder, lolos cek fakta otomatis, BELUM ditinjau dokter. */
export type ReviewStatus = "draft" | "unreviewed" | "reviewed";

export type Article = {
  slug: string;
  locale: Locale;
  title: string;
  summary: string;
  topic: string; // slug dari Topic
  /** Isi artikel per bagian. Teks biasa, satu paragraf per string. */
  sections: { heading: string; paragraphs: string[] }[];
  /** Kapan harus ke dokter / IGD. Wajib ada untuk artikel gejala. */
  seekCare: string[];
  sources: Source[];
  aiAssisted: boolean;
  reviewStatus: ReviewStatus;
  reviewedBy?: string;
  publishedAt: string;
  updatedAt: string;
  /** Konten contoh untuk pengembangan, jangan dianggap informasi medis. */
  placeholder?: boolean;
};

export type Topic = {
  slug: string;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  /** Kelompok tubuh / kategori untuk indeks */
  group: string;
};
