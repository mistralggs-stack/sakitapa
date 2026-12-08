// Rumus murni untuk kalkulator kesehatan sakitapa (tanpa React, tanpa I/O).
// Semua fungsi deterministik dan berjalan di perangkat pengguna.
// Rujukan dan catatan audit: docs/tools-audit.md

import type { Locale } from "@/i18n/config";

export type Msg = Record<Locale, string>;
export type Sex = "m" | "f";

/* ====================================================================== */
/* Parsing & validasi input                                               */
/* ====================================================================== */

/**
 * Mengubah teks input menjadi angka. Menerima koma ATAU titik sebagai pemisah
 * desimal ("70,5" dan "70.5" → 70.5). Menolak teks campuran ("70kg"), pemisah
 * ganda ("1.000,5"), notasi eksponen, Infinity, dan string kosong → NaN.
 */
export function parseDecimal(raw: string | null | undefined): number {
  if (typeof raw !== "string") return NaN;
  const s = raw.trim().replace(/\s+/g, "");
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(s)) return NaN;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

export type Parsed = { ok: true; value: number } | { ok: false; error: Msg };

export type FieldSpec = {
  label: Msg;
  min: number;
  max: number;
  unit?: Msg;
  integer?: boolean;
};

const fmtLimit = (n: number, locale: Locale) => String(n).replace(".", locale === "id" ? "," : ".");

/** Validasi satu kolom angka; pesan galat dwibahasa. */
export function validateNumber(raw: string, spec: FieldSpec): Parsed {
  const s = (raw ?? "").trim();
  if (s === "") {
    return { ok: false, error: { id: `${spec.label.id} belum diisi.`, en: `${spec.label.en} is required.` } };
  }
  const n = parseDecimal(s);
  if (Number.isNaN(n)) {
    return {
      ok: false,
      error: {
        id: `${spec.label.id} harus berupa angka (contoh: 70,5).`,
        en: `${spec.label.en} must be a number (e.g. 70.5).`,
      },
    };
  }
  if (spec.integer && !Number.isInteger(n)) {
    return { ok: false, error: { id: `${spec.label.id} harus bilangan bulat.`, en: `${spec.label.en} must be a whole number.` } };
  }
  if (n < spec.min || n > spec.max) {
    const u = (l: Locale) => (spec.unit ? ` ${spec.unit[l]}` : "");
    return {
      ok: false,
      error: {
        id: `${spec.label.id} harus antara ${fmtLimit(spec.min, "id")}–${fmtLimit(spec.max, "id")}${u("id")}.`,
        en: `${spec.label.en} must be between ${fmtLimit(spec.min, "en")} and ${fmtLimit(spec.max, "en")}${u("en")}.`,
      },
    };
  }
  return { ok: true, value: n };
}

/** Batas masuk akal untuk alat dewasa. Di luar rentang ini dianggap salah ketik. */
export const FIELDS = {
  weightKg: { label: { id: "Berat badan", en: "Weight" }, min: 20, max: 400, unit: { id: "kg", en: "kg" } },
  heightCm: { label: { id: "Tinggi badan", en: "Height" }, min: 100, max: 250, unit: { id: "cm", en: "cm" } },
  // Mifflin-St Jeor divalidasi pada usia 19–78; alat ini untuk dewasa 18–100.
  ageAdult: { label: { id: "Usia", en: "Age" }, min: 18, max: 100, unit: { id: "tahun", en: "years" }, integer: true },
  cycleDays: { label: { id: "Panjang siklus", en: "Cycle length" }, min: 21, max: 45, unit: { id: "hari", en: "days" }, integer: true },
  periodDays: { label: { id: "Lama haid", en: "Period length" }, min: 1, max: 10, unit: { id: "hari", en: "days" }, integer: true },
} satisfies Record<string, FieldSpec>;

/** Kumpulkan galat dari beberapa hasil validasi. */
export function collectErrors(...parsed: Parsed[]): Msg[] {
  return parsed.flatMap((p) => (p.ok ? [] : [p.error]));
}

export const roundTo = (x: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round((x + Number.EPSILON) * f) / f;
};

/* ====================================================================== */
/* BMI / IMT                                                              */
/* ====================================================================== */

/** BMI = kg / m². */
export function bmi(kg: number, cm: number): number {
  if (!(kg > 0) || !(cm > 0)) return NaN;
  const m = cm / 100;
  return kg / (m * m);
}

