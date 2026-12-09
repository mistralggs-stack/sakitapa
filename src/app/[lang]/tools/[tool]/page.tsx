import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PartnerSlot } from "@/components/PartnerSlot";
import { Calculator } from "@/components/tools/Calculators";
import { getTool, toolSlugs, type ToolSlug } from "@/content/tools";
import type { Locale } from "@/i18n/config";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";

export function generateStaticParams() {
  return toolSlugs.map((tool) => ({ tool }));
}

// Penjelasan rumus dan sumbernya (nama lembaga/publikasi, ditulis sebagai teks).
const how: Record<ToolSlug, { text: Record<Locale, string>; sources: string[] }> = {
  bmi: {
    text: { id: "BMI = berat (kg) ÷ tinggi (m)². Kategori ditampilkan menurut WHO dan menurut batas yang dipakai Kemenkes RI untuk orang dewasa Indonesia.", en: "BMI = weight (kg) ÷ height (m)². Categories are shown using WHO cut-offs and the cut-offs used by Indonesia's Ministry of Health for adults." },
    sources: ["WHO: Obesity and overweight (fact sheet)", "Kemenkes RI (P2PTM): klasifikasi IMT dewasa"],
  },
  bmr: {
    text: { id: "Memakai persamaan Mifflin-St Jeor: 10 × berat (kg) + 6,25 × tinggi (cm) − 5 × usia + 5 (laki-laki) atau − 161 (perempuan).", en: "Uses the Mifflin-St Jeor equation: 10 × weight (kg) + 6.25 × height (cm) − 5 × age + 5 (male) or − 161 (female)." },
    sources: ["Mifflin MD, St Jeor ST, et al. Am J Clin Nutr. 1990;51(2):241–247"],
  },
  tdee: {
    text: { id: "TDEE = BMR (Mifflin-St Jeor) × faktor aktivitas (1,2 sampai 1,9).", en: "TDEE = BMR (Mifflin-St Jeor) × activity factor (1.2 to 1.9)." },
    sources: ["Mifflin MD, St Jeor ST, et al. Am J Clin Nutr. 1990", "FAO/WHO/UNU: Human energy requirements (2004)"],
  },
  kalori: {
    text: { id: "Kebutuhan menjaga berat = TDEE. Defisit sekitar 500 kkal/hari umumnya setara penurunan ±0,5 kg per minggu; surplus kecil (±300 kkal) untuk menaikkan berat perlahan.", en: "Maintenance = TDEE. A deficit of about 500 kcal/day is commonly used for ~0.5 kg loss per week; a small surplus (~300 kcal) for slow gain." },
    sources: ["Mifflin MD, St Jeor ST, et al. Am J Clin Nutr. 1990", "NIH NIDDK: Body Weight Planner"],
  },
  protein: {
    text: { id: "Dewasa umum 0,8 g per kg berat badan per hari. Lansia 65+ 1,0–1,2 g/kg. Orang yang rutin latihan atau atlet 1,2–2,0 g/kg.", en: "General adults 0.8 g per kg body weight per day. Adults 65+ 1.0–1.2 g/kg. People who train regularly or athletes 1.2–2.0 g/kg." },
    sources: ["National Academies: Dietary Reference Intakes (protein)", "PROT-AGE Study Group, JAMDA 2013", "ACSM/AND/DC joint position: Nutrition and Athletic Performance (2016)"],
  },
  tidur: {
    text: { id: "Durasi per kelompok usia mengikuti rekomendasi yang dirangkum CDC. Jam tidur dihitung mundur dari jam bangun, ditambah ±15 menit untuk terlelap.", en: "Durations by age group follow the recommendations summarised by the CDC. Bedtime is counted back from your wake-up time, plus ~15 minutes to fall asleep." },
    sources: ["CDC: About Sleep / How much sleep do I need?", "American Academy of Sleep Medicine", "National Sleep Foundation"],
  },
  menstruasi: {
    text: { id: "Haid berikutnya = hari pertama haid terakhir + panjang siklus. Ovulasi diperkirakan 14 hari sebelum haid berikutnya; masa subur sekitar 5 hari sebelum sampai 1 hari setelah ovulasi.", en: "Next period = first day of last period + cycle length. Ovulation is estimated 14 days before the next period; the fertile window is about 5 days before to 1 day after ovulation." },
    sources: ["ACOG: Menstruation in girls and adolescents", "Wilcox AJ, et al. N Engl J Med. 1995 (fertile window)"],
  },
  konversi: {
    text: { id: "Glukosa: 1 mmol/L = 18,016 mg/dL. Kolesterol: 1 mmol/L = 38,67 mg/dL. Trigliserida: 1 mmol/L = 88,57 mg/dL. Vitamin D: 1 mcg = 40 IU.", en: "Glucose: 1 mmol/L = 18.016 mg/dL. Cholesterol: 1 mmol/L = 38.67 mg/dL. Triglycerides: 1 mmol/L = 88.57 mg/dL. Vitamin D: 1 mcg = 40 IU." },
    sources: ["Faktor konversi SI standar laboratorium klinik", "NIH Office of Dietary Supplements: Vitamin D fact sheet"],
  },
};

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[tool]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = getTool((await params).tool);
  return t ? { title: t.name[locale], description: t.short[locale] } : {};
}

export default async function ToolPage({ params }: PageProps<"/[lang]/tools/[tool]">) {
  const locale = await resolveLocale(params);
  const ui = getUI(locale);
  const t = getTool((await params).tool);
  if (!t) notFound();
  const h = how[t.slug];
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <nav className="text-sm text-slate-500">
        <Link href={`/${locale}/tools`} className="hover:underline">{ui.tools.indexTitle}</Link> / {t.name[locale]}
      </nav>
      <header className="flex items-center gap-4">
        <span className={`grid h-14 w-14 place-items-center rounded-xl ${t.tone}`}><Icon name={t.icon} size={30} /></span>
        <div>
          <h1 className="text-3xl font-bold">{t.name[locale]}</h1>
          <p className="text-slate-600">{t.short[locale]}</p>
        </div>
      </header>
      <p className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600"><Icon name="shield" size={16} className="text-teal-600" />{ui.tools.privacy}</p>
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <Calculator slug={t.slug} locale={locale} />
      </div>
      <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">{ui.tools.note}</section>
      <section>
        <h2 className="text-lg font-semibold">{ui.tools.howTitle}</h2>
        <p className="mt-1 text-slate-700">{h.text[locale]}</p>
        <h3 className="mt-4 text-sm font-semibold text-slate-800">{ui.tools.sources}</h3>
        <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
          {h.sources.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </section>
      <PartnerSlot locale={locale} />
    </div>
  );
}
