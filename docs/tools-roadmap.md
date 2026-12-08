# Roadmap Alat Kesehatan Deterministik (tanpa biaya AI)

Tanggal: 8 Desember 2026. Semua usulan berupa rumus/tabel tetap yang berjalan di browser (sama seperti 8 alat sekarang).

## Bukti permintaan (apa yang sebenarnya ditemukan)
Data volume pencarian (Google Trends / Keyword Planner) **tidak bisa diakses** dari lingkungan ini. Bukti yang dipakai adalah proksi:
1. **Pesaing utama sudah membangun alat yang sama** — tanda permintaan nyata dan juga persaingan SERP ketat.
   Hellosehat "Alat Unggulan / Cek Kesehatan": Kalkulator BMI, Kalori, Detak Jantung, Pengingat Jadwal Imunisasi, Kalkulator Kehamilan (HPL), Tes Stimulasi Anak, Deteksi Anemia Anak (https://hellosehat.com/author/dini/), plus Grafik Pertumbuhan Anak/Bayi (https://hellosehat.com/health-tools/grafik-pertumbuhan-anak/).
2. **Kalkulator HPL/usia kehamilan**: halaman khusus di Halodoc, Hellosehat, Alodokter, Orami, HaiBunda (https://www.alodokter.com/hitung-tanggal-kelahirannya-dengan-kalkulator-kehamilan , https://hellosehat.com/cek-kesehatan/kalkulator-hari-perkiraan-lahir/ , https://www.orami.co.id/magazine/kalkulator-kehamilan) — banyak artikel turunan = topik bervolume tinggi.
3. **Berat badan ideal anak / grafik pertumbuhan**: Halodoc, Hellosehat, Alodokter, miniwebtool versi Indonesia (https://www.halodoc.com/artikel/kalkulator-berat-badan-ideal-anak-hitung-dan-pantau , https://www.alodokter.com/kalkulator-imt-anak-inilah-cara-menghitung-dan-membaca-hasilnya).
4. **Jadwal imunisasi IDAI**: liputan berita tiap tahun (Kumparan, Popmama, Halodoc, CNN Indonesia "IDAI Umumkan Jadwal Imunisasi Anak 2027", https://www.cnnindonesia.com/gaya-hidup/20261130071904-255-1433044/idai-umumkan-jadwal-imunisasi-anak-2027) — permintaan tinggi tapi jadwal berubah tiap tahun.
5. **FINDRISC**: sudah ada versi Indonesia tervalidasi (https://pmc.ncbi.nlm.nih.gov/articles/PMC9302803/ ; Yogyakarta https://doi.org/10.33084/bjop.v4i1.1575) — basis ilmiah kuat, tetapi bukti volume pencarian lemah.
6. Berat badan ideal dewasa (tabel Kemenkes) banyak diliput detikHealth (https://health.detik.com/berita-detikhealth/d-7481184/tabel-berat-badan-ideal-dari-kemenkes).

Skala: Permintaan T/S/R (tinggi/sedang/rendah, dari proksi di atas); Upaya 1–5; Risiko medis R/S/T; Tinjauan ahli wajib?

| Alat | Permintaan | Upaya | Risiko | Ahli wajib | Dasar |
|---|---|---|---|---|---|
| HPL & usia kehamilan (Naegele, dari HPHT; opsi dari USG) | T | 1 | S | Ya (dokter kandungan/bidan) | Naegele: HPHT + 280 hari (koreksi siklus ≠ 28: + (siklus − 28)); ACOG CO 700 |
| Berat badan ideal dewasa (rentang BMI normal; opsi Broca modifikasi) | T | 1 | R | Ringan | Sudah ada di BMI; halaman terpisah untuk SEO |
| Ovulasi / masa subur (halaman terpisah, memakai rumus kalender yang ada) | T | 1 | S | Sudah dalam audit | Wilcox 1995 |
| Status gizi anak 0–5 th (BB/U, TB/U, BB/TB, IMT/U z-score WHO LMS) | T | 4 | T | Ya (dokter anak/ahli gizi) | WHO Child Growth Standards 2006 (tabel LMS), PMK 2/2020 Standar Antropometri Anak |
| IMT/U anak 5–18 th (WHO 2007 LMS) | S | 3 | T | Ya | WHO Growth Reference 2007; PMK 2/2020 |
| Lingkar pinggang / obesitas sentral | S | 1 | R | Ringan | Asia: ≥90 cm pria, ≥80 cm wanita (IDF/WHO WPRO); cek PNPK Obesitas 2025 |
| Kebutuhan air minum | S | 1 | R | Ringan | AKG 2019 (air dewasa 2.350–2.500 mL); EFSA 2010; hati-hati gagal jantung/ginjal |
| Kategori tekanan darah | S | 1 | S | Ya | Konsensus PERHI 2021 / ESH; harus ada saran rujuk jika krisis (≥180/120) |
| Risiko diabetes (FINDRISC versi Indonesia) | R–S | 2 | S | Ya | Lindström & Tuomilehto 2003; validasi Indonesia (PMC9302803) |
| Jadwal imunisasi IDAI (pengingat dari tanggal lahir) | T | 3 + pemeliharaan tahunan | T | Ya (dokter anak), tiap tahun | Jadwal IDAI terbaru + program Kemenkes (KMK 1098/2024 dll.) |
| Konversi HbA1c % ↔ mmol/mol & asam urat mg/dL ↔ µmol/L | S | 1 | R | Ringan | IFCC = (NGSP − 2,15) × 10,929; asam urat × 59,48 |
| Hal terkait BPJS (iuran, faskes) | — | — | — | — | **Tidak disarankan**: bukan rumus kesehatan, aturan sering berubah, risiko informasi kedaluwarsa |

## Rekomendasi 5 teratas
1. **Kalkulator HPL & usia kehamilan** — permintaan tertinggi, rumus sederhana (Naegele + koreksi panjang siklus), cocok dengan alat menstruasi yang sudah ada. Wajib tinjauan dokter kandungan/bidan; tampilkan "USG trimester pertama lebih akurat" dan tanda bahaya kehamilan.
2. **Berat badan ideal dewasa** — upaya minimal (pakai `healthyWeightRange` yang sudah ada), risiko rendah, kata kunci populer. Tampilkan rentang, bukan satu angka.
3. **Status gizi anak (z-score WHO, mulai BB/U, TB/U, BB/TB 0–5 th)** — nilai tinggi untuk orang tua (isu stunting), tetapi upaya dan risiko tertinggi: butuh tabel LMS WHO resmi (~ ratusan KB, bisa dibundel statis), uji terhadap kalkulator WHO Anthro, dan tinjauan dokter anak. Untuk alat anak, batas input lebar (tinggi 30–250 cm, berat 2–400 kg) baru masuk akal di sini.
4. **Lingkar pinggang + kebutuhan air minum** — dua alat kecil berisiko rendah, cepat dibuat, memperkuat klaster "berat badan & gizi".
5. **Kategori tekanan darah** — sangat relevan (prevalensi hipertensi tinggi), rumus berupa tabel; wajib pesan "ukur ulang, bukan diagnosis" dan rujukan darurat untuk nilai krisis.

Ditunda: jadwal imunisasi IDAI (beban pemeliharaan tahunan + risiko tinggi bila kedaluwarsa), FINDRISC (bagus secara ilmiah, permintaan belum terbukti — bisa jadi alat ke-6/7).

Semua alat baru: pakai pola yang sama — rumus murni di `src/lib/tools/`, tes known-answer di `tests/tools/`, `selfTests`, validasi dwibahasa, tanpa penyimpanan data, status "SIAP DITINJAU AHLI (belum ditinjau)" sampai tinjauan selesai.