// Klasifikasi memakai BMI yang dibulatkan 1 desimal (angka yang dilihat pengguna),
// supaya kategori selalu konsisten dengan angka yang ditampilkan.

export type WhoClass = "under" | "normal" | "over" | "obese";
/** WHO (dewasa): <18,5 | 18,5–24,9 | 25,0–29,9 | ≥30,0. */
export function whoBmiClass(value: number): WhoClass {
  const b = roundTo(value, 1);
  if (b < 18.5) return "under";
  if (b < 25) return "normal";
  if (b < 30) return "over";
  return "obese";
}

export type KemenkesClass = "thinSevere" | "thinMild" | "normal" | "fatMild" | "fatSevere";
/**
 * Kemenkes RI (P2PTM, tabel ambang batas IMT dewasa):
 * <17,0 kurus berat | 17,0–18,4 kurus ringan | 18,5–25,0 normal | 25,1–27,0 gemuk ringan | >27,0 gemuk berat.
 */
export function kemenkesBmiClass(value: number): KemenkesClass {
  const b = roundTo(value, 1);
  if (b < 17) return "thinSevere";
  if (b < 18.5) return "thinMild";
  if (b <= 25) return "normal";
  if (b <= 27) return "fatMild";
  return "fatSevere";
}

export type AsiaPacificClass = "under" | "normal" | "atRisk" | "obese1" | "obese2";
/**
 * WHO WPRO/IASO/IOTF 2000 (Asia-Pasifik): <18,5 | 18,5–22,9 | 23,0–24,9 | 25,0–29,9 | ≥30,0.
 * Menurut sumber sekunder juga dipakai PNPK Tata Laksana Obesitas Dewasa (KMK HK.01.07/MENKES/509/2025).
 */
export function asiaPacificBmiClass(value: number): AsiaPacificClass {
  const b = roundTo(value, 1);
  if (b < 18.5) return "under";
  if (b < 23) return "normal";
  if (b < 25) return "atRisk";
  if (b < 30) return "obese1";
  return "obese2";
}

export const whoLabels: Record<WhoClass, Msg> = {
  under: { id: "Berat badan kurang", en: "Underweight" },
  normal: { id: "Normal", en: "Healthy weight" },
  over: { id: "Berat badan berlebih", en: "Overweight" },
  obese: { id: "Obesitas", en: "Obesity" },
};
export const kemenkesLabels: Record<KemenkesClass, Msg> = {
  thinSevere: { id: "Kurus (kekurangan berat badan tingkat berat)", en: "Thin (severe underweight)" },
  thinMild: { id: "Kurus (kekurangan berat badan tingkat ringan)", en: "Thin (mild underweight)" },
  normal: { id: "Normal", en: "Normal" },
  fatMild: { id: "Gemuk (kelebihan berat badan tingkat ringan)", en: "Overweight (mild)" },
  fatSevere: { id: "Gemuk (kelebihan berat badan tingkat berat / obesitas)", en: "Overweight (severe / obesity)" },
};
export const asiaPacificLabels: Record<AsiaPacificClass, Msg> = {
  under: { id: "Berat badan kurang", en: "Underweight" },
  normal: { id: "Normal", en: "Normal" },
  atRisk: { id: "Berat badan lebih (berisiko)", en: "Overweight (at risk)" },
  obese1: { id: "Obesitas I", en: "Obesity class I" },
  obese2: { id: "Obesitas II", en: "Obesity class II" },
};

/** Rentang berat normal WHO (BMI 18,5–24,9) untuk tinggi tertentu, dalam kg. */
export function healthyWeightRange(cm: number): [number, number] {
  const m = cm / 100;
  return [18.5 * m * m, 24.9 * m * m];
}

/* ====================================================================== */
/* BMR, TDEE, kalori                                                      */
/* ====================================================================== */

/** Mifflin-St Jeor (1990): 10·kg + 6,25·cm − 5·usia + 5 (pria) / −161 (wanita). kkal/hari. */
export function bmrMifflin(sex: Sex, kg: number, cm: number, age: number): number {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === "m" ? 5 : -161);
}

