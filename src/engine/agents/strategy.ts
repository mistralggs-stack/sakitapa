import { Outline, type Seed } from "../types";

/** Content Strategist (deterministik): niat pencarian → kerangka artikel + tautan internal. */
const TEMPLATES: Record<Seed["intent"], string[]> = {
  symptom: ["Apa itu {k}?", "Penyebab umum {k}", "Gejala yang sering menyertai", "Cara meredakan di rumah", "Pencegahan", "Kapan harus ke dokter"],
  condition: ["Apa itu {k}?", "Penyebab dan faktor risiko", "Gejala {k}", "Diagnosis oleh tenaga kesehatan", "Pengobatan secara umum", "Pencegahan dan gaya hidup", "Kapan harus ke dokter"],
  prevention: ["Mengapa {k} penting", "Siapa yang perlu memperhatikan", "Langkah pencegahan yang terbukti", "Mitos dan fakta", "Kapan harus ke dokter"],
  nutrition: ["Mengenal {k}", "Manfaat bagi tubuh menurut bukti", "Kebutuhan harian secara umum", "Sumber makanan", "Hal yang perlu diwaspadai", "Kapan harus ke dokter"],
  lifestyle: ["Mengapa {k} berpengaruh pada kesehatan", "Rekomendasi umum menurut pedoman", "Tips praktis sehari-hari", "Kesalahan yang sering terjadi", "Kapan harus ke dokter"],
};

const TOOL_LINKS: { match: RegExp; href: string; label: string }[] = [
  { match: /berat|obes|bmi|diet|gizi|kalori|diabetes|hipertensi|kolesterol/i, href: "/id/tools/bmi", label: "Kalkulator BMI" },
  { match: /kalori|diet|berat|gizi/i, href: "/id/tools/kalori", label: "Kalkulator Kalori" },
  { match: /protein|otot|gizi/i, href: "/id/tools/protein", label: "Kebutuhan Protein" },
  { match: /tidur|insomnia|lelah/i, href: "/id/tools/tidur", label: "Kalkulator Tidur" },
  { match: /haid|menstruasi|subur|ovulasi|pms/i, href: "/id/tools/menstruasi", label: "Kalender Menstruasi" },
  { match: /gula darah|kolesterol|diabetes/i, href: "/id/tools/konversi", label: "Konversi Satuan" },
];

export function outline(seed: Pick<Seed, "keyword" | "title" | "intent" | "cluster">, relatedTopics: { slug: string; title: string }[] = []) {
  const k = seed.keyword;
  const headings = (TEMPLATES[seed.intent] ?? TEMPLATES.condition).map((h) => h.replace("{k}", k));
  const internalLinks = [
    ...TOOL_LINKS.filter((t) => t.match.test(`${k} ${seed.cluster}`)).map(({ href, label }) => ({ href, label })),
    ...relatedTopics.slice(0, 3).map((t) => ({ href: `/id/articles/${t.slug}`, label: t.title })),
  ].slice(0, 5);
  return Outline.parse({
    intent: seed.intent,
    targetKeyword: k,
    workingTitle: seed.title,
    headings,
    mustInclude: ["Bagian 'Kapan harus ke dokter' dengan tanda bahaya yang jelas", "Bahasa awam, kalimat pendek", "Tanpa dosis obat dan tanpa merek"],
    internalLinks,
    wordTarget: [900, 1300],
  });
}
