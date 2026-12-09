# Audit Kalkulator Kesehatan sakitapa

Tanggal audit: 8 Desember 2026. Cakupan: 8 kalkulator di `src/components/tools/Calculators.tsx`.
Rumus dipindah ke `src/lib/tools/formulas.ts` (fungsi murni, tanpa React). Tes: `tests/tools/formulas.test.ts`
(`node --import tsx --test tests/tools/*.test.ts`, 26 tes lulus). `selfTests` (17 pemeriksaan jawaban-diketahui) diekspor untuk self-test runtime.

> **Status semua alat: SIAP DITINJAU AHLI (belum ditinjau).**
> Audit ini dilakukan oleh asisten AI terhadap sumber publik. Alat **belum boleh disebut "ditinjau dokter/ahli gizi"**
> sampai dokter (BMI, BMR, TDEE, tidur, menstruasi, konversi lab) dan ahli gizi (kalori, protein) mengisi daftar periksa di bawah.

## Temuan lintas alat

| # | Temuan | Dampak | Perbaikan |
|---|---|---|---|
| 1 | `type="number"` membuang input berkoma ("70,5") di banyak browser/keyboard → kolom dianggap kosong | Pengguna Indonesia tidak bisa memasukkan desimal | `type="text"` + `inputMode="decimal"/"numeric"`; `parseDecimal` menerima koma/titik |
| 2 | `parseFloat` menerima sampah ("70kg" → 70, "1e3" → 1000) | Hasil diam-diam salah | Parser ketat (regex); teks campuran/eksponen/pemisah ganda ditolak |
| 3 | Pesan galat generik ("Isi semua kolom…") | Pengguna tidak tahu kolom mana yang salah | Pesan per kolom dwibahasa (kosong / bukan angka / di luar rentang / harus bulat) + `aria-invalid` + bingkai merah |
| 4 | Usia desimal diterima | Kecil | Usia, panjang siklus, lama haid wajib bilangan bulat |
| 5 | Target sentuh input ±42 px | Di bawah 44 px | `min-h-11` (44 px), `text-base` (16 px, mencegah zoom iOS) |

Batas masuk akal (alat dewasa): tinggi 100–250 cm, berat 20–400 kg, usia 18–100 tahun (bulat), siklus 21–45 hari, lama haid 1–10 hari.
Batas bawah 30 cm / 2 kg yang diusulkan hanya relevan untuk alat anak (lihat roadmap); untuk alat dewasa nilai itu pasti salah ketik.

**Privasi (semua alat):** dikonfirmasi tidak ada `fetch`, `localStorage`, `sessionStorage`, cookie, atau analitik di komponen/rumus.
Uji Playwright: 0 request ke luar origin dan `localStorage` kosong setelah membuka 16 halaman. Semua state hanya di memori React.

**Mobile (semua alat):** Playwright 360×740, `/id` dan `/en` untuk 8 alat: `scrollWidth == clientWidth` (360) di semua halaman,
semua input/select tinggi 44 px dan punya `<label for>`. Tidak ada error JS. (Catatan: menu navigasi situs memakai `min-w-max` di dalam kontainer gulir; bukan bagian alat.)

---

## 1. BMI (`bmi`)
- **Rumus:** BMI = kg / m².
- **Kategori:** WHO (<18,5 | 18,5–24,9 | 25–29,9 | ≥30); Kemenkes RI/P2PTM (<17,0 kurus berat | 17,0–18,4 kurus ringan | 18,5–25,0 normal | 25,1–27,0 gemuk ringan | >27,0 gemuk berat); **baru:** Asia-Pasifik WHO WPRO 2000 (<18,5 | 18,5–22,9 | 23–24,9 berisiko | 25–29,9 obesitas I | ≥30 obesitas II). Rentang berat normal = 18,5–24,9 × m².
- **Rujukan:** https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight ; tabel Kemenkes (dikutip ulang) https://health.detik.com/berita-detikhealth/d-7481184/tabel-berat-badan-ideal-dari-kemenkes ; PNPK Tata Laksana Obesitas Dewasa (KMK HK.01.07/MENKES/509/2025) https://www.kemkes.go.id/id/pnpk-tata-laksana-obesitas-dewasa (ringkasan sekunder menyatakan memakai cutoff Asia-Pasifik: https://legawa.com/obrolan-kesehatan/mengupas-pedoman-nasional-terbaru-tata-laksana-obesitas-dewasa-2025/ ).
- **Bug diperbaiki:** (a) kategori dihitung dari nilai mentah sementara angka tampil dibulatkan 1 desimal → BMI 24,96 tampil "25,0" tapi berlabel "Normal"; BMI 25,05 jatuh di celah 25,0–25,1 Kemenkes. Sekarang klasifikasi memakai nilai yang dibulatkan 1 desimal. (b) batas validasi 25–300 kg / 120–230 cm diganti 20–400 kg / 100–250 cm dengan pesan jelas.
- **Temuan penting untuk ahli:** cutoff Kemenkes yang dipakai (17/18,5/25/27) adalah tabel P2PTM lama; PNPK Obesitas Dewasa 2025 (dan KMK 1205/2026 versi bahasa Inggris) **menurut sumber sekunder** memakai cutoff Asia-Pasifik (23/25/30). PDF KMK tidak bisa diunduh dari kontainer ini — **perlu verifikasi langsung oleh dokter**, lalu putuskan apakah label "Kategori Kemenkes RI" diganti.
- **Batasan (ditampilkan):** tidak membedakan otot/lemak; tidak untuk hamil, anak, remaja; bukan diagnosis.