/** Faktor aktivitas konvensional untuk dikalikan dengan BMR. */
export const activityLevels = [
  { value: "1.2", factor: 1.2, id: "Jarang bergerak (kerja duduk, tanpa olahraga)", en: "Sedentary (desk job, no exercise)" },
  { value: "1.375", factor: 1.375, id: "Ringan (olahraga 1–3 hari/minggu)", en: "Light (exercise 1–3 days/week)" },
  { value: "1.55", factor: 1.55, id: "Sedang (olahraga 3–5 hari/minggu)", en: "Moderate (exercise 3–5 days/week)" },
  { value: "1.725", factor: 1.725, id: "Berat (olahraga 6–7 hari/minggu)", en: "Hard (exercise 6–7 days/week)" },
  { value: "1.9", factor: 1.9, id: "Sangat berat (kerja fisik + latihan berat)", en: "Very hard (physical job + hard training)" },
] as const;

/** Ambil faktor aktivitas dari nilai select; nilai asing → NaN (tidak dipercaya mentah-mentah). */
export function activityFactor(value: string): number {
  return activityLevels.find((a) => a.value === value)?.factor ?? NaN;
}

export function tdee(bmr: number, factor: number): number {
  return bmr * factor;
}

/** Defisit 500 kkal ≈ turun ±0,5 kg/minggu; surplus 300 kkal untuk naik perlahan. */
export const CALORIE_DEFICIT = 500;
export const CALORIE_SURPLUS = 300;
/** Batas bawah asupan tanpa pengawasan medis yang lazim dipakai (NIH/NHLBI): 1.200 wanita, 1.500 pria. */
export const MIN_UNSUPERVISED_KCAL: Record<Sex, number> = { f: 1200, m: 1500 };

export function calorieTargets(tdeeKcal: number) {
  return { maintain: tdeeKcal, lose: tdeeKcal - CALORIE_DEFICIT, gain: tdeeKcal + CALORIE_SURPLUS };
}

/** True bila target turun berat di bawah BMR atau di bawah batas minimum tanpa pengawasan. */
export function loseTargetNeedsSupervision(sex: Sex, bmrKcal: number, tdeeKcal: number): boolean {
  const lose = tdeeKcal - CALORIE_DEFICIT;
  return lose < bmrKcal || lose < MIN_UNSUPERVISED_KCAL[sex];
}

/* ====================================================================== */
/* Protein                                                                */
/* ====================================================================== */

export type ProteinGroup = "adult" | "older" | "active";
/** g/kg/hari: RDA dewasa 0,8 (IOM); lansia 65+ 1,0–1,2 (PROT-AGE); latihan rutin/atlet 1,2–2,0 (ACSM/AND/DC 2016). */
export const PROTEIN_G_PER_KG: Record<ProteinGroup, [number, number]> = {
  adult: [0.8, 0.8],
  older: [1.0, 1.2],
  active: [1.2, 2.0],
};

export function proteinRange(kg: number, group: ProteinGroup): [number, number] {
  const r = PROTEIN_G_PER_KG[group];
  return [kg * r[0], kg * r[1]];
}

/** AKG protein dewasa (Permenkes No. 28/2019), g/hari: 19–64 th dan 65+ th. */
export const AKG_PROTEIN = {
  m: { "19-64": 65, "65+": 64 },
  f: { "19-64": 60, "65+": 58 },
} as const;

/* ====================================================================== */
/* Tidur                                                                  */
/* ====================================================================== */

/**
 * Rekomendasi durasi tidur per 24 jam (tabel CDC, merangkum NSF 2015 — Hirshkowitz;
 * AASM pediatri 2016 — Paruthi; AASM/SRS dewasa 2015 — Watson).
 * Catatan: CDC menulis 18–60 th "7 jam atau lebih"; batas atas 9 jam di sini dari NSF (26–64 th: 7–9 jam).
 */
export const sleepTable = [
  { id: "0–3 bulan", en: "0–3 months", min: 14, max: 17, naps: true },
  { id: "4–12 bulan", en: "4–12 months", min: 12, max: 16, naps: true },
  { id: "1–2 tahun", en: "1–2 years", min: 11, max: 14, naps: true },
  { id: "3–5 tahun", en: "3–5 years", min: 10, max: 13, naps: true },
  { id: "6–12 tahun", en: "6–12 years", min: 9, max: 12, naps: false },
  { id: "13–17 tahun", en: "13–17 years", min: 8, max: 10, naps: false },
  { id: "18–60 tahun", en: "18–60 years", min: 7, max: 9, naps: false },
  { id: "61–64 tahun", en: "61–64 years", min: 7, max: 9, naps: false },
  { id: "65 tahun ke atas", en: "65 and over", min: 7, max: 8, naps: false },
] as const;

