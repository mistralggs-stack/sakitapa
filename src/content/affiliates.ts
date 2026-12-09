import type { Locale } from "@/i18n/config";

// Slot afiliasi. Hanya kategori di bawah ini yang boleh dipasang.
// Dilarang: obat, suplemen, herbal/jamu, susu formula bayi
// (PerBPOM 7/2026 soal promosi obat oleh individu, PP 28/2024 Pasal 33 soal susu formula).
export const allowedCategories = ["telemedicine", "lab", "fitness-gear", "sleep", "books", "health-insurance"] as const;
export type AffiliateCategory = (typeof allowedCategories)[number];

export const bannedKeywords = [
  "obat", "drug", "medicine", "suplemen", "supplement", "vitamin", "herbal", "jamu",
  "susu formula", "infant formula", "formula bayi", "pelangsing", "slimming",
];

export type Affiliate = {
  id: string;
  locale: Locale;
  category: AffiliateCategory;
  title: string;
  description: string;
  url: string;
  partner: string;
};

export const affiliates: Affiliate[] = [];

/** Buang entri yang kategorinya tidak diizinkan atau teksnya menyebut produk terlarang. */
export function isAllowedAffiliate(a: Affiliate) {
  if (!(allowedCategories as readonly string[]).includes(a.category)) return false;
  const text = `${a.title} ${a.description} ${a.partner}`.toLowerCase();
  return !bannedKeywords.some((k) => text.includes(k));
}

export const affiliatesFor = (locale: Locale) => affiliates.filter((a) => a.locale === locale && isAllowedAffiliate(a));
