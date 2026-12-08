import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  AKG_PROTEIN, FIELDS, activityFactor, activityLevels, addDays, asiaPacificBmiClass, bedtime, bmi, bmrMifflin,
  calorieTargets, collectErrors, conversions, convert, daysBetween, healthyWeightRange, isValidIsoDate,
  kemenkesBmiClass, loseTargetNeedsSupervision, parseDecimal, predictCycles, proteinRange, runSelfTests,
  selfTests, sleepTable, tdee, todayIso, validateLmp, validateNumber, whoBmiClass,
} from "../../src/lib/tools/formulas";

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);
const val = (k: Parameters<typeof convert>[0], d: "ab" | "ba", v: string) => {
  const r = convert(k, d, v);
  assert.ok(r.ok, `convert ${k} ${d} ${v} gagal`);
  return r.value;
};

describe("parseDecimal", () => {
  test("koma dan titik desimal", () => {
    assert.equal(parseDecimal("70,5"), 70.5);
    assert.equal(parseDecimal("70.5"), 70.5);
    assert.equal(parseDecimal(" 160 "), 160);
    assert.equal(parseDecimal(",5"), 0.5);
    assert.equal(parseDecimal("-40"), -40);
  });
  test("menolak input tidak sah", () => {
    for (const s of ["", " ", "abc", "70kg", "1.000,5", "1,2,3", "1e3", "Infinity", "NaN", "--5", "."]) {
      assert.ok(Number.isNaN(parseDecimal(s)), s);
    }
    assert.ok(Number.isNaN(parseDecimal(undefined)));
    assert.ok(Number.isNaN(parseDecimal(null)));
  });
});

describe("validateNumber", () => {
  test("kosong, bukan angka, rentang, bilangan bulat — pesan dwibahasa", () => {
    const empty = validateNumber("", FIELDS.weightKg);
    assert.equal(empty.ok, false);
    if (!empty.ok) { assert.match(empty.error.id, /belum diisi/); assert.match(empty.error.en, /required/); }
    const nan = validateNumber("abc", FIELDS.weightKg);
    assert.ok(!nan.ok && /angka/.test(nan.error.id) && /number/.test(nan.error.en));
    const lo = validateNumber("0", FIELDS.weightKg);
    assert.ok(!lo.ok && /20–400 kg/.test(lo.error.id));
    assert.ok(!validateNumber("-60", FIELDS.weightKg).ok);
    assert.ok(!validateNumber("401", FIELDS.weightKg).ok);
    assert.ok(!validateNumber("99", FIELDS.heightCm).ok);
    assert.ok(!validateNumber("251", FIELDS.heightCm).ok);
    assert.ok(!validateNumber("17", FIELDS.ageAdult).ok);
    assert.ok(!validateNumber("30,5", FIELDS.ageAdult).ok, "usia harus bulat");
    assert.ok(!validateNumber("20", FIELDS.cycleDays).ok);
    assert.ok(!validateNumber("46", FIELDS.cycleDays).ok);
  });
  test("batas inklusif & koma desimal", () => {
    assert.deepEqual(validateNumber("20", FIELDS.weightKg), { ok: true, value: 20 });
    assert.deepEqual(validateNumber("400", FIELDS.weightKg), { ok: true, value: 400 });
    assert.deepEqual(validateNumber("70,5", FIELDS.weightKg), { ok: true, value: 70.5 });
    assert.deepEqual(validateNumber("21", FIELDS.cycleDays), { ok: true, value: 21 });
    assert.deepEqual(validateNumber("45", FIELDS.cycleDays), { ok: true, value: 45 });
    assert.equal(collectErrors(validateNumber("", FIELDS.weightKg), validateNumber("160", FIELDS.heightCm)).length, 1);
  });
});

