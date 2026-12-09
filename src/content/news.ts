import type { Locale } from "@/i18n/config";

// Berita hanya diisi ringkasan dari sumber resmi yang sudah diperiksa.
// Jangan mengarang berita, angka, atau jumlah pembaca.
export type NewsItem = {
  locale: Locale;
  title: string;
  /** Nama lembaga sumber, misalnya "Kemenkes RI" */
  source: string;
  /** Tautan ke berita asli */
  url: string;
  publishedAt: string; // YYYY-MM-DD
};

export const news: NewsItem[] = [];

export const latestNews = (locale: Locale, limit = 3) =>
  news.filter((n) => n.locale === locale).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