export const FALL_ASLEEP_MIN = 15;

/** Jam tidur = jam bangun − durasi − waktu terlelap. Mengembalikan "HH:MM" atau null bila input tidak sah. */
export function bedtime(wake: string, hours: number, fallAsleepMin = FALL_ASLEEP_MIN): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((wake ?? "").trim());
  if (!m || !Number.isFinite(hours)) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  const mins = ((((h * 60 + mi - Math.round(hours * 60) - fallAsleepMin) % 1440) + 1440) % 1440);
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

/* ====================================================================== */
/* Kalender menstruasi                                                    */
/* ====================================================================== */

/** Tanggal ISO YYYY-MM-DD yang benar-benar ada (menolak 2024-02-30). */
export function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? "")) return false;
  const d = new Date(iso + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso && d.getUTCFullYear() >= 1900;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / 86_400_000);
}

/** Tanggal lokal hari ini sebagai YYYY-MM-DD (zona waktu perangkat). */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Fase luteal dianggap 14 hari: ovulasi ≈ 14 hari sebelum haid berikutnya. */
export const LUTEAL_DAYS = 14;
/** Masa subur: 5 hari sebelum ovulasi s.d. 1 hari setelahnya (Wilcox 1995: 6 hari berakhir di hari ovulasi; +1 hari sebagai margin). */
export const FERTILE_BEFORE = 5;
export const FERTILE_AFTER = 1;
/** Batas usia tanggal HPHT yang diterima. */
export const LMP_MAX_AGE_DAYS = 180;

export type CyclePrediction = { start: string; end: string; ov: string; fertileStart: string; fertileEnd: string };

/** Prediksi n siklus berikutnya dari hari pertama haid terakhir (HPHT). */
export function predictCycles(lmp: string, cycleDays: number, periodDays: number, count = 3): CyclePrediction[] {
  if (!isValidIsoDate(lmp) || !(cycleDays > 0) || !(periodDays > 0)) return [];
  const c = Math.round(cycleDays), p = Math.round(periodDays);
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(lmp, c * (i + 1));
    const ov = addDays(start, -LUTEAL_DAYS);
    return { start, end: addDays(start, p - 1), ov, fertileStart: addDays(ov, -FERTILE_BEFORE), fertileEnd: addDays(ov, FERTILE_AFTER) };
  });
}

export type LmpCheck = { ok: true; late: boolean } | { ok: false; error: Msg };

/** Validasi HPHT terhadap hari ini: tidak boleh kosong/tidak sah, di masa depan, atau lebih dari 180 hari lalu. */
export function validateLmp(lmp: string, today: string, cycleDays: number): LmpCheck {
  if (!lmp) return { ok: false, error: { id: "Tanggal hari pertama haid terakhir belum diisi.", en: "First day of last period is required." } };
  if (!isValidIsoDate(lmp)) return { ok: false, error: { id: "Tanggal tidak valid.", en: "Invalid date." } };
  const age = daysBetween(lmp, today);
  if (age < 0) return { ok: false, error: { id: "Tanggal haid terakhir tidak boleh di masa depan.", en: "Last period date can't be in the future." } };
  if (age > LMP_MAX_AGE_DAYS) {
    return {
      ok: false,
      error: {
        id: `Tanggal haid terakhir lebih dari ${LMP_MAX_AGE_DAYS} hari lalu. Jika haid belum datang selama itu, periksakan ke dokter atau bidan.`,
        en: `Last period was more than ${LMP_MAX_AGE_DAYS} days ago. If you haven't had a period since, see a doctor or midwife.`,
      },
    };
  }
  // Terlambat: lewat >7 hari dari perkiraan haid berikutnya.
  const late = Number.isFinite(cycleDays) && age > Math.round(cycleDays) + 7;
  return { ok: true, late };
}

/* ====================================================================== */
/* Konversi satuan                                                        */
/* ====================================================================== */

export const FACTORS = {
  glucose: 18.016, // mg/dL per mmol/L (BM glukosa 180,16 g/mol)
  cholesterol: 38.67, // mg/dL per mmol/L (BM kolesterol 386,65 g/mol)
  triglycerides: 88.57, // mg/dL per mmol/L (BM triolein ≈ 885,7 g/mol)
  creatinine: 88.4, // µmol/L per mg/dL (BM kreatinin 113,12 g/mol)
  vitaminD_IU_per_mcg: 40, // 1 µg = 40 IU; 1 IU = 0,025 µg
  lbPerKg: 2.20462, // 1 kg = 2,204623 lb
  cmPerInch: 2.54, // tepat
} as const;