describe("BMI", () => {
  test("rumus", () => {
    near(bmi(70, 175), 22.857, 1e-3);
    near(bmi(60, 160), 23.4375);
    assert.ok(Number.isNaN(bmi(0, 160)));
    assert.ok(Number.isNaN(bmi(60, 0)));
    assert.ok(Number.isNaN(bmi(-60, 160)));
  });
  test("WHO: batas 18,5 / 25 / 30, dibulatkan 1 desimal", () => {
    assert.equal(whoBmiClass(18.44), "under");
    assert.equal(whoBmiClass(18.45), "normal"); // tampil 18,5
    assert.equal(whoBmiClass(24.9), "normal");
    assert.equal(whoBmiClass(24.96), "over"); // tampil 25,0
    assert.equal(whoBmiClass(29.9), "over");
    assert.equal(whoBmiClass(30), "obese");
  });
  test("Kemenkes: <17 | 17–18,4 | 18,5–25,0 | 25,1–27,0 | >27,0", () => {
    assert.equal(kemenkesBmiClass(16.9), "thinSevere");
    assert.equal(kemenkesBmiClass(17.0), "thinMild");
    assert.equal(kemenkesBmiClass(18.4), "thinMild");
    assert.equal(kemenkesBmiClass(18.5), "normal");
    assert.equal(kemenkesBmiClass(25.0), "normal");
    assert.equal(kemenkesBmiClass(25.04), "normal"); // celah 25,0–25,1 tidak ada lagi
    assert.equal(kemenkesBmiClass(25.05), "fatMild");
    assert.equal(kemenkesBmiClass(25.1), "fatMild");
    assert.equal(kemenkesBmiClass(27.0), "fatMild");
    assert.equal(kemenkesBmiClass(27.1), "fatSevere");
  });
  test("Asia-Pasifik: 18,5 / 23 / 25 / 30", () => {
    assert.equal(asiaPacificBmiClass(18.4), "under");
    assert.equal(asiaPacificBmiClass(22.9), "normal");
    assert.equal(asiaPacificBmiClass(23), "atRisk");
    assert.equal(asiaPacificBmiClass(24.9), "atRisk");
    assert.equal(asiaPacificBmiClass(25), "obese1");
    assert.equal(asiaPacificBmiClass(30), "obese2");
  });
  test("rentang berat normal", () => {
    const [lo, hi] = healthyWeightRange(160);
    near(lo, 47.36, 1e-9);
    near(hi, 63.744, 1e-9);
  });
});

describe("BMR / TDEE / kalori", () => {
  test("Mifflin-St Jeor", () => {
    near(bmrMifflin("m", 80, 180, 30), 1780);
    near(bmrMifflin("f", 60, 160, 30), 1289);
    near(bmrMifflin("m", 80, 180, 30) - bmrMifflin("f", 80, 180, 30), 166);
  });
  test("faktor aktivitas", () => {
    assert.deepEqual(activityLevels.map((a) => a.factor), [1.2, 1.375, 1.55, 1.725, 1.9]);
    assert.equal(activityFactor("1.55"), 1.55);
    assert.ok(Number.isNaN(activityFactor("9")));
    near(tdee(1289, 1.375), 1772.375);
  });
  test("target kalori & peringatan", () => {
    assert.deepEqual(calorieTargets(2000), { maintain: 2000, lose: 1500, gain: 2300 });
    assert.equal(loseTargetNeedsSupervision("f", 1289, 1772), true); // 1272 < BMR
    assert.equal(loseTargetNeedsSupervision("m", 1780, 2759), false);
    assert.equal(loseTargetNeedsSupervision("m", 1300, 1900), true); // 1400 < 1500
  });
});

describe("Protein", () => {
  test("rentang g/kg", () => {
    assert.deepEqual(proteinRange(60, "adult"), [48, 48]);
    const [a, b] = proteinRange(70, "older");
    near(a, 70); near(b, 84);
    assert.deepEqual(proteinRange(50, "active"), [60, 100]);
  });
  test("AKG 2019", () => {
    assert.equal(AKG_PROTEIN.m["19-64"], 65);
    assert.equal(AKG_PROTEIN.f["19-64"], 60);
  });
});

describe("Tidur", () => {
  test("tabel CDC/AASM/NSF", () => {
    assert.equal(sleepTable.length, 9);
    assert.deepEqual([sleepTable[0].min, sleepTable[0].max], [14, 17]);
    assert.deepEqual([sleepTable[5].min, sleepTable[5].max], [8, 10]);
    assert.equal(sleepTable[5].en, "13–17 years");
    assert.deepEqual([sleepTable[8].min, sleepTable[8].max], [7, 8]);
    assert.ok(sleepTable.slice(0, 4).every((r) => r.naps));
  });
  test("jam tidur", () => {
    assert.equal(bedtime("06:00", 9), "20:45");
    assert.equal(bedtime("06:00", 7), "22:45");
    assert.equal(bedtime("00:30", 8), "16:15");
    assert.equal(bedtime("6:05", 7.5), "22:20");
    assert.equal(bedtime("", 8), null);
    assert.equal(bedtime("25:00", 8), null);
    assert.equal(bedtime("ab:cd", 8), null);
  });
});

