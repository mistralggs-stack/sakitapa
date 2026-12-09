import type { Locale } from "@/i18n/config";
import type { IconName } from "@/components/Icon";

export const toolSlugs = ["bmi", "kalori", "bmr", "tdee", "protein", "tidur", "menstruasi", "konversi"] as const;
export type ToolSlug = (typeof toolSlugs)[number];

export type ToolMeta = {
  slug: ToolSlug;
  icon: IconName;
  tone: string;
  name: Record<Locale, string>;
  short: Record<Locale, string>;
  keywords: string;
};

export const tools: ToolMeta[] = [
  { slug: "bmi", icon: "scale", tone: "text-sky-600 bg-sky-50",
    name: { id: "Kalkulator BMI", en: "BMI Calculator" },
    short: { id: "Cek status berat badan & kategori", en: "Check your weight status & category" },
    keywords: "bmi imt indeks massa tubuh berat badan kemenkes asia pasifik body mass index weight" },
  { slug: "kalori", icon: "flame", tone: "text-orange-500 bg-orange-50",
    name: { id: "Kalkulator Kalori", en: "Calorie Calculator" },
    short: { id: "Hitung kebutuhan kalori harian", en: "Estimate your daily calorie needs" },
    keywords: "kalori calorie diet turun berat naik berat" },
  { slug: "bmr", icon: "activity", tone: "text-teal-600 bg-teal-50",
    name: { id: "Kalkulator BMR", en: "BMR Calculator" },
    short: { id: "Estimasi metabolisme basal", en: "Estimate your basal metabolic rate" },
    keywords: "bmr metabolisme basal basal metabolic rate" },
  { slug: "tdee", icon: "footprints", tone: "text-amber-600 bg-amber-50",
    name: { id: "Kalkulator TDEE", en: "TDEE Calculator" },
    short: { id: "Total energi harian sesuai aktivitas", en: "Total daily energy by activity" },
    keywords: "tdee energi harian aktivitas total daily energy expenditure" },
  { slug: "protein", icon: "biceps", tone: "text-yellow-600 bg-yellow-50",
    name: { id: "Kebutuhan Protein", en: "Protein Needs" },
    short: { id: "Hitung kebutuhan protein harian", en: "Estimate your daily protein" },
    keywords: "protein gizi nutrisi nutrition" },
  { slug: "tidur", icon: "moon", tone: "text-sky-500 bg-sky-50",
    name: { id: "Kalkulator Tidur", en: "Sleep Calculator" },
    short: { id: "Durasi tidur sesuai usia", en: "Recommended sleep by age" },
    keywords: "tidur sleep jam tidur insomnia" },
  { slug: "menstruasi", icon: "calendar", tone: "text-rose-500 bg-rose-50",
    name: { id: "Kalender Menstruasi", en: "Period Calendar" },
    short: { id: "Perkiraan siklus & masa subur", en: "Estimate your cycle & fertile window" },
    keywords: "menstruasi haid mens siklus masa subur ovulasi period ovulation fertile" },
  { slug: "konversi", icon: "convert", tone: "text-emerald-600 bg-emerald-50",
    name: { id: "Konversi Satuan", en: "Unit Converter" },
    short: { id: "mg/dL ke mmol/L, kg, °C, IU, dll.", en: "mg/dL to mmol/L, kg, °C, IU, etc." },
    keywords: "konversi satuan gula darah kolesterol trigliserida kreatinin mmol mg umol iu vitamin d suhu convert unit glucose cholesterol triglycerides creatinine" },
];

export const getTool = (slug: string) => tools.find((t) => t.slug === slug);
