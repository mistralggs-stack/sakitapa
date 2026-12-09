import type { Locale } from "@/i18n/config";
import type { Topic } from "./types";

// Daftar awal topik gejala. Slug sama untuk semua bahasa.
export const topics: Topic[] = [
  { slug: "demam", group: "Umum",
    name: { id: "Demam", en: "Fever" },
    description: { id: "Suhu tubuh di atas normal, sering tanda tubuh melawan infeksi.", en: "A higher than normal body temperature, often a sign the body is fighting infection." } },
  { slug: "batuk", group: "Pernapasan",
    name: { id: "Batuk", en: "Cough" },
    description: { id: "Refleks tubuh untuk membersihkan saluran napas.", en: "The body's reflex to clear the airways." } },
  { slug: "pilek", group: "Pernapasan",
    name: { id: "Pilek & Hidung Tersumbat", en: "Runny or Blocked Nose" },
    description: { id: "Hidung berair atau tersumbat, sering karena flu biasa atau alergi.", en: "A runny or stuffy nose, often from a common cold or allergies." } },
  { slug: "sakit-kepala", group: "Saraf",
    name: { id: "Sakit Kepala", en: "Headache" },
    description: { id: "Nyeri di area kepala dengan berbagai penyebab.", en: "Pain in the head with many possible causes." } },
  { slug: "pusing", group: "Saraf",
    name: { id: "Pusing", en: "Dizziness" },
    description: { id: "Rasa melayang, berputar, atau tidak seimbang.", en: "Feeling lightheaded, spinning, or off balance." } },
  { slug: "diare", group: "Pencernaan",
    name: { id: "Diare", en: "Diarrhoea" },
    description: { id: "Buang air besar cair lebih sering dari biasanya.", en: "Loose, watery stools more often than usual." } },
  { slug: "mual-muntah", group: "Pencernaan",
    name: { id: "Mual & Muntah", en: "Nausea & Vomiting" },
    description: { id: "Rasa ingin muntah atau mengeluarkan isi lambung.", en: "Feeling sick or bringing up stomach contents." } },
  { slug: "sakit-perut", group: "Pencernaan",
    name: { id: "Sakit Perut", en: "Stomach Ache" },
    description: { id: "Nyeri di area perut, dari ringan hingga berat.", en: "Pain in the belly, from mild to severe." } },
  { slug: "ruam-kulit", group: "Kulit",
    name: { id: "Ruam Kulit", en: "Skin Rash" },
    description: { id: "Perubahan warna, bintik, atau gatal pada kulit.", en: "Changes in skin colour, spots, or itching." } },
  { slug: "nyeri-sendi", group: "Otot & Tulang",
    name: { id: "Nyeri Sendi", en: "Joint Pain" },
    description: { id: "Nyeri, kaku, atau bengkak pada persendian.", en: "Pain, stiffness, or swelling in the joints." } },
];

export function getTopic(slug: string) {
  return topics.find((t) => t.slug === slug);
}

export function topicsByGroup(locale: Locale) {
  const groups = new Map<string, Topic[]>();
  for (const t of [...topics].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale))) {
    groups.set(t.group, [...(groups.get(t.group) ?? []), t]);
  }
  return [...groups.entries()];
}
