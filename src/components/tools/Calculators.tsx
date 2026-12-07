"use client";

// Semua kalkulator berjalan di browser. Tidak ada angka yang dikirim atau disimpan.

import { useId, useMemo, useState, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { ToolSlug } from "@/content/tools";

type Sex = "m" | "f";
const fmt = (n: number, locale: Locale, digits = 0) =>
  n.toLocaleString(locale === "id" ? "id-ID" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const num = (s: string) => {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

/* ---------- UI kecil ---------- */

function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">{label}</label>
      <div className="mt-1">{children(id)}</div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

function NumberInput({ label, value, onChange, unit, min, max, step = "any", hint }: {
  label: string; value: string; onChange: (v: string) => void; unit?: string; min?: number; max?: number; step?: string; hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <div className="flex items-center gap-2">
          <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
          {unit && <span className="w-14 shrink-0 text-sm text-slate-500">{unit}</span>}
        </div>
      )}
    </Field>
  );
}

function Select<T extends string>({ label, value, onChange, options }: {
  label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <Field label={label}>
      {(id) => (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={inputCls}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

function SexSelect({ locale, value, onChange }: { locale: Locale; value: Sex; onChange: (v: Sex) => void }) {
  const L = locale === "id";
  return (
    <Select label={L ? "Jenis kelamin" : "Sex"} value={value} onChange={onChange}
      options={[{ value: "f", label: L ? "Perempuan" : "Female" }, { value: "m", label: L ? "Laki-laki" : "Male" }]} />
  );
}

function Result({ children }: { children: ReactNode }) {
  return <div role="status" aria-live="polite" className="rounded-xl bg-teal-50 p-5 ring-1 ring-teal-100">{children}</div>;
}

function Big({ value, unit }: { value: string; unit?: string }) {
  return <p className="text-4xl font-extrabold text-teal-800">{value}{unit && <span className="ml-1 text-lg font-semibold text-teal-700">{unit}</span>}</p>;
}

function Invalid({ locale }: { locale: Locale }) {
  return <p className="text-sm text-slate-600">{locale === "id" ? "Isi semua kolom dengan angka yang wajar untuk melihat hasil." : "Fill in all fields with sensible numbers to see the result."}</p>;
}

function Layout({ form, result }: { form: ReactNode; result: ReactNode }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-4">{form}</div>
      <div>{result}</div>
    </div>
  );
}

/* ---------- Rumus bersama ---------- */

/** Mifflin-St Jeor (1990). */
export function bmrMifflin(sex: Sex, kg: number, cm: number, age: number) {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === "m" ? 5 : -161);
}

const activityLevels = [
  { value: "1.2", id: "Jarang bergerak (kerja duduk, tanpa olahraga)", en: "Sedentary (desk job, no exercise)" },
  { value: "1.375", id: "Ringan (olahraga 1–3 hari/minggu)", en: "Light (exercise 1–3 days/week)" },
  { value: "1.55", id: "Sedang (olahraga 3–5 hari/minggu)", en: "Moderate (exercise 3–5 days/week)" },
  { value: "1.725", id: "Berat (olahraga 6–7 hari/minggu)", en: "Hard (exercise 6–7 days/week)" },
  { value: "1.9", id: "Sangat berat (kerja fisik + latihan berat)", en: "Very hard (physical job + hard training)" },
];

function useBody() {
  const [sex, setSex] = useState<Sex>("f");
  const [age, setAge] = useState("30");
  const [kg, setKg] = useState("60");
  const [cm, setCm] = useState("160");
  const v = { sex, age: num(age), kg: num(kg), cm: num(cm) };
  const valid = v.age >= 18 && v.age <= 100 && v.kg >= 25 && v.kg <= 300 && v.cm >= 120 && v.cm <= 230;
  return { sex, setSex, age, setAge, kg, setKg, cm, setCm, v, valid };
}

function BodyFields({ locale, b }: { locale: Locale; b: ReturnType<typeof useBody> }) {
  const L = locale === "id";
  return (
    <>
      <SexSelect locale={locale} value={b.sex} onChange={b.setSex} />
      <NumberInput label={L ? "Usia" : "Age"} unit={L ? "tahun" : "years"} min={18} max={100} value={b.age} onChange={b.setAge} hint={L ? "Untuk dewasa 18 tahun ke atas." : "For adults 18 and over."} />
      <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={b.kg} onChange={b.setKg} />
      <NumberInput label={L ? "Tinggi badan" : "Height"} unit="cm" value={b.cm} onChange={b.setCm} />
    </>
  );
}

/* ---------- BMI ---------- */

function whoCategory(bmi: number, L: boolean) {
  if (bmi < 18.5) return L ? "Berat badan kurang" : "Underweight";
  if (bmi < 25) return L ? "Normal" : "Healthy weight";
  if (bmi < 30) return L ? "Berat badan berlebih" : "Overweight";
  return L ? "Obesitas" : "Obesity";
}
function kemenkesCategory(bmi: number, L: boolean) {
  if (bmi < 17) return L ? "Kurus (kekurangan berat badan tingkat berat)" : "Thin (severe underweight)";
  if (bmi < 18.5) return L ? "Kurus (kekurangan berat badan tingkat ringan)" : "Thin (mild underweight)";
  if (bmi <= 25) return L ? "Normal" : "Normal";
  if (bmi <= 27) return L ? "Gemuk (kelebihan berat badan tingkat ringan)" : "Overweight (mild)";
  return L ? "Gemuk (kelebihan berat badan tingkat berat / obesitas)" : "Overweight (severe / obesity)";
}

function BMI({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [kg, setKg] = useState("60");
  const [cm, setCm] = useState("160");
  const w = num(kg), h = num(cm) / 100;
  const ok = w >= 25 && w <= 300 && h >= 1.2 && h <= 2.3;
  const bmi = ok ? w / (h * h) : NaN;
  const lo = ok ? 18.5 * h * h : 0, hi = ok ? 24.9 * h * h : 0;
  return (
    <Layout
      form={<>
        <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={kg} onChange={setKg} />
        <NumberInput label={L ? "Tinggi badan" : "Height"} unit="cm" value={cm} onChange={setCm} hint={L ? "Untuk dewasa 18 tahun ke atas. Anak dan remaja memakai grafik pertumbuhan." : "For adults 18 and over. Children and teens use growth charts."} />
      </>}
      result={<Result>{ok ? <>
        <p className="text-sm text-slate-600">BMI</p>
        <Big value={fmt(bmi, locale, 1)} unit="kg/m²" />
        <dl className="mt-4 space-y-2 text-sm">
          <div><dt className="font-semibold text-slate-800">{L ? "Kategori WHO" : "WHO category"}</dt><dd>{whoCategory(bmi, L)}</dd></div>
          <div><dt className="font-semibold text-slate-800">{L ? "Kategori Kemenkes RI" : "Indonesian MoH category"}</dt><dd>{kemenkesCategory(bmi, L)}</dd></div>
          <div><dt className="font-semibold text-slate-800">{L ? "Rentang berat normal (WHO) untuk tinggimu" : "Healthy weight range (WHO) for your height"}</dt><dd>{fmt(lo, locale, 1)}–{fmt(hi, locale, 1)} kg</dd></div>
        </dl>
        <p className="mt-4 text-xs text-slate-600">{L ? "BMI tidak membedakan otot dan lemak, dan tidak berlaku untuk ibu hamil." : "BMI doesn't tell muscle from fat and doesn't apply during pregnancy."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- BMR ---------- */

function BMR({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const b = useBody();
  const bmr = b.valid ? bmrMifflin(b.v.sex, b.v.kg, b.v.cm, b.v.age) : NaN;
  return (
    <Layout
      form={<BodyFields locale={locale} b={b} />}
      result={<Result>{b.valid ? <>
        <p className="text-sm text-slate-600">BMR</p>
        <Big value={fmt(bmr, locale)} unit={L ? "kkal/hari" : "kcal/day"} />
        <p className="mt-3 text-sm text-slate-700">{L ? "Perkiraan energi yang dipakai tubuh saat istirahat total. Kebutuhan harianmu lebih tinggi karena ada aktivitas (lihat TDEE)." : "Estimated energy your body uses at complete rest. Your daily needs are higher because of activity (see TDEE)."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- TDEE & Kalori ---------- */

function ActivitySelect({ locale, value, onChange }: { locale: Locale; value: string; onChange: (v: string) => void }) {
  return (
    <Select label={locale === "id" ? "Tingkat aktivitas" : "Activity level"} value={value} onChange={onChange}
      options={activityLevels.map((a) => ({ value: a.value, label: a[locale] }))} />
  );
}

function TDEE({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const b = useBody();
  const [act, setAct] = useState("1.375");
  const bmr = b.valid ? bmrMifflin(b.v.sex, b.v.kg, b.v.cm, b.v.age) : NaN;
  return (
    <Layout
      form={<><BodyFields locale={locale} b={b} /><ActivitySelect locale={locale} value={act} onChange={setAct} /></>}
      result={<Result>{b.valid ? <>
        <p className="text-sm text-slate-600">TDEE</p>
        <Big value={fmt(bmr * Number(act), locale)} unit={L ? "kkal/hari" : "kcal/day"} />
        <p className="mt-3 text-sm text-slate-700">BMR {fmt(bmr, locale)} × {act.replace(".", L ? "," : ".")} ({L ? "faktor aktivitas" : "activity factor"})</p>
        <p className="mt-2 text-xs text-slate-600">{L ? "Ini perkiraan. Kebutuhan nyata bisa berbeda ±10–20%. Pantau berat badan selama beberapa minggu untuk menyesuaikan." : "This is an estimate. Real needs can differ by ±10–20%. Track your weight for a few weeks to adjust."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

function Kalori({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const b = useBody();
  const [act, setAct] = useState("1.375");
  const bmr = b.valid ? bmrMifflin(b.v.sex, b.v.kg, b.v.cm, b.v.age) : NaN;
  const tdee = bmr * Number(act);
  const rows = [
    { label: L ? "Menjaga berat badan" : "Maintain weight", kcal: tdee },
    { label: L ? "Turun ±0,5 kg/minggu" : "Lose ~0.5 kg/week", kcal: tdee - 500 },
    { label: L ? "Naik perlahan" : "Gain slowly", kcal: tdee + 300 },
  ];
  return (
    <Layout
      form={<><BodyFields locale={locale} b={b} /><ActivitySelect locale={locale} value={act} onChange={setAct} /></>}
      result={<Result>{b.valid ? <>
        <p className="text-sm text-slate-600">{L ? "Perkiraan kebutuhan kalori harian" : "Estimated daily calories"}</p>
        <ul className="mt-2 divide-y divide-teal-100">
          {rows.map((r) => (
            <li key={r.label} className="flex items-baseline justify-between py-2">
              <span className="text-sm text-slate-700">{r.label}</span>
              <span className="text-xl font-bold text-teal-800">{fmt(r.kcal, locale)} <span className="text-xs font-medium">{L ? "kkal" : "kcal"}</span></span>
            </li>
          ))}
        </ul>
        {tdee - 500 < bmr && (
          <p className="mt-3 rounded-md bg-amber-50 p-2 text-xs text-amber-900">{L ? "Target turun berat berada di bawah BMR-mu. Defisit sebesar ini sebaiknya dengan pendampingan dokter atau ahli gizi." : "The weight-loss target is below your BMR. A deficit this large should be supervised by a doctor or dietitian."}</p>
        )}
        <p className="mt-3 text-xs text-slate-600">{L ? "Angka ini perkiraan untuk orang dewasa sehat, bukan resep diet." : "These are estimates for healthy adults, not a diet prescription."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- Protein ---------- */

function Protein({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [kg, setKg] = useState("60");
  const [group, setGroup] = useState<"adult" | "older" | "active">("adult");
  const w = num(kg);
  const ok = w >= 25 && w <= 300;
  const range = { adult: [0.8, 0.8], older: [1.0, 1.2], active: [1.2, 2.0] }[group];
  return (
    <Layout
      form={<>
        <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={kg} onChange={setKg} />
        <Select label={L ? "Kelompok" : "Group"} value={group} onChange={setGroup} options={[
          { value: "adult", label: L ? "Dewasa umum (0,8 g/kg)" : "General adult (0.8 g/kg)" },
          { value: "older", label: L ? "Usia 65+ (1,0–1,2 g/kg)" : "Age 65+ (1.0–1.2 g/kg)" },
          { value: "active", label: L ? "Rutin latihan / atlet (1,2–2,0 g/kg)" : "Regular training / athlete (1.2–2.0 g/kg)" },
        ]} />
      </>}
      result={<Result>{ok ? <>
        <p className="text-sm text-slate-600">{L ? "Perkiraan kebutuhan protein" : "Estimated protein needs"}</p>
        <Big value={range[0] === range[1] ? fmt(w * range[0], locale) : `${fmt(w * range[0], locale)}–${fmt(w * range[1], locale)}`} unit={L ? "gram/hari" : "g/day"} />
        <p className="mt-3 text-xs text-slate-600">{L ? "Ibu hamil/menyusui dan penderita penyakit ginjal atau hati punya kebutuhan berbeda. Tanyakan ke dokter atau ahli gizi." : "Pregnant or breastfeeding people and those with kidney or liver disease have different needs. Ask a doctor or dietitian."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- Tidur ---------- */

// CDC (berdasarkan AASM & National Sleep Foundation). Jam per 24 jam, termasuk tidur siang untuk anak.
const sleepTable = [
  { id: "0–3 bulan", en: "0–3 months", min: 14, max: 17 },
  { id: "4–12 bulan", en: "4–12 months", min: 12, max: 16 },
  { id: "1–2 tahun", en: "1–2 years", min: 11, max: 14 },
  { id: "3–5 tahun", en: "3–5 years", min: 10, max: 13 },
  { id: "6–12 tahun", en: "6–12 years", min: 9, max: 12 },
  { id: "13–18 tahun", en: "13–18 years", min: 8, max: 10 },
  { id: "18–60 tahun", en: "18–60 years", min: 7, max: 9 },
  { id: "61–64 tahun", en: "61–64 years", min: 7, max: 9 },
  { id: "65 tahun ke atas", en: "65 and over", min: 7, max: 8 },
];

function Tidur({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [group, setGroup] = useState("6");
  const [wake, setWake] = useState("06:00");
  const row = sleepTable[Number(group)];
  const showBed = Number(group) >= 5; // jam tidur malam masuk akal untuk usia sekolah ke atas
  const bedtime = (hours: number) => {
    const [h, m] = wake.split(":").map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return "–";
    const mins = (((h * 60 + m - hours * 60 - 15) % 1440) + 1440) % 1440; // +15 menit untuk terlelap
    return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
  };
  return (
    <Layout
      form={<>
        <Select label={L ? "Kelompok usia" : "Age group"} value={group} onChange={setGroup}
          options={sleepTable.map((r, i) => ({ value: String(i), label: r[locale] }))} />
        {showBed && (
          <Field label={L ? "Jam bangun" : "Wake-up time"} hint={L ? "Untuk menghitung jam tidur yang disarankan." : "Used to suggest a bedtime."}>
            {(id) => <input id={id} type="time" value={wake} onChange={(e) => setWake(e.target.value)} className={inputCls} />}
          </Field>
        )}
      </>}
      result={<Result>
        <p className="text-sm text-slate-600">{L ? "Durasi tidur yang disarankan" : "Recommended sleep"}</p>
        <Big value={`${row.min}–${row.max}`} unit={L ? "jam / 24 jam" : "hours / 24 h"} />
        {Number(group) <= 4 && <p className="mt-2 text-xs text-slate-600">{L ? "Termasuk tidur siang." : "Includes naps."}</p>}
        {showBed && (
          <p className="mt-3 text-sm text-slate-700">
            {L ? "Coba mulai tidur antara" : "Try going to bed between"} <strong>{bedtime(row.max)}</strong> {L ? "dan" : "and"} <strong>{bedtime(row.min)}</strong>
            <span className="block text-xs text-slate-500">{L ? "Sudah termasuk ±15 menit untuk terlelap." : "Includes ~15 minutes to fall asleep."}</span>
          </p>
        )}
        <p className="mt-3 text-xs text-slate-600">{L ? "Sering sulit tidur, mendengkur keras, atau tetap mengantuk walau cukup tidur? Bicarakan dengan dokter." : "Often can't sleep, snore loudly, or still sleepy after enough sleep? Talk to a doctor."}</p>
      </Result>}
    />
  );
}

/* ---------- Kalender menstruasi ---------- */

const addDays = (iso: string, days: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const showDate = (iso: string, locale: Locale) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Menstruasi({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [lmp, setLmp] = useState("");
  const [cycle, setCycle] = useState("28");
  const [len, setLen] = useState("5");
  const c = num(cycle), p = num(len);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(lmp) && c >= 21 && c <= 45 && p >= 1 && p <= 10;
  const cycles = useMemo(() => {
    if (!ok) return [];
    return [1, 2, 3].map((n) => {
      const start = addDays(lmp, Math.round(c) * n);
      const ov = addDays(start, -14);
      return { start, end: addDays(start, Math.round(p) - 1), ov, fertileStart: addDays(ov, -5), fertileEnd: addDays(ov, 1) };
    });
  }, [ok, lmp, c, p]);
  return (
    <Layout
      form={<>
        <Field label={L ? "Hari pertama haid terakhir" : "First day of your last period"}>
          {(id) => <input id={id} type="date" value={lmp} onChange={(e) => setLmp(e.target.value)} className={inputCls} />}
        </Field>
        <NumberInput label={L ? "Panjang siklus rata-rata" : "Average cycle length"} unit={L ? "hari" : "days"} min={21} max={45} step="1" value={cycle} onChange={setCycle} hint={L ? "Dihitung dari hari pertama haid ke hari pertama haid berikutnya. Umumnya 21–35 hari." : "From the first day of one period to the first day of the next. Usually 21–35 days."} />
        <NumberInput label={L ? "Lama haid" : "Period length"} unit={L ? "hari" : "days"} min={1} max={10} step="1" value={len} onChange={setLen} />
      </>}
      result={<Result>{ok ? <>
        <p className="text-sm text-slate-600">{L ? "Perkiraan 3 siklus berikutnya" : "Estimate for the next 3 cycles"}</p>
        <ol className="mt-2 space-y-3">
          {cycles.map((x, i) => (
            <li key={x.start} className="rounded-lg bg-white p-3 text-sm ring-1 ring-teal-100">
              <p className="font-semibold text-rose-600">{L ? "Haid" : "Period"} {i + 1}: {showDate(x.start, locale)} – {showDate(x.end, locale)}</p>
              <p className="mt-1 text-slate-700">{L ? "Perkiraan masa subur" : "Estimated fertile window"}: {showDate(x.fertileStart, locale)} – {showDate(x.fertileEnd, locale)}</p>
              <p className="text-slate-500">{L ? "Perkiraan ovulasi" : "Estimated ovulation"}: {showDate(x.ov, locale)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 rounded-md bg-amber-50 p-2 text-xs text-amber-900">{L ? "Hanya perkiraan dan tidak bisa dipakai sebagai alat kontrasepsi. Siklus bisa bergeser karena stres, sakit, atau kondisi lain. Siklus sangat tidak teratur, nyeri berat, atau perdarahan sangat banyak sebaiknya diperiksakan." : "Estimates only, and not a method of contraception. Cycles can shift with stress, illness, or other conditions. Very irregular cycles, severe pain, or very heavy bleeding should be checked by a doctor."}</p>
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- Konversi satuan ---------- */

type Conv = { key: string; label: Record<Locale, string>; a: string; b: string; toB: (x: number) => number; toA: (x: number) => number; digits: number };
const conversions: Conv[] = [
  { key: "glucose", label: { id: "Gula darah (glukosa)", en: "Blood sugar (glucose)" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / 18.016, toA: (x) => x * 18.016, digits: 1 },
  { key: "chol", label: { id: "Kolesterol (total, LDL, HDL)", en: "Cholesterol (total, LDL, HDL)" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / 38.67, toA: (x) => x * 38.67, digits: 2 },
  { key: "tg", label: { id: "Trigliserida", en: "Triglycerides" }, a: "mg/dL", b: "mmol/L", toB: (x) => x / 88.57, toA: (x) => x * 88.57, digits: 2 },
  { key: "vitd", label: { id: "Vitamin D (dosis)", en: "Vitamin D (dose)" }, a: "IU", b: "mcg", toB: (x) => x / 40, toA: (x) => x * 40, digits: 1 },
  { key: "temp", label: { id: "Suhu", en: "Temperature" }, a: "°C", b: "°F", toB: (x) => x * 9 / 5 + 32, toA: (x) => (x - 32) * 5 / 9, digits: 1 },
  { key: "weight", label: { id: "Berat", en: "Weight" }, a: "kg", b: "lb", toB: (x) => x * 2.20462, toA: (x) => x / 2.20462, digits: 1 },
  { key: "length", label: { id: "Panjang", en: "Length" }, a: "cm", b: "inci / inch", toB: (x) => x / 2.54, toA: (x) => x * 2.54, digits: 1 },
  { key: "mass", label: { id: "Massa kecil", en: "Small mass" }, a: "mg", b: "mcg", toB: (x) => x * 1000, toA: (x) => x / 1000, digits: 0 },
];

function Konversi({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [key, setKey] = useState("glucose");
  const [dir, setDir] = useState<"ab" | "ba">("ab");
  const [val, setVal] = useState("100");
  const c = conversions.find((x) => x.key === key)!;
  const x = num(val);
  const out = Number.isFinite(x) ? (dir === "ab" ? c.toB(x) : c.toA(x)) : NaN;
  const from = dir === "ab" ? c.a : c.b, to = dir === "ab" ? c.b : c.a;
  const outDigits = dir === "ab" ? c.digits : Math.max(0, c.digits - 1);
  return (
    <Layout
      form={<>
        <Select label={L ? "Jenis" : "Type"} value={key} onChange={setKey} options={conversions.map((k) => ({ value: k.key, label: k.label[locale] }))} />
        <Select label={L ? "Arah" : "Direction"} value={dir} onChange={setDir} options={[{ value: "ab", label: `${c.a} → ${c.b}` }, { value: "ba", label: `${c.b} → ${c.a}` }]} />
        <NumberInput label={L ? "Nilai" : "Value"} unit={from} value={val} onChange={setVal} />
      </>}
      result={<Result>{Number.isFinite(out) ? <>
        <p className="text-sm text-slate-600">{fmt(x, locale, 2).replace(/[,.]00$/, "")} {from} =</p>
        <Big value={fmt(out, locale, outDigits)} unit={to} />
        {key === "vitd" && <p className="mt-3 text-xs text-slate-600">{L ? "Konversi IU berbeda untuk tiap zat. Angka ini hanya untuk vitamin D (1 mcg = 40 IU)." : "IU conversions differ by substance. This is for vitamin D only (1 mcg = 40 IU)."}</p>}
        {(key === "glucose" || key === "chol" || key === "tg") && <p className="mt-3 text-xs text-slate-600">{L ? "Untuk membaca hasil lab, ikuti nilai rujukan yang tercetak di lembar hasil lab dan penjelasan dokter." : "To interpret lab results, use the reference range printed on your lab report and your doctor's advice."}</p>}
      </> : <Invalid locale={locale} />}</Result>}
    />
  );
}

/* ---------- Pemilih ---------- */

const map: Record<ToolSlug, (p: { locale: Locale }) => ReactNode> = {
  bmi: BMI, kalori: Kalori, bmr: BMR, tdee: TDEE, protein: Protein, tidur: Tidur, menstruasi: Menstruasi, konversi: Konversi,
};

export function Calculator({ slug, locale }: { slug: ToolSlug; locale: Locale }) {
  const C = map[slug];
  return <C locale={locale} />;
}
