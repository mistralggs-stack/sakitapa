# Monetisasi sakitapa.com

Riset per **2026-12-08**. Semua sumber diakses pada 2026-12-08, kecuali disebut lain. Data terstruktur ada di `src/lib/monetization/programs.ts`.
Dokumen ini bukan nasihat hukum atau pajak. Butir bertanda ⚖️ perlu dicek ke konsultan.

---

## 1. Checklist kelayakan Google AdSense, dengan status sakitapa

| # | Syarat | Sumber | Status sakitapa |
|---|---|---|---|
| 1 | Pemohon berusia minimal 18 tahun | [AdSense 9724](https://support.google.com/adsense/answer/9724?hl=en) | Pastikan akun atas nama orang dewasa atau badan usaha |
| 2 | Bisa mengakses HTML situs untuk menaruh snippet di `<head>`. Alternatif verifikasi: ads.txt atau Search Console. Review biasanya beberapa hari, kadang 2–4 minggu | [AdSense 9061852](https://support.google.com/adsense/answer/9061852?hl=en) | Bisa (Next.js di Vercel). Domain kustom `sakitapa.com` sudah dikonfigurasi di `src/lib/site.ts`. **Pastikan produksi memakai domain itu, bukan `*.vercel.app`** |
| 3 | Konten "high-quality, original, and attract an audience" | [AdSense 9724](https://support.google.com/adsense/answer/9724?hl=en) | **Kurang.** Situs baru dengan trafik rendah. Perlu cukup artikel yang sudah direview dokter |
| 4 | Bahasa utama didukung | [AdSense 9727](https://support.google.com/adsense/answer/9727?hl=en) | OK, Bahasa Indonesia didukung |
| 5 | Kebijakan privasi wajib. Harus mengungkap pengumpulan, berbagi, dan penggunaan data, serta bahwa pihak ketiga dapat memasang/membaca cookie, web beacon, atau IP untuk iklan | [Publisher Policies](https://support.google.com/adsense/answer/10502938?hl=en) | **Belum ada** halaman privasi di `src/app/[lang]/` |
| 6 | Halaman Tentang dan Kontak. Bukan syarat tertulis AdSense, tetapi lazim dan menjadi sinyal kepercayaan | (praktik umum, tidak ada sumber resmi) | Tentang: ada. Disclaimer: ada. **Kontak: belum ada** |
| 7 | Tidak ada iklan di layar tanpa konten, berkonten rendah, atau "under construction" | [Publisher Policies](https://support.google.com/adsense/answer/10502938?hl=en) | Jangan pasang iklan di `/search` kosong, 404, halaman alat tanpa teks, atau halaman admin |
| 8 | Tidak memuat klaim kesehatan berbahaya atau yang bertentangan dengan konsensus ilmiah | [Publisher Policies](https://support.google.com/adsense/answer/10502938?hl=en) | Sudah sejalan dengan review dokter wajib. Pertahankan |
| 9 | Konten AI boleh, tetapi "generate many pages without adding value" bisa melanggar kebijakan spam (scaled content abuse). Wajib fact-check manual, termasuk title/meta/alt | [Google gen-AI guidance](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content) | Pipeline review dokter sudah mendukung. **Jangan publikasi massal**. Disarankan mencantumkan cara konten dibuat |
| 10 | ads.txt tidak wajib, tetapi "highly recommended". Format: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` di root | [AdSense 12171612](https://support.google.com/adsense/answer/12171612?hl=en) | **Belum ada** `public/ads.txt`. Tambahkan setelah mendapat pub-ID |
| 11 | CMP bersertifikat Google + IAB TCF untuk iklan personal ke EEA/UK (sejak 16 Jan 2024) dan Swiss (sejak 31 Jul 2024). Tidak berlaku untuk wilayah lain | [AdSense 13554116](https://support.google.com/adsense/answer/13554116?hl=en) | Trafik dari EEA/UK kecil. Pilihan: pakai CMP Google (Privacy & messaging) atau tampilkan iklan non-personal saja di wilayah itu |
| 12 | Pembayaran pada saldo US$100. Verifikasi alamat (PIN) pada US$10 | [AdSense 1709871](https://support.google.com/adsense/answer/1709871?hl=en) | — |
| 13 | Info pajak AS (W-8BEN atau W-8BEN-E, bisa klaim tax treaty) dan info pajak non-AS. Untuk Indonesia, sertifikat residensi bernama "Certificate of Taxpayer Residency" | [AdSense 10735961](https://support.google.com/adsense/answer/10735961?hl=en), [AdSense 14131950](https://support.google.com/adsense/answer/14131950?hl=en-GB) | ⚖️ Lihat bagian 6 |

**Kontrol iklan yang wajib di-set saat aktivasi.** Blokir kategori sensitif *Drugs & supplements*, *Weight loss*, *Cosmetic procedures and body modification*, dan *Sexual and reproductive health*. Pertimbangkan juga *Get rich quick*, *Dating*, dan *Sensationalism*. Sumber: [Block sensitive categories](https://support.google.com/admanager/answer/2541069?hl=en). Daftar ini dari Ad Manager, yang memakai kategori yang sama dengan AdSense. Pemblokiran ini penting karena kebijakan editorial sakitapa melarang promosi obat dan suplemen. Kebijakan Google Ads sendiri tetap mengizinkan iklan obat bebas dan telemedis bersertifikat di Indonesia ([Healthcare & medicines](https://support.google.com/adspolicy/answer/176031?hl=en)).

### Alternatif AdSense (status: belum memenuhi syarat)

| Jaringan | Syarat | Sumber |
|---|---|---|
| Ezoic | Minimal 250.000 pengguna aktif bulanan sejak 19 Feb 2026. Ada program Incubator (20 publisher per bulan). Halaman syaratnya memuat frasa *"Not offering … healthcare related content"*; ini ambigu, jadi tanyakan ke Ezoic | [Ezoic req.](https://support.ezoic.com/kb/article/getting-started-ezoics-requirements), [PR](https://www.prnewswire.com/news-releases/ezoic-raises-bar-to-250k-js-integration-for-full-revenue-platform-surges-in-popularity-with-web-builders-302692672.html) |
| Journey by Mediavine | Minimal 5.000 sesi per bulan dari AS/UK/CA/AU/DE/FR/NL. Domain berumur minimal 4 bulan. Mediavine penuh: minimal US$5.000 pendapatan iklan per tahun | [Mediavine](https://www.mediavine.com/?p=19304) |
| Raptive | Minimal 25.000 PV per bulan, dengan ≥50% trafik dari AS/UK/CA/AU/NZ (sejak Okt 2025) | [SEJ](https://www.searchenginejournal.com/raptive-drops-traffic-requirement-by-75-to-25000-views/558780/) |
| Google Ad Manager | Butuh undangan dari publisher Ad Manager yang sudah ada | [GAM 9825054](https://support.google.com/admanager/answer/9825054) |

Kesimpulan: untuk audiens Indonesia, Mediavine dan Raptive praktis tertutup karena syarat geografi. Ezoic baru relevan pada skala trafik besar. **AdSense adalah satu-satunya jalur iklan yang realistis.**

---

## 2. Afiliasi

### Boleh, dengan syarat

1. **Halodoc Affiliate, link "chat dokter" saja.** Program resmi ini memberi 3 link: contact doctor, pharmacy delivery, dan homecare. Halodoc menyeleksi pendaftar berdasarkan platform, pengikut, dan reputasi. Larangan dalam program: iklan clickbait, spam, link masking, dan pop-up/cookie stuffing. Individu wajib menyerahkan KTP/NPWP karena komisi dipotong PPh. Komisi dibayar minggu kedua tiap bulan. **Link pharmacy delivery tidak boleh dipakai** (lihat larangan obat di bawah). Link homecare boleh hanya jika tidak menjual obat. Sumber: [S&K Halodoc Affiliate](https://www.halodoc.com/pages/halodoc-affiliate-syarat-dan-ketentuan/).
2. **Tokopedia/TikTok Shop Affiliate**, untuk alat olahraga, buku, dan alat bantu non-obat. Website milik sendiri boleh menjadi media. Akun harus terhubung ke TikTok. Penarikan pertama butuh KTP dan selfie. Komisi dibatasi Rp20.000 per transaksi dan Rp200.000 per hari. Klaim tidak boleh berlebihan atau menyesatkan. Sumber: [S&K Tokopedia Affiliate](https://www.tokopedia.com/help/article/syarat-ketentuan-tokopedia-affiliate).
3. **Shopee Affiliates.** Komisi hingga 4%, ditambah "Komisi XTRA" dari penjual. Tidak ada minimum pengikut. Halaman resmi hanya menyebut media sosial, jadi **konfirmasi dulu bahwa website diizinkan**. Sumber: [Shopee Affiliates](https://shopee.co.id/inspirasi-shopee/shopee-affiliates-program/amp/?camp=27).
4. **Jaringan afiliasi Involve Asia dan ACCESSTRADE.** Website diterima. Setiap offer diseleksi secara manual. Contoh minimum pembayaran ACCESSTRADE: Rp100.000. Sumber: [Involve Asia](https://helpcentre.involve.asia/portal/en/kb/articles/involve-asia-publishers), [ACCESSTRADE payment](https://academy.accesstrade.global/payment-2493).

### Tidak boleh atau ditunda

- **Obat (resep maupun bebas) dan apotek online: dilarang.** PerBPOM 7/2026 ditetapkan 16 Apr 2026, diundangkan 29 Apr 2026, dan menggantikan PerBPOM 2/2021. Isinya:
  - Perorangan dan influencer dilarang mempromosikan atau mengiklankan obat, termasuk mempublikasikan konten obat, kecuali sebagai pemeran iklan resmi.
  - Obat resep hanya boleh dipromosikan lewat media ilmiah.
  - Iklan obat bebas wajib mendapat persetujuan BPOM yang diajukan oleh pemegang izin edar.
  - Komisi berlebihan dan fitur transaksi dua arah di media sosial juga dilarang.

  Sumber: [Siaran pers BPOM](https://www.pom.go.id/siaran-pers/bpom-perkuat-pengawasan-promosi-dan-iklan-demi-perlindungan-masyarakat), [UKM Indonesia](https://ukmindonesia.id/baca-deskripsi-posts/peraturan-bpom-nomor-7-tahun-2026-tentang-promosi-dan-iklan-obat-wajib-diketahui-umkm). Teks resmi ada di jdih.pom.go.id dan belum dibaca langsung ⚖️.
- **Susu formula bayi dan pengganti ASI: dilarang.** PP 28/2024 Pasal 33 melarang produsen/distributor mengiklankan dan mempromosikannya, termasuk lewat influencer dan media sosial. Sumber: [Kemenkes](https://kemkes.go.id/id/penjelasan-aturan-susu-formula-bayi).
- **Suplemen dan herbal/jamu: dilarang** berdasarkan kebijakan editorial sakitapa. Riset ini tidak memverifikasi aturan BPOM yang terpisah untuk kategori ini.
- **Asuransi kesehatan (Lifepal, Cermati, dll.): ditunda ⚖️.** Tidak ditemukan program afiliasi publik. Dua aturan OJK relevan:
  - POJK 8/2024: pemasaran asuransi secara digital yang bekerja sama dengan pihak lain wajib mendapat persetujuan OJK lebih dulu ([FAQ OJK](https://ojk.go.id/id/regulasi/Documents/Pages/POJK-8-Tahun-2024-Produk-Asuransi-dan-Saluran-Pemasaran-Produk-Asuransi/FAQ%20POJK%208%20Tahun%202024%20Produk%20Asuransi%20dan%20Saluran%20Pemasaran%20Produk%20Asuransi.pdf)).
  - POJK 6/2026 (financial influencer) secara eksplisit mencakup afiliasi. Afiliasi wajib mengungkap komisi dan dapat diwajibkan memiliki izin atau sertifikasi. OJK dapat meminta take-down konten atau pemblokiran akses ([Katadata](https://katadata.co.id/finansial/keuangan/6a3b96900cb74/ojk-perketat-influencer-keuangan-ini-poin-poin-aturan-pojk-6-tahun-2026)).
- **Alodokter, Good Doctor, Prodia, dan lab lain:** tidak ditemukan program afiliasi publik. Yang ada hanya kemitraan B2B. Jika ingin bekerja sama, hubungi mereka langsung.
- **Amazon:** tidak ada program Associates untuk Indonesia. Yang terdekat Amazon.sg ([Amazon](https://affiliate-program.amazon.com/help/node/topic/GCE3F2NCVZLDFM6A)), sehingga relevansinya rendah.

---

## 3. Aturan periklanan kesehatan yang relevan

- **Iklan layanan kesehatan (Permenkes 1787/2010).** Iklan harus akurat dan berbasis bukti. Dilarang: testimoni, informasi menyesatkan, mengiklankan layanan tanpa izin, memakai gelar profesi, serta mengiklankan susu formula, zat adiktif, obat keras, psikotropika, dan narkotika. Tenaga kesehatan tidak boleh menjadi model iklan obat, kecuali untuk iklan layanan masyarakat. Implikasi: **dokter reviewer sakitapa jangan ditampilkan sebagai endorser produk afiliasi.** Sumber: [Kemenkes](https://kemkes.go.id/id/rumah-sakit-boleh-beriklan). Status aturan ini setelah UU 17/2023 dan PP 28/2024 perlu dicek ⚖️.
- **Etika Pariwara Indonesia (EPI 2020).** Larangan yang relevan: memanfaatkan rasa takut terhadap gejala, menyajikan gejala seolah diagnosis pasti, dan klaim yang berlebihan atau tidak didukung bukti. Pasal 2.3.5 melarang kesan anjuran atau rekomendasi penggunaan obat. Sumber sekunder: [UMN, BAB II](https://kc.umn.ac.id/id/eprint/35111/3/BAB_II.pdf). Teks EPI resmi belum dibaca langsung.

## 4. Pengungkapan (disclosure)

- **Google Search:** tandai link berbayar dan afiliasi dengan `rel="sponsored"` (`nofollow` masih diterima). Sumber: [Qualify outbound links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links?hl=id).
- **OJK (POJK 6/2026):** komisi dari produk keuangan wajib diungkap ([Katadata](https://katadata.co.id/finansial/keuangan/6a3b96900cb74/ojk-perketat-influencer-keuangan-ini-poin-poin-aturan-pojk-6-tahun-2026)).
- **Marketplace:** S&K Halodoc dan Tokopedia tidak mewajibkan label afiliasi. Tokopedia mewajibkan kepatuhan pada etika periklanan.
- **Rekomendasi:** pasang label yang jelas, misalnya "Tautan afiliasi — Sakitapa mendapat komisi tanpa biaya tambahan bagi Anda", di dekat tautan dan di halaman kebijakan afiliasi. Tidak ditemukan regulasi umum Indonesia yang khusus mengatur disclosure afiliasi; ini praktik terbaik.

## 5. Privasi dan persetujuan (Indonesia)

- **UU 27/2022 (PDP):** "data dan informasi kesehatan" termasuk data pribadi spesifik ([Hukumonline](https://www.hukumonline.com/berita/a/perbedaan-jenis-data-spesifik-vs-umum-dalam-uu-pelindungan-data-pribadi-lt633f548091bfe)). Ini berdampak pada fitur seperti symptom-check, newsletter, dan tracking.
- **PP 33/2026** adalah peraturan pelaksana UU PDP, terbit 16 Jul 2026, dan **berlaku 16 Jan 2027**. Persetujuan harus eksplisit, bebas, informatif, spesifik, dan bisa ditarik, serta harus bisa dibuktikan. DPIA wajib untuk data spesifik dan pemantauan sistematis. Aturan ini tidak menyebut cookie secara eksplisit. Sumber: [RSM Indonesia](https://www.rsm.global/indonesia/sites/default/files/media/publications/Client%20Alert/2026/RSM%20Indonesia%20Client%20Alert%20-%20PP%20332026%20Six%20Implementation%20Priorities%20before%2016%20January%202027.pdf).
- **Implikasi:** sebelum 16 Jan 2027, siapkan banner cookie dengan opsi tolak untuk iklan personal dan analitik. **Jangan pernah** mengirim input symptom-check atau data kesehatan ke pixel iklan atau afiliasi ⚖️.

## 6. Pajak ⚖️

- Pembayaran AdSense datang dari luar negeri, dan Google meminta formulir pajak AS serta info pajak non-AS (lihat bagian 1).
- **PPh 26** adalah pajak yang dipotong oleh pembayar Indonesia atas pembayaran ke pihak luar negeri. Jadi PPh 26 *bukan* mekanisme untuk penghasilan AdSense yang *diterima* penerbit Indonesia. Ini inferensi, belum diverifikasi ke DJP. Penghasilan AdSense kemungkinan dilaporkan sebagai penghasilan dalam SPT. Minta konsultan pajak memastikan perlakuan pajaknya dan apakah perlu Certificate of Taxpayer Residency untuk klaim treaty.
- Komisi afiliasi domestik (Halodoc dan lainnya) dipotong PPh oleh pembayar, sehingga butuh NPWP/KTP.

---

## 7. Urutan yang direkomendasikan

1. **Fondasi (sebelum mendaftar apa pun):**
   - halaman Kebijakan Privasi (id/en) yang menyebut cookie pihak ketiga, link ke "How Google uses data", dan hak subjek data menurut UU PDP;
   - halaman Kontak (email dan alamat entitas);
   - halaman Kebijakan Editorial & AI yang menjelaskan proses AI dan review dokter, beserta nama dan STR reviewer;
   - halaman Kebijakan Iklan & Afiliasi;
   - pastikan domain kustom aktif.
2. **Konten:** terbitkan artikel orisinal secara bertahap. Setiap artikel direview dokter, ditulis bertahap (bukan massal), dan dilengkapi rujukan. Tidak ditemukan angka minimum resmi jumlah artikel.
3. **Daftar AdSense.** Setelah disetujui: pasang `public/ads.txt`, blokir kategori sensitif, dan aktifkan CMP Google untuk EEA/UK/CH.
4. **Afiliasi tahap 1:** Halodoc (link chat dokter saja) di artikel yang relevan, misalnya "kapan perlu ke dokter".
5. **Afiliasi tahap 2:** Tokopedia/Shopee untuk produk non-obat (alat olahraga, buku, termometer, atau tensimeter jika berizin AKL), dengan whitelist kategori.
6. **Banner persetujuan PDP** siap sebelum 16 Jan 2027.
7. **Evaluasi ulang** Ezoic, Mediavine, dan Raptive saat trafik dan geografi memenuhi syarat.

## 8. Pelacakan pendapatan

- Catat setiap program dari `programs.ts` di satu tabel bulanan. Kolom: program, impresi/klik, konversi, pendapatan kotor, pajak dipotong, pendapatan bersih, dan status pembayaran.
- Iklan: gunakan laporan AdSense per halaman/URL channel. Hubungkan ke GA4 jika analitik sudah disetujui lewat banner persetujuan.
- Afiliasi: gunakan sub-ID atau UTM per artikel (misalnya `sub_id=<slug>`) untuk melihat artikel mana yang menghasilkan. **Jangan** sertakan data pengguna atau input symptom-check di parameter.
- Rekonsiliasi dengan dashboard tiap program dan mutasi rekening setiap bulan. Simpan bukti potong PPh.

## 9. Lakukan / Jangan

**Lakukan**
- Pertahankan review dokter untuk setiap artikel, dan tulis tanggal review serta nama reviewer.
- Pakai `rel="sponsored"` dan label afiliasi yang jelas.
- Blokir kategori iklan sensitif terkait kesehatan.
- Pisahkan secara visual antara konten editorial dan iklan.

**Jangan**
- Menautkan, me-review, atau "merekomendasikan" obat, suplemen, jamu, atau susu formula, termasuk lewat marketplace.
- Memasang iklan di halaman kosong, 404, hasil pencarian kosong, atau symptom-check tanpa konten.
- Menerbitkan halaman AI secara massal tanpa nilai tambah.
- Menampilkan dokter reviewer sebagai endorser produk.
- Memakai testimoni pasien untuk layanan berbayar.
- Membuat klaim superlatif atau menakut-nakuti.
- Menjalankan afiliasi asuransi sebelum ada opini hukum OJK.

## 10. Perlu pengacara atau konsultan ⚖️

1. Teks resmi PerBPOM 7/2026: apakah artikel edukasi yang *menyebut* nama obat termasuk "konten obat" oleh perorangan, dan apakah badan usaha penerbit termasuk "perorangan".
2. Afiliasi asuransi: status hukum menurut POJK 8/2024 dan POJK 6/2026.
3. Kepatuhan UU PDP dan PP 33/2026: DPIA, persetujuan cookie, pengelolaan data symptom-check, dan kebutuhan DPO.
4. Pajak penghasilan AdSense dan afiliasi, termasuk bentuk badan usaha.
5. Status Permenkes 1787/2010 setelah UU 17/2023 dan PP 28/2024 berlaku, terkait tautan ke layanan telemedis atau lab.
