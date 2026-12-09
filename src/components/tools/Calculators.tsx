"use client";

// Semua kalkulator berjalan di browser. Tidak ada angka yang dikirim atau disimpan
// (tanpa fetch, tanpa localStorage/cookie). Rumus ada di src/lib/tools/formulas.ts.

import { useId, useState, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { ToolSlug } from "@/content/tools";
import {
  AKG_PROTEIN, FIELDS, LMP_MAX_AGE_DAYS, PROTEIN_G_PER_KG, activityFactor, activityLevels, asiaPacificBmiClass,
  asiaPacificLabels, bedtime, bmi as calcBmi, bmrMifflin, calorieTargets, collectErrors, conversions, convert,
  healthyWeightRange, kemenkesBmiClass, kemenkesLabels, loseTargetNeedsSupervision, parseDecimal, predictCycles, proteinRange,
  sleepTable, tdee as calcTdee, todayIso, validateLmp, validateNumber, whoBmiClass, whoLabels,
  type ConvKey, type Msg, type Parsed, type ProteinGroup, type Sex,
} from "@/lib/tools/formulas";

export { bmrMifflin };

const fmt = (n: number, locale: Locale, digits = 0) =>
  n.toLocaleString(locale === "id" ? "id-ID" : "en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });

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

// min-h-11 = 44px: target sentuh minimal untuk ponsel. text-base (16px) mencegah zoom otomatis di iOS.
const inputCls = "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 aria-[invalid=true]:border-rose-400";

// type="text" + inputMode: type="number" membuang input "70,5" (koma desimal Indonesia) di banyak browser.
function NumberInput({ label, value, onChange, unit, integer, hint, invalid }: {
  label: string; value: string; onChange: (v: string) => void; unit?: string; integer?: boolean; hint?: string; invalid?: boolean;
}) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <div className="flex items-center gap-2">
          <input id={id} type="text" inputMode={integer ? "numeric" : "decimal"} autoComplete="off" enterKeyHint="done"
            aria-invalid={invalid || undefined} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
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
  return <div role="status" aria-live="polite" className="break-words rounded-xl bg-teal-50 p-5 ring-1 ring-teal-100">{children}</div>;
}

function Big({ value, unit }: { value: string; unit?: string }) {
  return <p className="text-4xl font-extrabold text-teal-800">{value}{unit && <span className="ml-1 text-lg font-semibold text-teal-700">{unit}</span>}</p>;
}

/** Pesan galat spesifik per kolom (dwibahasa); tanpa galat → ajakan umum. */
function Invalid({ locale, errors = [] }: { locale: Locale; errors?: Msg[] }) {
  if (errors.length === 0) {
    return <p className="text-sm text-slate-600">{locale === "id" ? "Isi semua kolom dengan angka yang wajar untuk melihat hasil." : "Fill in all fields with sensible numbers to see the result."}</p>;
  }
  return (
    <ul className="space-y-1 text-sm text-slate-700">
      {errors.map((e) => <li key={e.en}>{e[locale]}</li>)}
    </ul>
  );
}

/** Batasan alat (ditampilkan kecil di bawah hasil). */
function Limits({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs text-slate-600">{children}</p>;
}

function Layout({ form, result }: { form: ReactNode; result: ReactNode }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="min-w-0 space-y-4">{form}</div>
      <div className="min-w-0">{result}</div>
    </div>
  );
}

const notAdultLimits = (L: boolean) =>
  L ? "Hanya untuk dewasa 18 tahun ke atas yang tidak hamil/menyusui. Bukan diagnosis."
    : "For non-pregnant, non-breastfeeding adults 18+ only. Not a diagnosis.";

/* ---------- Rumus bersama ---------- */

function useBody() {
  const [sex, setSex] = useState<Sex>("f");
  const [age, setAge] = useState("30");
  const [kg, setKg] = useState("60");
  const [cm, setCm] = useState("160");
  const pAge = validateNumber(age, FIELDS.ageAdult), pKg = validateNumber(kg, FIELDS.weightKg), pCm = validateNumber(cm, FIELDS.heightCm);
  const errors = collectErrors(pAge, pKg, pCm);
  const valid = errors.length === 0;
  const val = (p: Parsed) => (p.ok ? p.value : NaN);
  const v = { sex, age: val(pAge), kg: val(pKg), cm: val(pCm) };
  const bad = { age: !pAge.ok, kg: !pKg.ok, cm: !pCm.ok };
  return { sex, setSex, age, setAge, kg, setKg, cm, setCm, v, valid, errors, bad };
}

function BodyFields({ locale, b }: { locale: Locale; b: ReturnType<typeof useBody> }) {
  const L = locale === "id";
  return (
    <>
      <SexSelect locale={locale} value={b.sex} onChange={b.setSex} />
      <NumberInput label={L ? "Usia" : "Age"} unit={L ? "tahun" : "years"} integer value={b.age} onChange={b.setAge} invalid={b.bad.age} hint={L ? "Untuk dewasa 18 tahun ke atas." : "For adults 18 and over."} />
      <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={b.kg} onChange={b.setKg} invalid={b.bad.kg} />
      <NumberInput label={L ? "Tinggi badan" : "Height"} unit="cm" value={b.cm} onChange={b.setCm} invalid={b.bad.cm} />
    </>
  );
}

/* ---------- BMI ---------- */

function BMI({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [kg, setKg] = useState("60");
  const [cm, setCm] = useState("160");
  const pKg = validateNumber(kg, FIELDS.weightKg), pCm = validateNumber(cm, FIELDS.heightCm);
  const errors = collectErrors(pKg, pCm);
  const ok = pKg.ok && pCm.ok;
  const value = pKg.ok && pCm.ok ? calcBmi(pKg.value, pCm.value) : NaN;
  const [lo, hi] = pCm.ok ? healthyWeightRange(pCm.value) : [0, 0];
  return (
    <Layout
      form={<>
        <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={kg} onChange={setKg} invalid={!pKg.ok} />
        <NumberInput label={L ? "Tinggi badan" : "Height"} unit="cm" value={cm} onChange={setCm} invalid={!pCm.ok} hint={L ? "Untuk dewasa 18 tahun ke atas. Anak dan remaja memakai grafik pertumbuhan." : "For adults 18 and over. Children and teens use growth charts."} />
      </>}
      result={<Result>{ok ? <>
        <p className="text-sm text-slate-600">BMI</p>
        <Big value={fmt(value, locale, 1)} unit="kg/m²" />
        <dl className="mt-4 space-y-2 text-sm">
          <div><dt className="font-semibold text-slate-800">{L ? "Kategori WHO" : "WHO category"}</dt><dd>{whoLabels[whoBmiClass(value)][locale]}</dd></div>
          <div><dt className="font-semibold text-slate-800">{L ? "Kategori Kemenkes RI" : "Indonesian MoH category"}</dt><dd>{kemenkesLabels[kemenkesBmiClass(value)][locale]}</dd></div>
          <div><dt className="font-semibold text-slate-800">{L ? "Kategori Asia-Pasifik (WHO WPRO)" : "Asia-Pacific category (WHO WPRO)"}</dt><dd>{asiaPacificLabels[asiaPacificBmiClass(value)][locale]}</dd></div>
          <div><dt className="font-semibold text-slate-800">{L ? "Rentang berat normal (WHO) untuk tinggimu" : "Healthy weight range (WHO) for your height"}</dt><dd>{fmt(lo, locale, 1)}–{fmt(hi, locale, 1)} kg</dd></div>
        </dl>
        <Limits>{L ? "BMI tidak membedakan otot dan lemak, dan tidak berlaku untuk ibu hamil, anak, dan remaja. Bukan diagnosis." : "BMI doesn't tell muscle from fat and doesn't apply during pregnancy or to children and teens. Not a diagnosis."}</Limits>
      </> : <Invalid locale={locale} errors={errors} />}</Result>}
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
        <Limits>{notAdultLimits(L)} {L ? "Persamaan bisa meleset ±10% pada orang dengan otot sangat banyak atau obesitas berat." : "The equation can be off by ~10% for very muscular people or severe obesity."}</Limits>
      </> : <Invalid locale={locale} errors={b.errors} />}</Result>}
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
  const factor = activityFactor(act);
  const valid = b.valid && Number.isFinite(factor);
  const bmr = valid ? bmrMifflin(b.v.sex, b.v.kg, b.v.cm, b.v.age) : NaN;
  return (
    <Layout
      form={<><BodyFields locale={locale} b={b} /><ActivitySelect locale={locale} value={act} onChange={setAct} /></>}
      result={<Result>{valid ? <>
        <p className="text-sm text-slate-600">TDEE</p>
        <Big value={fmt(calcTdee(bmr, factor), locale)} unit={L ? "kkal/hari" : "kcal/day"} />
        <p className="mt-3 text-sm text-slate-700">BMR {fmt(bmr, locale)} × {act.replace(".", L ? "," : ".")} ({L ? "faktor aktivitas" : "activity factor"})</p>
        <p className="mt-2 text-xs text-slate-600">{L ? "Ini perkiraan. Kebutuhan nyata bisa berbeda ±10–20%. Pantau berat badan selama beberapa minggu untuk menyesuaikan." : "This is an estimate. Real needs can differ by ±10–20%. Track your weight for a few weeks to adjust."}</p>
        <Limits>{notAdultLimits(L)}</Limits>
      </> : <Invalid locale={locale} errors={b.errors} />}</Result>}
    />
  );
}

function Kalori({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const b = useBody();
  const [act, setAct] = useState("1.375");
  const factor = activityFactor(act);
  const valid = b.valid && Number.isFinite(factor);
  const bmr = valid ? bmrMifflin(b.v.sex, b.v.kg, b.v.cm, b.v.age) : NaN;
  const tdee = calcTdee(bmr, factor);
  const t = calorieTargets(tdee);
  const rows = [
    { label: L ? "Menjaga berat badan" : "Maintain weight", kcal: t.maintain },
    { label: L ? "Turun ±0,5 kg/minggu" : "Lose ~0.5 kg/week", kcal: t.lose },
    { label: L ? "Naik perlahan" : "Gain slowly", kcal: t.gain },
  ];
  return (
    <Layout
      form={<><BodyFields locale={locale} b={b} /><ActivitySelect locale={locale} value={act} onChange={setAct} /></>}
      result={<Result>{valid ? <>
        <p className="text-sm text-slate-600">{L ? "Perkiraan kebutuhan kalori harian" : "Estimated daily calories"}</p>
        <ul className="mt-2 divide-y divide-teal-100">
          {rows.map((r) => (
            <li key={r.label} className="flex items-baseline justify-between gap-2 py-2">
              <span className="text-sm text-slate-700">{r.label}</span>
              <span className="shrink-0 text-xl font-bold text-teal-800">{fmt(r.kcal, locale)} <span className="text-xs font-medium">{L ? "kkal" : "kcal"}</span></span>
            </li>
          ))}
        </ul>
        {loseTargetNeedsSupervision(b.v.sex, bmr, tdee) && (
          <p className="mt-3 rounded-md bg-amber-50 p-2 text-xs text-amber-900">{L ? "Target turun berat berada di bawah BMR-mu atau di bawah 1.200 kkal (perempuan) / 1.500 kkal (laki-laki). Defisit sebesar ini sebaiknya dengan pendampingan dokter atau ahli gizi." : "The weight-loss target is below your BMR or below 1,200 kcal (women) / 1,500 kcal (men). A deficit this large should be supervised by a doctor or dietitian."}</p>
        )}
        <p className="mt-3 text-xs text-slate-600">{L ? "Angka ini perkiraan untuk orang dewasa sehat, bukan resep diet. Tidak untuk ibu hamil/menyusui, anak, atau penderita penyakit kronis tanpa saran dokter." : "These are estimates for healthy adults, not a diet prescription. Not for pregnancy/breastfeeding, children, or chronic illness without medical advice."}</p>
      </> : <Invalid locale={locale} errors={b.errors} />}</Result>}
    />
  );
}

/* ---------- Protein ---------- */

const gkg = (g: ProteinGroup, L: boolean) => {
  const [a, b] = PROTEIN_G_PER_KG[g];
  const f = (n: number) => n.toFixed(1).replace(".", L ? "," : ".");
  return a === b ? `${f(a)} g/kg` : `${f(a)}–${f(b)} g/kg`;
};

function Protein({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [kg, setKg] = useState("60");
  const [group, setGroup] = useState<ProteinGroup>("adult");
  const pKg = validateNumber(kg, FIELDS.weightKg);
  const range = pKg.ok ? proteinRange(pKg.value, group) : [NaN, NaN];
  return (
    <Layout
      form={<>
        <NumberInput label={L ? "Berat badan" : "Weight"} unit="kg" value={kg} onChange={setKg} invalid={!pKg.ok} />
        <Select label={L ? "Kelompok" : "Group"} value={group} onChange={setGroup} options={[
          { value: "adult", label: L ? `Dewasa umum (${gkg("adult", L)})` : `General adult (${gkg("adult", L)})` },
          { value: "older", label: L ? `Usia 65+ (${gkg("older", L)})` : `Age 65+ (${gkg("older", L)})` },
          { value: "active", label: L ? `Rutin latihan / atlet (${gkg("active", L)})` : `Regular training / athlete (${gkg("active", L)})` },
        ]} />
      </>}
      result={<Result>{pKg.ok ? <>
        <p className="text-sm text-slate-600">{L ? "Perkiraan kebutuhan protein" : "Estimated protein needs"}</p>
        <Big value={range[0] === range[1] ? fmt(range[0], locale) : `${fmt(range[0], locale)}–${fmt(range[1], locale)}`} unit={L ? "gram/hari" : "g/day"} />
        <p className="mt-3 text-xs text-slate-600">{L
          ? `Pembanding: Angka Kecukupan Gizi (AKG) Indonesia, Permenkes No. 28/2019, untuk dewasa 19–64 tahun: ${AKG_PROTEIN.m["19-64"]} g/hari (laki-laki) dan ${AKG_PROTEIN.f["19-64"]} g/hari (perempuan).`
          : `For comparison: Indonesia's Recommended Dietary Allowance (AKG, MoH Reg. 28/2019) for adults 19–64: ${AKG_PROTEIN.m["19-64"]} g/day (men) and ${AKG_PROTEIN.f["19-64"]} g/day (women).`}</p>
        <p className="mt-3 text-xs text-slate-600">{L ? "Ibu hamil/menyusui, anak, dan penderita penyakit ginjal atau hati punya kebutuhan berbeda. Pada obesitas, perhitungan per kg berat aktual bisa terlalu tinggi. Tanyakan ke dokter atau ahli gizi." : "Pregnant or breastfeeding people, children, and those with kidney or liver disease have different needs. With obesity, per-kg estimates from actual weight can be too high. Ask a doctor or dietitian."}</p>
      </> : <Invalid locale={locale} errors={pKg.ok ? [] : [pKg.error]} />}</Result>}
    />
  );
}

/* ---------- Tidur ---------- */

function Tidur({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [group, setGroup] = useState("6");
  const [wake, setWake] = useState("06:00");
  const row = sleepTable[Number(group)] ?? sleepTable[6];
  const showBed = Number(group) >= 5; // jam tidur malam masuk akal untuk usia sekolah ke atas
  const bed = (hours: number) => bedtime(wake, hours) ?? "–";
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
        {row.naps && <p className="mt-2 text-xs text-slate-600">{L ? "Termasuk tidur siang." : "Includes naps."}</p>}
        {showBed && (
          <p className="mt-3 text-sm text-slate-700">
            {L ? "Coba mulai tidur antara" : "Try going to bed between"} <strong>{bed(row.max)}</strong> {L ? "dan" : "and"} <strong>{bed(row.min)}</strong>
            <span className="block text-xs text-slate-500">{L ? "Sudah termasuk ±15 menit untuk terlelap." : "Includes ~15 minutes to fall asleep."}</span>
          </p>
        )}
        <p className="mt-3 text-xs text-slate-600">{L ? "Sering sulit tidur, mendengkur keras, atau tetap mengantuk walau cukup tidur? Bicarakan dengan dokter." : "Often can't sleep, snore loudly, or still sleepy after enough sleep? Talk to a doctor."}</p>
        <Limits>{L ? "Rekomendasi umum untuk populasi sehat, bukan diagnosis gangguan tidur." : "General recommendations for healthy people, not a diagnosis of a sleep disorder."}</Limits>
      </Result>}
    />
  );
}

/* ---------- Kalender menstruasi ---------- */

const showDate = (iso: string, locale: Locale) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Menstruasi({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [lmp, setLmp] = useState("");
  const [cycle, setCycle] = useState("28");
  const [len, setLen] = useState("5");
  const pC = validateNumber(cycle, FIELDS.cycleDays), pP = validateNumber(len, FIELDS.periodDays);
  const c = pC.ok ? pC.value : NaN, p = pP.ok ? pP.value : NaN;
  // Tanggal "hari ini" hanya dihitung bila HPHT sudah diisi (menghindari beda render server/klien).
  const lmpCheck = lmp ? validateLmp(lmp, todayIso(), c) : null;
  const errors = [
    ...(lmpCheck && !lmpCheck.ok ? [lmpCheck.error] : []),
    ...collectErrors(pC, pP),
  ];
  const ok = !!lmpCheck && lmpCheck.ok && pC.ok && pP.ok;
  const late = ok && !!lmpCheck && lmpCheck.ok && lmpCheck.late;
  const cycles = ok ? predictCycles(lmp, c, p, 3) : [];
  return (
    <Layout
      form={<>
        <Field label={L ? "Hari pertama haid terakhir" : "First day of your last period"} hint={L ? `Maksimal ${LMP_MAX_AGE_DAYS} hari yang lalu.` : `Up to ${LMP_MAX_AGE_DAYS} days ago.`}>
          {(id) => <input id={id} type="date" max={lmp ? todayIso() : undefined} value={lmp} onChange={(e) => setLmp(e.target.value)} className={inputCls} />}
        </Field>
        <NumberInput label={L ? "Panjang siklus rata-rata" : "Average cycle length"} unit={L ? "hari" : "days"} integer value={cycle} onChange={setCycle} invalid={!pC.ok} hint={L ? "Dihitung dari hari pertama haid ke hari pertama haid berikutnya. Umumnya 21–35 hari; alat ini menerima 21–45." : "From the first day of one period to the first day of the next. Usually 21–35 days; this tool accepts 21–45."} />
        <NumberInput label={L ? "Lama haid" : "Period length"} unit={L ? "hari" : "days"} integer value={len} onChange={setLen} invalid={!pP.ok} />
      </>}
      result={<Result>{ok ? <>
        {late && (
          <p className="mb-3 rounded-md bg-amber-50 p-2 text-xs text-amber-900">{L ? "Haid berikutnya seharusnya sudah lewat lebih dari 7 hari. Bila mungkin hamil, lakukan tes kehamilan; bila tidak, pertimbangkan periksa ke dokter atau bidan." : "Your next period appears to be more than 7 days late. If pregnancy is possible, take a pregnancy test; otherwise consider seeing a doctor or midwife."}</p>
        )}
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
      </> : <Invalid locale={locale} errors={errors} />}</Result>}
    />
  );
}

/* ---------- Konversi satuan ---------- */

function Konversi({ locale }: { locale: Locale }) {
  const L = locale === "id";
  const [key, setKey] = useState<ConvKey>("glucose");
  const [dir, setDir] = useState<"ab" | "ba">("ab");
  const [val, setVal] = useState("100");
  const c = conversions.find((x) => x.key === key) ?? conversions[0];
  const r = convert(c.key, dir, val);
  const from = dir === "ab" ? c.a : c.b, to = dir === "ab" ? c.b : c.a;
  const outDigits = dir === "ab" ? c.digits : Math.max(0, c.digits - 1);
  // Kreatinin: µmol/L → mg/dL butuh 2 desimal.
  const digits = c.key === "creat" && dir === "ba" ? 2 : outDigits;
  return (
    <Layout
      form={<>
        <Select label={L ? "Jenis" : "Type"} value={c.key} onChange={setKey} options={conversions.map((k) => ({ value: k.key, label: k.label[locale] }))} />
        <Select label={L ? "Arah" : "Direction"} value={dir} onChange={setDir} options={[{ value: "ab", label: `${c.a} → ${c.b}` }, { value: "ba", label: `${c.b} → ${c.a}` }]} />
        <NumberInput label={L ? "Nilai" : "Value"} unit={from} value={val} onChange={setVal} invalid={!r.ok} />
      </>}
      result={<Result>{r.ok ? <>
        <p className="text-sm text-slate-600">{fmt(parseDecimal(val), locale, 2).replace(/[,.]00$/, "")} {from} =</p>
        <Big value={fmt(r.value, locale, digits)} unit={to} />
        {key === "vitd" && <p className="mt-3 text-xs text-slate-600">{L ? "Konversi IU berbeda untuk tiap zat. Angka ini hanya untuk vitamin D (1 mcg = 40 IU; 1 IU = 0,025 mcg)." : "IU conversions differ by substance. This is for vitamin D only (1 mcg = 40 IU; 1 IU = 0.025 mcg)."}</p>}
        {key === "creat" && <p className="mt-3 text-xs text-slate-600">{L ? "1 mg/dL kreatinin = 88,4 µmol/L." : "1 mg/dL creatinine = 88.4 µmol/L."}</p>}
        {(key === "glucose" || key === "chol" || key === "tg" || key === "creat") && <p className="mt-3 text-xs text-slate-600">{L ? "Untuk membaca hasil lab, ikuti nilai rujukan yang tercetak di lembar hasil lab dan penjelasan dokter." : "To interpret lab results, use the reference range printed on your lab report and your doctor's advice."}</p>}
      </> : <Invalid locale={locale} errors={[r.error]} />}</Result>}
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