## 2. BMR (`bmr`)
- **Rumus:** Mifflin-St Jeor: 10·kg + 6,25·cm − 5·usia + 5 (pria) / −161 (wanita). Benar, tidak diubah.
- **Rujukan:** Mifflin MD dkk. Am J Clin Nutr 1990;51:241–7, https://pubmed.ncbi.nlm.nih.gov/2305711/
- **Bug:** tidak ada pada rumus. Validasi diperketat (usia bulat 18–100).
- **Batasan (ditampilkan):** dewasa tidak hamil/menyusui; bisa meleset ±10% (otot sangat banyak, obesitas berat). Studi asal usia 19–78.

## 3. TDEE (`tdee`)
- **Rumus:** BMR × faktor aktivitas 1,2 / 1,375 / 1,55 / 1,725 / 1,9 (faktor konvensional, bukan PAL FAO/WHO).
- **Rujukan:** Mifflin 1990; FAO/WHO/UNU Human energy requirements 2004, https://www.fao.org/4/y5686e/y5686e00.htm
- **Perbaikan:** faktor diambil dari daftar tetap (`activityFactor`), nilai asing → tidak dihitung.
- **Batasan:** ±10–20%; dewasa tidak hamil/menyusui. Catatan untuk ahli: faktor 1,2–1,9 bukan PAL FAO/WHO (1,40–2,40) — keduanya tidak setara; pertimbangkan menyebutkan ini di teks "Cara menghitung".

## 4. Kalori (`kalori`)
- **Rumus:** jaga = TDEE; turun ≈ TDEE − 500 kkal (±0,5 kg/minggu); naik = TDEE + 300.
- **Rujukan:** NIH NIDDK Body Weight Planner https://www.niddk.nih.gov/bwp ; NHLBI (asupan minimum 1.200 wanita / 1.500 pria tanpa pengawasan) https://www.nhlbi.nih.gov/health/educational/lose_wt/eat/calories.htm
- **Bug diperbaiki:** peringatan hanya muncul bila target < BMR; sekarang juga bila < 1.200 kkal (P) / 1.500 kkal (L).
- **Batasan (ditampilkan):** bukan resep diet; tidak untuk hamil/menyusui, anak, penyakit kronis. Aturan 500 kkal ≈ 0,5 kg/minggu adalah penyederhanaan (penurunan melambat seiring waktu).

## 5. Protein (`protein`)
- **Rumus:** kg × g/kg: dewasa 0,8; lansia 65+ 1,0–1,2; latihan rutin/atlet 1,2–2,0.
- **Rujukan:** IOM DRI (RDA 0,8 g/kg) https://nap.nationalacademies.org/catalog/10490 ; PROT-AGE (Bauer 2013) https://pubmed.ncbi.nlm.nih.gov/23867520/ ; ACSM/AND/DC 2016 https://pubmed.ncbi.nlm.nih.gov/26920240/ ; AKG Permenkes 28/2019 https://peraturan.bpk.go.id/Details/138621/permenkes-no-28-
- **Perubahan:** ditambah pembanding AKG Indonesia (dewasa 19–64: 65 g L / 60 g P; 65+: 64 / 58 — angka dari ringkasan sekunder, cek tabel PMK). AKG ≈ 1,0–1,1 g/kg berat acuan, lebih tinggi dari RDA AS 0,8 g/kg.
- **Batasan (ditampilkan):** hamil/menyusui, anak, penyakit ginjal/hati berbeda; pada obesitas, per kg berat aktual bisa terlalu tinggi.

## 6. Tidur (`tidur`)
- **Rumus:** durasi dari tabel; jam tidur = jam bangun − durasi − 15 menit.
- **Rujukan:** CDC https://www.cdc.gov/sleep/about/ (merangkum NSF 2015, AASM pediatri 2016 https://jcsm.aasm.org/doi/10.5664/jcsm.5866 , AASM/SRS dewasa 2015).
- **Bug diperbaiki:** kelompok "13–18 tahun" tumpang tindih dengan "18–60" → diganti "13–17 tahun" sesuai CDC. Parsing jam bangun diperketat (`bedtime` mengembalikan null untuk input tidak sah).
- **Catatan ahli:** CDC menulis dewasa 18–60 "7 jam atau lebih"; alat menampilkan 7–9 (batas atas dari NSF).
- **Batasan (ditampilkan):** rekomendasi populasi sehat, bukan diagnosis gangguan tidur.

