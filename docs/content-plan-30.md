# Content plan: 30 evergreen topics (first wave)

Source of truth: `src/engine/seeds/evergreen.ts` (45 seeds; priorities 1–30 are below, 31–45 are the backlog).

How we picked them:
- **Demand.** Topics come from national disease data and from what established Indonesian health sites already cover well.
  - **SKDR:** the Kemenkes early-warning system's top-10 diseases for Jan–Sep 2026, via [Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026).
  - **CKG:** Cek Kesehatan Gratis findings for about 73 million people, via [detikHealth](https://health.detik.com/berita-detikhealth/d-8603987/73-juta-warga-ri-dicek-kesehatan-gratis-ini-temuan-penyakit-terbanyak).
  - **Competitors:** pillar pages on Alodokter, Halodoc and Hello Sehat.
- **Risk.** We prefer low medical risk: symptoms explained, prevention, nutrition and lifestyle. Drug dosing, cancer treatment and pregnancy medication are out of scope.
- **Evergreen.** Every topic is a chronic or year-round condition, a recurring seasonal one, or a stable guideline, so the content does not go stale with the news.

The research agent should use `medlineplusQuery` (in the seed file) for MedlinePlus and PubMed, plus each seed's verified `authorityUrls`.

| # | Slug | Keyword | Intent | Risk | Demand evidence | Cluster | Tool link | Why evergreen |
|---|------|---------|--------|------|-----------------|---------|-----------|---------------|
| 1 | hipertensi | hipertensi | condition | medium | CKG: ~4.9M hypertension + ~5.5M prehypertension ([detik](https://health.detik.com/berita-detikhealth/d-8603987/73-juta-warga-ri-dicek-kesehatan-gratis-ini-temuan-penyakit-terbanyak)); [Kemenkes](https://kemkes.go.id/id/hipertensi-penyakit-paling-banyak-diidap-masyarakat) | Jantung & Pembuluh Darah | /id/tools/bmi | Chronic, very common, and the guidelines are stable |
| 2 | gejala-diabetes | gejala diabetes | symptom | medium | CKG: ~992k diabetes ([detik](https://health.detik.com/berita-detikhealth/d-8603987/73-juta-warga-ri-dicek-kesehatan-gratis-ini-temuan-penyakit-terbanyak)) | Metabolik | /id/tools/bmi | Rising chronic disease; people search symptoms year-round |
| 3 | ispa | ispa | condition | low | SKDR #1: 12.91M cases ([Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026)) | Pernapasan | – | Most common illness in Indonesia every year |
| 4 | diare | diare | condition | medium | SKDR #2: 3.13M cases ([Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026)) | Pencernaan | – | Year-round; home care with ORS (oralit) is stable advice |
| 5 | demam-berdarah | demam berdarah | condition | medium | SKDR: 309k suspected dengue ([Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026)); [Kemenkes 3M Plus](https://www.kemkes.go.id/id/kendalikan-dbd-dengan-psn-3m-plus) | Infeksi Tropis | – | Endemic; traffic spikes every rainy season |
| 6 | asam-urat | asam urat | condition | low | Many Kemenkes articles, e.g. [keslan](https://keslan.kemkes.go.id/view_artikel/3989/tanda-dan-gejala-asam-urat-tinggi-perlu-diwaspadai); [Halodoc](https://www.halodoc.com/kesehatan/penyakit-asam-urat) | Metabolik | – | Chronic; food questions keep coming back |
| 7 | kolesterol-tinggi | kolesterol tinggi | condition | low | CKG: ~205k dyslipidemia, with low screening coverage ([detik](https://health.detik.com/berita-detikhealth/d-8603987/73-juta-warga-ri-dicek-kesehatan-gratis-ini-temuan-penyakit-terbanyak)) | Jantung & Pembuluh Darah | /id/tools/kalori | Chronic; diet advice is stable |
| 8 | asam-lambung-gerd | asam lambung naik | condition | low | [Alodokter GERD](https://alodokter.com/gerd), [Halodoc](https://halodoc.com/kesehatan/penyakit-asam-lambung) | Pencernaan | – | Common daily complaint that recurs |
| 9 | maag | maag | condition | low | [Alodokter gastritis](https://www.alodokter.com/gastritis), [Hello Sehat](https://hellosehat.com/penyakit/maag-gastritis-adalah/) | Pencernaan | – | Common; lifestyle-driven |
| 10 | tipes | tipes | condition | medium | SKDR #5: 627k suspected typhoid ([Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026)); [WHO](https://www.who.int/news-room/fact-sheets/detail/typhoid) | Infeksi Tropis | – | Endemic all year |
| 11 | gejala-tbc | gejala tbc | symptom | medium | CKG: >7,100 suspected TB in young children; [Kemenkes TOSS TBC](https://kemkes.go.id/id/apa-itu-toss-tbc-dan-kenali-gejala-tbc) | Pernapasan | – | Indonesia has one of the world's highest TB burdens; the symptoms are stable |
| 12 | anemia | anemia | condition | low | CKG: ~166k anemia in children/teens; [Kemenkes](https://kemkes.go.id/id/saat-remaja-menderita-anemia-ibu-hamil-berisiko-lahirkan-anak-stunting) | Gizi | /id/tools/menstruasi | Persistent among teenage girls; national programme |
| 13 | berat-badan-ideal | berat badan ideal | lifestyle | low | CKG: ~11M adults with obesity; [Kemenkes](https://kemkes.go.id/id/cegah-dan-tangani-obesitas-dengan-menerapkan-pola-hidup-sehat) | Gizi | /id/tools/bmi | Constant demand; pairs with the BMI calculator |
| 14 | gizi-seimbang-isi-piringku | gizi seimbang isi piringku | nutrition | low | Official guideline: [keslan](https://keslan.kemkes.go.id/view_artikel/179/pilar-utama-dalam-prinsip-gizi-seimbang) | Gizi | /id/tools/kalori | Stable national dietary guideline |
| 15 | insomnia | susah tidur | symptom | low | [Kemenkes 5 tips insomnia](https://kemkes.go.id/id/5-tips-mengatasi-insomnia), [Alodokter](https://alodokter.com/insomnia) | Tidur | /id/tools/tidur | Universal complaint; sleep-hygiene advice is stable |
| 16 | sakit-kepala | sakit kepala | symptom | low | [Alodokter](https://alodokter.com/sakit-kepala); existing site topic | Saraf | – | Among the most common symptoms |
| 17 | flu | flu | condition | low | SKDR #3: 1.13M influenza-like illness ([Databoks](https://databoks.katadata.co.id/datapublish/2026/09/24/10-kasus-penyakit-terbanyak-di-indonesia-sampai-september-2026)) | Pernapasan | – | Every season; common flu-vs-cold confusion |
| 18 | demam | demam | symptom | low | Core symptom of the top SKDR diseases; [Alodokter fever in children](https://alodokter.com/demam-pada-anak) | Umum | /id/tools/konversi | Most common symptom; red flags don't change. Celsius/Fahrenheit converter applies |
| 19 | batuk | batuk tidak sembuh | symptom | low | [Halodoc](https://halodoc.com/kesehatan/batuk) plus many "batuk tak kunjung sembuh" articles | Pernapasan | – | Constant; also routes readers to TB screening |
| 20 | stunting | stunting | prevention | low | National priority; [Kemenkes](https://kemkes.go.id/id/cegah-stunting-dengan-perbaikan-pola-makan-pola-asuh-dan-sanitasi-2) | Anak | – | Long-term national programme |
| 21 | prediabetes | prediabetes | prevention | low | CKG: ~1.9M prediabetes ([detik](https://health.detik.com/berita-detikhealth/d-8603987/73-juta-warga-ri-dicek-kesehatan-gratis-ini-temuan-penyakit-terbanyak)) | Metabolik | /id/tools/bmi | CKG screening keeps producing new searchers |
| 22 | gigi-berlubang | gigi berlubang | condition | low | [Kemenkes: 57% have dental problems](https://kemkes.go.id/id/57-warga-alami-masalah-gigi-kemenkes-imbau-segera-ditangani-di-puskesmas) | Gigi & Mulut | – | Universal; prevention advice is stable |
| 23 | vertigo | vertigo | symptom | low | [Hello Sehat vertigo](https://hellosehat.com/saraf/sakit-kepala/vertigo/) | Saraf | – | Common; readers search for vertigo vs. dizziness |
| 24 | migrain | migrain | condition | low | [Halodoc migraine](https://www.halodoc.com/kesehatan/migrain) | Saraf | /id/tools/tidur | Chronic and recurrent; trigger management |
| 25 | aktivitas-fisik | olahraga 150 menit seminggu | lifestyle | low | [Kemenkes physical activity](https://www.kemkes.go.id/id/aktivitas-fisik-rutin-cegah-hipertensi-diabetes-dan-kolesterol-tinggi) | Gaya Hidup | /id/tools/tdee | WHO/Kemenkes recommendation is stable |
| 26 | dehidrasi | gejala dehidrasi | symptom | low | [Kemenkes 4 dehydration symptoms](https://kemkes.go.id/id/4-gejala-umum-tubuh-mengalami-dehidrasi) | Umum | – | Tropical climate plus diarrhoea; year-round |
| 27 | kebutuhan-protein | kebutuhan protein per hari | nutrition | low | Halodoc has more than 6 articles, e.g. [Halodoc](https://www.halodoc.com/artikel/berapa-protein-yang-dibutuhkan-tubuh-tiap-hari); AKG (PMK 28/2019) | Gizi | /id/tools/protein | Stable reference question; pairs with a tool |
| 28 | kebutuhan-kalori-harian | kebutuhan kalori per hari | nutrition | low | [Hello Sehat calorie counting](https://hellosehat.com/nutrisi/tips-makan-sehat/cara-menghitung-kebutuhan-kalori/); AKG | Gizi | /id/tools/kalori, /id/tools/bmr, /id/tools/tdee | Stable reference question; pairs with tools |
| 29 | nyeri-haid | nyeri haid | symptom | low | [Alodokter](https://www.alodokter.com/nyeri-haid), [Halodoc](https://www.halodoc.com/kesehatan/dismenore) | Kesehatan Wanita | /id/tools/menstruasi | Monthly recurring need |
| 30 | sembelit | susah bab | symptom | low | [Alodokter](https://alodokter.com/sembelit), [Hello Sehat](https://hellosehat.com/pencernaan/konstipasi/penyebab-sembelit-susah-bab) | Pencernaan | – | Universal complaint; diet and fibre advice is stable |

Backlog, priorities 31–45, in `evergreen.ts`: pneumonia, campak, flu-singapura, malaria, gigitan-hewan-rabies (high risk, needs a careful first-aid review), pilek, jam-tidur-ideal, pola-makan-asam-urat, pusing, nyeri-sendi, cuci-tangan, siklus-menstruasi, mual-muntah, sakit-perut, obesitas-anak.

Notes:
- Medium-risk topics (hipertensi, diabetes, diare, DBD, tipes, TBC) must have prominent warning signs and "kapan ke dokter" (when to see a doctor) sections. They must not give medication dosing.
- These Kemenkes `keslan` links appeared in search results but could not be fetched directly: one robots.txt read failed and one fetch returned a server error. Recheck them before citing.
- `keslan.kemkes.go.id/view_artikel/1376/tipus` is about **typhus**, not typhoid. Do not cite it for `tipes`.