export type ConvKey = "glucose" | "chol" | "tg" | "creat" | "vitd" | "temp" | "weight" | "length" | "mass";
export type Conv = {
  key: ConvKey;
  label: Msg;
  a: string;
  b: string;
  toB: (x: number) => number;
  toA: (x: number) => number;
  digits: number;
  /** Nilai minimum yang masuk akal di satuan asal (a dan b). */
  minA: number;
  minB: number;
};

export const conversions: Conv[] = [
  { key: "glucose", label: { id: "Gula darah (glukosa)", en: "Blood sugar (glucose)" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / FACTORS.glucose, toA: (x) => x * FACTORS.glucose, digits: 1, minA: 0, minB: 0 },
  { key: "chol", label: { id: "Kolesterol (total, LDL, HDL)", en: "Cholesterol (total, LDL, HDL)" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / FACTORS.cholesterol, toA: (x) => x * FACTORS.cholesterol, digits: 2, minA: 0, minB: 0 },
  { key: "tg", label: { id: "Trigliserida", en: "Triglycerides" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / FACTORS.triglycerides, toA: (x) => x * FACTORS.triglycerides, digits: 2, minA: 0, minB: 0 },
  { key: "creat", label: { id: "Kreatinin", en: "Creatinine" }, a: "mg/dL", b: "µmol/L", toB: (x) => x * FACTORS.creatinine, toA: (x) => x / FACTORS.creatinine, digits: 0, minA: 0, minB: 0 },
  { key: "vitd", label: { id: "Vitamin D (dosis)", en: "Vitamin D (dose)" }, a: "IU", b: "mcg", toB: (x) => x / FACTORS.vitaminD_IU_per_mcg, toA: (x) => x * FACTORS.vitaminD_IU_per_mcg, digits: 1, minA: 0, minB: 0 },
  { key: "temp", label: { id: "Suhu", en: "Temperature" }, a: "°C", b: "°F", toB: (x) => (x * 9) / 5 + 32, toA: (x) => ((x - 32) * 5) / 9, digits: 1, minA: -273.15, minB: -459.67 },
  { key: "weight", label: { id: "Berat", en: "Weight" }, a: "kg", b: "lb", toB: (x) => x * FACTORS.lbPerKg, toA: (x) => x / FACTORS.lbPerKg, digits: 1, minA: 0, minB: 0 },
  { key: "length", label: { id: "Panjang", en: "Length" }, a: "cm", b: "inci / inch", toB: (x) => x / FACTORS.cmPerInch, toA: (x) => x * FACTORS.cmPerInch, digits: 1, minA: 0, minB: 0 },
  { key: "mass", label: { id: "Massa kecil", en: "Small mass" }, a: "mg", b: "mcg", toB: (x) => x * 1000, toA: (x) => x / 1000, digits: 0, minA: 0, minB: 0 },
];

export const MAX_CONVERT_INPUT = 1e7;

export type ConvertResult = { ok: true; value: number } | { ok: false; error: Msg };

/** Konversi dengan validasi: kosong, bukan angka, negatif (kecuali suhu), di bawah nol mutlak, terlalu besar. */
export function convert(key: ConvKey, dir: "ab" | "ba", raw: string): ConvertResult {
  const c = conversions.find((x) => x.key === key);
  if (!c) return { ok: false, error: { id: "Jenis konversi tidak dikenal.", en: "Unknown conversion." } };
  const label = { id: "Nilai", en: "Value" };
  const s = (raw ?? "").trim();
  if (s === "") return { ok: false, error: { id: `${label.id} belum diisi.`, en: `${label.en} is required.` } };
  const x = parseDecimal(s);
  if (Number.isNaN(x)) return { ok: false, error: { id: `${label.id} harus berupa angka (contoh: 5,6).`, en: `${label.en} must be a number (e.g. 5.6).` } };
  const min = dir === "ab" ? c.minA : c.minB;
  if (x < min) {
    return c.key === "temp"
      ? { ok: false, error: { id: "Suhu tidak bisa di bawah nol mutlak.", en: "Temperature can't be below absolute zero." } }
      : { ok: false, error: { id: `${label.id} tidak boleh negatif.`, en: `${label.en} can't be negative.` } };
  }
  if (Math.abs(x) > MAX_CONVERT_INPUT) return { ok: false, error: { id: `${label.id} terlalu besar.`, en: `${label.en} is too large.` } };
  return { ok: true, value: dir === "ab" ? c.toB(x) : c.toA(x) };
}

/* ====================================================================== */
/* Self-test runtime                                                      */
/* ====================================================================== */

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;
const conv = (k: ConvKey, d: "ab" | "ba", v: string) => {
  const r = convert(k, d, v);
  return r.ok ? r.value : NaN;
};

/** Pemeriksaan jawaban-diketahui; bisa dijalankan di runtime (mis. halaman diagnostik) atau di tes. */
export const selfTests: { name: string; run: () => boolean }[] = [
  { name: "BMI 70 kg / 175 cm = 22.86", run: () => near(bmi(70, 175), 22.857, 1e-3) },
  { name: "WHO: 24.96 dibulatkan 25.0 → over", run: () => whoBmiClass(24.96) === "over" && whoBmiClass(24.94) === "normal" },
  { name: "Kemenkes: 25.0 normal, 25.1 gemuk ringan, 27.0 gemuk ringan, 27.1 gemuk berat", run: () => kemenkesBmiClass(25.0) === "normal" && kemenkesBmiClass(25.1) === "fatMild" && kemenkesBmiClass(27.0) === "fatMild" && kemenkesBmiClass(27.1) === "fatSevere" },
  { name: "Kemenkes: 16.9 kurus berat, 17.0 kurus ringan, 18.5 normal", run: () => kemenkesBmiClass(16.9) === "thinSevere" && kemenkesBmiClass(17) === "thinMild" && kemenkesBmiClass(18.5) === "normal" },
  { name: "Asia-Pasifik: 22.9 normal, 23.0 berisiko, 25.0 obesitas I", run: () => asiaPacificBmiClass(22.9) === "normal" && asiaPacificBmiClass(23) === "atRisk" && asiaPacificBmiClass(25) === "obese1" },
  { name: "Mifflin pria 80 kg/180 cm/30 th = 1780", run: () => near(bmrMifflin("m", 80, 180, 30), 1780) },
  { name: "Mifflin wanita 60 kg/160 cm/30 th = 1289", run: () => near(bmrMifflin("f", 60, 160, 30), 1289) },
  { name: "Protein 60 kg dewasa = 48 g", run: () => near(proteinRange(60, "adult")[0], 48) },
  { name: "Jam tidur: bangun 06:00, 8 jam → 21:45", run: () => bedtime("06:00", 8) === "21:45" && bedtime("01:00", 9) === "15:45" },
  { name: "Siklus 28 hari dari 2025-01-01 → haid 2025-01-29, ovulasi 2025-01-15", run: () => { const c = predictCycles("2025-01-01", 28, 5)[0]; return c?.start === "2025-01-29" && c.ov === "2025-01-15" && c.fertileStart === "2025-01-10" && c.fertileEnd === "2025-01-16"; } },
  { name: "Glukosa 100 mg/dL = 5.55 mmol/L", run: () => near(conv("glucose", "ab", "100"), 5.5506, 1e-3) },
  { name: "Kolesterol 5 mmol/L = 193.35 mg/dL", run: () => near(conv("chol", "ba", "5"), 193.35, 1e-6) },
  { name: "Trigliserida 150 mg/dL = 1.69 mmol/L", run: () => near(conv("tg", "ab", "150"), 1.6936, 1e-3) },
  { name: "Kreatinin 1 mg/dL = 88.4 µmol/L", run: () => near(conv("creat", "ab", "1"), 88.4) },
  { name: "Vitamin D 1000 IU = 25 mcg", run: () => near(conv("vitd", "ab", "1000"), 25) },
  { name: "Suhu 37 °C = 98.6 °F; -40 = -40", run: () => near(conv("temp", "ab", "37"), 98.6) && near(conv("temp", "ba", "-40"), -40) },
  { name: "Koma desimal: '70,5' = 70.5; '70kg' ditolak", run: () => parseDecimal("70,5") === 70.5 && Number.isNaN(parseDecimal("70kg")) },
];

export function runSelfTests(): { name: string; pass: boolean }[] {
  return selfTests.map((t) => {
    try {
      return { name: t.name, pass: t.run() === true };
    } catch {
      return { name: t.name, pass: false };
    }
  });
}