## 7. Kalender menstruasi (`menstruasi`)
- **Rumus:** haid berikut = HPHT + n × siklus; ovulasi = haid berikut − 14 hari; masa subur = ovulasi −5 s.d. +1 hari.
- **Rujukan:** Wilcox AJ dkk. NEJM 1995 https://www.nejm.org/doi/full/10.1056/NEJM199512073332301 ; ACOG https://www.acog.org/womens-health/faqs/fertility-awareness-based-methods-of-family-planning
- **Bug diperbaiki:** (a) tanggal tidak ada (mis. 2024-02-30) lolos regex lalu `toISOString()` melempar RangeError → **halaman crash**; kini divalidasi. (b) HPHT di masa depan atau >180 hari lalu diterima dan menghasilkan prediksi tak bermakna; kini ditolak dengan pesan. (c) baru: peringatan bila haid terlambat >7 hari (sarankan tes kehamilan/periksa).
- **Catatan ahli:** Wilcox mendefinisikan jendela 6 hari yang berakhir di hari ovulasi; +1 hari adalah margin konservatif. Fase luteal 14 hari tetap adalah asumsi (nyata 7–19 hari).
- **Batasan (ditampilkan):** hanya perkiraan, **bukan alat kontrasepsi**; siklus tidak teratur/nyeri berat/perdarahan banyak perlu diperiksa.

## 8. Konversi satuan (`konversi`)
- **Faktor:** glukosa 18,016; kolesterol 38,67; trigliserida 88,57 (mg/dL per mmol/L); **kreatinin 88,4** µmol/L per mg/dL (baru); vitamin D 1 µg = 40 IU (1 IU = 0,025 µg); °F = °C × 9/5 + 32; 1 kg = 2,20462 lb; 1 inci = 2,54 cm.
- **Rujukan:** NIH ODS Vitamin D https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/ ; tabel konversi SI (AMA Manual of Style, SI conversion calculator) https://www.amamanualofstyle.com/page/si-conversion-calculator
- **Bug diperbaiki:** nilai negatif diterima ("-5 mg/dL"), suhu di bawah nol mutlak diterima, angka sangat besar tidak dibatasi. Kini ditolak dengan pesan. Kreatinin ditambahkan.
- **Batasan (ditampilkan):** IU hanya untuk vitamin D; interpretasi lab ikuti nilai rujukan laboratorium.

---

## Hal di luar file yang saya miliki (untuk pemilik `src/app/[lang]/tools/[tool]/page.tsx`)
Bagian "Cara menghitung / Sumber" di halaman perlu diperbarui agar sesuai alat:
- BMI: tambahkan "WHO Expert Consultation, Lancet 2004 (Asia-Pasifik)" / "PNPK Tata Laksana Obesitas Dewasa, KMK HK.01.07/MENKES/509/2025".
- Protein: tambahkan "Permenkes RI No. 28 Tahun 2019 tentang AKG".
- Konversi: tambahkan "Kreatinin: 1 mg/dL = 88,4 µmol/L".
- Tidur: sebut kelompok 13–17 tahun.
- Sebaiknya sumber ditampilkan sebagai tautan (URL di atas).

> Catatan sumber: URL CDC, Kemenkes, detik, legawa, PMK 28/2019 dibuka saat audit. URL jurnal (PubMed/NEJM/JCSM), FAO, NHLBI, ACOG, AMA ditulis dari pengetahuan umum dan **belum dibuka satu per satu** — peninjau mohon cek tautannya.

## Daftar periksa peninjau ahli
Nama peninjau, profesi, nomor STR, tanggal: ____________________

- [ ] BMI: pilih cutoff resmi Indonesia (tabel P2PTM 17/18,5/25/27 vs PNPK 2025 Asia-Pasifik 23/25/30); cek label kategori.
- [ ] BMI: setuju klasifikasi memakai nilai dibulatkan 1 desimal.
- [ ] BMR/TDEE: Mifflin-St Jeor dan faktor 1,2–1,9 layak untuk populasi dewasa Indonesia; teks batasan memadai.
- [ ] Kalori: defisit 500 / surplus 300 kkal dan ambang peringatan 1.200/1.500 kkal sesuai praktik.
- [ ] Protein: rentang g/kg dan angka AKG 2019 (cek tabel PMK 28/2019 langsung).
- [ ] Tidur: tabel usia dan pembulatan 7–9 jam dewasa.
- [ ] Menstruasi: asumsi luteal 14 hari, jendela subur −5/+1, batas HPHT 180 hari, peringatan terlambat >7 hari, teks "bukan kontrasepsi".
- [ ] Konversi: faktor glukosa, kolesterol, trigliserida, kreatinin, vitamin D.
- [ ] Batas validasi input (tinggi, berat, usia, siklus) masuk akal.
- [ ] Teks bahasa Indonesia dan Inggris jelas untuk orang awam dan tidak terbaca sebagai diagnosis.
- [ ] Setelah semua dicentang: ubah status menjadi "DITINJAU oleh … (tanggal)" dan tampilkan di halaman.
