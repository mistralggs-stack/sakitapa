import type { Locale } from "@/i18n/config";
import type { IconName } from "@/components/Icon";

export type BodyPart = {
  slug: string;
  name: Record<Locale, string>;
  icon: IconName;
  /** Warna latar ikon (kelas Tailwind) */
  tone: string;
  /** Slug topik gejala yang terkait */
  topics: string[];
};

export const bodyParts: BodyPart[] = [
  { slug: "kepala", name: { id: "Kepala", en: "Head" }, icon: "brain", tone: "bg-violet-100 text-violet-600", topics: ["sakit-kepala", "pusing"] },
  { slug: "mata", name: { id: "Mata", en: "Eyes" }, icon: "eye", tone: "bg-sky-100 text-sky-600", topics: [] },
  { slug: "telinga", name: { id: "Telinga", en: "Ears" }, icon: "ear", tone: "bg-amber-100 text-amber-600", topics: [] },
  { slug: "hidung", name: { id: "Hidung", en: "Nose" }, icon: "wind", tone: "bg-orange-100 text-orange-600", topics: ["pilek"] },
  { slug: "tenggorokan", name: { id: "Tenggorokan", en: "Throat" }, icon: "mic", tone: "bg-rose-100 text-rose-600", topics: ["batuk"] },
  { slug: "pernapasan", name: { id: "Pernapasan", en: "Breathing" }, icon: "lungs", tone: "bg-pink-100 text-pink-600", topics: ["batuk", "pilek"] },
  { slug: "jantung", name: { id: "Jantung", en: "Heart" }, icon: "heartPulse", tone: "bg-red-100 text-red-600", topics: [] },
  { slug: "pencernaan", name: { id: "Pencernaan", en: "Digestion" }, icon: "soup", tone: "bg-orange-100 text-orange-700", topics: ["diare", "mual-muntah", "sakit-perut"] },
  { slug: "sendi", name: { id: "Sendi", en: "Joints" }, icon: "bone", tone: "bg-cyan-100 text-cyan-700", topics: ["nyeri-sendi"] },
  { slug: "kulit", name: { id: "Kulit", en: "Skin" }, icon: "hand", tone: "bg-yellow-100 text-yellow-700", topics: ["ruam-kulit"] },
  { slug: "lainnya", name: { id: "Lainnya", en: "Other" }, icon: "grid", tone: "bg-teal-100 text-teal-700", topics: ["demam"] },
];

export const getBodyPart = (slug: string) => bodyParts.find((b) => b.slug === slug);