describe("Menstruasi", () => {
  test("tanggal", () => {
    assert.ok(isValidIsoDate("2024-02-29"));
    assert.ok(!isValidIsoDate("2023-02-29"));
    assert.ok(!isValidIsoDate("2024-02-30"));
    assert.ok(!isValidIsoDate("2024-13-01"));
    assert.ok(!isValidIsoDate(""));
    assert.ok(!isValidIsoDate("01/02/2024"));
    assert.equal(addDays("2024-12-31", 1), "2025-01-01");
    assert.equal(daysBetween("2025-01-01", "2025-03-01"), 59);
    assert.equal(todayIso(new Date(2025, 0, 5, 23, 59)), "2025-01-05");
  });
  test("prediksi siklus 28 hari", () => {
    const [c1, c2, c3] = predictCycles("2025-01-01", 28, 5);
    assert.deepEqual(c1, { start: "2025-01-29", end: "2025-02-02", ov: "2025-01-15", fertileStart: "2025-01-10", fertileEnd: "2025-01-16" });
    assert.equal(c2.start, "2025-02-26");
    assert.equal(c3.start, "2025-03-26");
  });
  test("siklus 21 dan 45 hari (batas)", () => {
    assert.equal(predictCycles("2025-01-01", 21, 3)[0].ov, "2025-01-08");
    assert.equal(predictCycles("2025-01-01", 45, 7)[0].ov, "2025-02-01");
  });
  test("input tidak sah tidak crash", () => {
    assert.deepEqual(predictCycles("2024-02-30", 28, 5), []);
    assert.deepEqual(predictCycles("", 28, 5), []);
    assert.deepEqual(predictCycles("2025-01-01", NaN, 5), []);
  });
  test("validateLmp", () => {
    const today = "2025-06-30";
    assert.equal(validateLmp("", today, 28).ok, false);
    assert.equal(validateLmp("2025-02-30", today, 28).ok, false);
    const fut = validateLmp("2025-07-01", today, 28);
    assert.ok(!fut.ok && /masa depan/.test(fut.error.id) && /future/.test(fut.error.en));
    assert.equal(validateLmp("2024-12-01", today, 28).ok, false); // > 180 hari
    assert.deepEqual(validateLmp("2025-06-20", today, 28), { ok: true, late: false });
    assert.deepEqual(validateLmp("2025-05-25", today, 28), { ok: true, late: true }); // 36 hari > 28+7
    assert.deepEqual(validateLmp("2025-05-27", today, 28), { ok: true, late: false }); // 34 hari
  });
});

describe("Konversi", () => {
  test("faktor laboratorium", () => {
    near(val("glucose", "ab", "100"), 100 / 18.016);
    near(val("glucose", "ba", "7"), 126.112);
    near(val("chol", "ab", "200"), 200 / 38.67);
    near(val("tg", "ab", "150"), 150 / 88.57);
    near(val("creat", "ab", "1,2"), 106.08);
    near(val("creat", "ba", "88,4"), 1);
    near(val("vitd", "ab", "1000"), 25);
    near(val("vitd", "ba", "1"), 40);
  });
  test("suhu, berat, panjang, massa", () => {
    near(val("temp", "ab", "37"), 98.6);
    near(val("temp", "ab", "0"), 32);
    near(val("temp", "ba", "212"), 100);
    near(val("temp", "ab", "-40"), -40);
    near(val("weight", "ab", "1"), 2.20462);
    near(val("weight", "ba", "2.20462"), 1);
    near(val("length", "ba", "1"), 2.54);
    near(val("mass", "ab", "1"), 1000);
  });
  test("bolak-balik konsisten", () => {
    for (const c of conversions) near(c.toA(c.toB(123.45)), 123.45, 1e-9);
  });
  test("validasi", () => {
    const neg = convert("glucose", "ab", "-5");
    assert.ok(!neg.ok && /negatif/.test(neg.error.id));
    assert.ok(!convert("temp", "ab", "-300").ok);
    assert.ok(!convert("temp", "ba", "-460").ok);
    assert.ok(convert("temp", "ab", "-10").ok);
    assert.ok(!convert("glucose", "ab", "").ok);
    assert.ok(!convert("glucose", "ab", "abc").ok);
    assert.ok(!convert("glucose", "ab", "1e9").ok);
    assert.ok(!convert("glucose", "ab", "99999999").ok);
    assert.ok(!convert("nope" as never, "ab", "1").ok);
    assert.ok(convert("glucose", "ab", "0").ok);
  });
});

describe("selfTests", () => {
  test("semua lulus", () => {
    assert.ok(selfTests.length >= 10);
    for (const r of runSelfTests()) assert.ok(r.pass, r.name);
  });
});
