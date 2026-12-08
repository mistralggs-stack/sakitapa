// Data riset monetisasi sakitapa.com. Diakses/diverifikasi 2026-12-08.
// Lihat docs/monetization.md untuk konteks dan sumber. Data saja, tanpa import.

export type MonetizationProgram = {
  id: string;
  name: string;
  kind: 'ads' | 'affiliate';
  category: string;
  url: string;
  requirements: string[];
  allowed: boolean;
  blockedReason?: string;
  needsLegalCheck: boolean;
  sources: string[];
};

export const programs: MonetizationProgram[] = [
  // ---------------------------------------------------------------- Iklan
  {
    id: 'google-adsense',
    name: 'Google AdSense',
    kind: 'ads',
    category: 'display-ads',
    url: 'https://adsense.google.com',
    requirements: [
      'Pemohon minimal 18 tahun',
      'Akses ke kode HTML situs (snippet AdSense di <head>, atau ads.txt / Search Console untuk verifikasi)',
      'Konten berkualitas, orisinal, dan punya audiens; patuhi Google Publisher Policies',
      'Kebijakan privasi yang mengungkap cookie pihak ketiga / web beacon untuk iklan',
      'Bahasa utama situs didukung (Bahasa Indonesia didukung)',
      'ads.txt di root domain (tidak wajib, sangat disarankan)',
      'CMP bersertifikat Google + IAB TCF bila melayani iklan personal ke EEA/UK/Swiss',
      'Blokir kategori sensitif: Drugs & supplements, Weight loss, Cosmetic procedures, Sexual & reproductive health',
      'Pembayaran setelah saldo mencapai US$100; verifikasi alamat (PIN) di US$10',
      'Info pajak AS (W-8BEN) dan info pajak non-AS di halaman Pembayaran',
    ],
    allowed: true,
    needsLegalCheck: true,
    sources: [
      'https://support.google.com/adsense/answer/9724?hl=en',
      'https://support.google.com/adsense/answer/10502938?hl=en',
      'https://support.google.com/adsense/answer/9061852?hl=en',
      'https://support.google.com/adsense/answer/12171612?hl=en',
      'https://support.google.com/adsense/answer/13554116?hl=en',
      'https://support.google.com/admanager/answer/2541069?hl=en',
      'https://support.google.com/adsense/answer/1709871?hl=en',
      'https://support.google.com/adsense/answer/10735961?hl=en',
      'https://support.google.com/adsense/answer/9727?hl=en',
      'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content',
    ],
  },
  {
    id: 'google-ad-manager',
    name: 'Google Ad Manager',
    kind: 'ads',
    category: 'ad-server',
    url: 'https://admanager.google.com',
    requirements: [
      'Akun Google',
      'Konten orisinal milik sendiri',
      'Undangan dari publisher Ad Manager yang sudah ada',
    ],
    allowed: true,
    blockedReason: 'Belum relevan: perlu undangan; berguna setelah ada penjualan iklan langsung',
    needsLegalCheck: false,
    sources: ['https://support.google.com/admanager/answer/9825054'],
  },
  {
    id: 'ezoic',
    name: 'Ezoic',
    kind: 'ads',
    category: 'display-ads',
    url: 'https://www.ezoic.com',
    requirements: [
      '250.000+ pengguna aktif bulanan (sejak 19 Feb 2026); situs kecil bisa daftar Incubator (20 publisher/bulan)',
      'Bahasa yang didukung AdSense; patuhi kebijakan Google',
      'Halaman syarat Ezoic menyebut "Not offering alcohol / tobacco / healthcare related content" — ambigu untuk situs kesehatan, konfirmasi ke Ezoic',
    ],
    allowed: false,
    blockedReason: 'Trafik jauh di bawah 250K MAU; klausul "healthcare related content" perlu konfirmasi',
    needsLegalCheck: false,
    sources: [
      'https://support.ezoic.com/kb/article/getting-started-ezoics-requirements',
      'https://www.prnewswire.com/news-releases/ezoic-raises-bar-to-250k-js-integration-for-full-revenue-platform-surges-in-popularity-with-web-builders-302692672.html',
    ],
  },
  {
    id: 'mediavine-journey',
    name: 'Mediavine / Journey by Mediavine',
    kind: 'ads',
    category: 'display-ads',
    url: 'https://www.mediavine.com',
    requirements: [
      'Journey: min. 5.000 sesi/bulan dari AS, UK, Kanada, Australia, Jerman, Prancis, atau Belanda; domain min. 4 bulan',
      'Mediavine penuh: min. US$5.000 pendapatan iklan per tahun',
      'Reputasi baik di AdSense/AdExchange',
    ],
    allowed: false,
    blockedReason: 'Audiens Indonesia tidak memenuhi syarat geografi; trafik belum cukup',
    needsLegalCheck: false,
    sources: ['https://www.mediavine.com/?p=19304'],
  },
  {
    id: 'raptive',
    name: 'Raptive',
    kind: 'ads',
    category: 'display-ads',
    url: 'https://raptive.com',
    requirements: [
      'Min. 25.000 pageview/bulan (sejak Okt 2025)',
      '25K–99.999 PV: >=50% trafik dari AS/UK/CA/AU/NZ; >=100K PV: >=40%',
      'Domain min. 6 bulan; Google Analytics terpasang benar',
    ],
    allowed: false,
    blockedReason: 'Syarat geografi (AS/UK/CA/AU/NZ) tidak cocok untuk audiens Indonesia',
    needsLegalCheck: false,
    sources: [
      'https://www.searchenginejournal.com/raptive-drops-traffic-requirement-by-75-to-25000-views/558780/',
      'https://ppc.land/is-your-site-finally-ready-the-new-math-behind-premium-ad-network-approvals/',
    ],
  },

  // ------------------------------------------------------------ Afiliasi
  {
    id: 'halodoc-affiliate-teleconsult',
    name: 'Halodoc Affiliate (hanya link "chat dokter")',
    kind: 'affiliate',
    category: 'telemedicine',
    url: 'https://www.halodoc.com/pages/halodoc-affiliate-syarat-dan-ketentuan/',
    requirements: [
      'Daftar via formulir; Halodoc menilai platform, jumlah pengikut, reputasi',
      'Kanal promosi harus disetujui; tidak boleh memakai merek/logo Halodoc',
      'Dilarang iklan berbayar clickbait, spam, link masking, pop-up/cookie stuffing',
      'Individu wajib serahkan KTP dan/atau NPWP (untuk potong PPh); komisi dibayar minggu ke-2 tiap bulan',
      'HANYA pakai link konsultasi dokter; JANGAN pakai link "pharmacy delivery" (obat)',
    ],
    allowed: true,
    needsLegalCheck: true,
    sources: [
      'https://www.halodoc.com/pages/halodoc-affiliate-syarat-dan-ketentuan/',
      'https://www.pom.go.id/siaran-pers/bpom-perkuat-pengawasan-promosi-dan-iklan-demi-perlindungan-masyarakat',
    ],
  },
  {
    id: 'halodoc-affiliate-pharmacy',
    name: 'Halodoc Affiliate — link pharmacy delivery',
    kind: 'affiliate',
    category: 'online-pharmacy',
    url: 'https://www.halodoc.com/pages/halodoc-affiliate-syarat-dan-ketentuan/',
    requirements: [],
    allowed: false,
    blockedReason:
      'Promosi obat oleh perorangan dilarang PerBPOM 7/2026; kebijakan situs: tanpa obat/suplemen',
    needsLegalCheck: false,
    sources: [
      'https://www.pom.go.id/siaran-pers/bpom-perkuat-pengawasan-promosi-dan-iklan-demi-perlindungan-masyarakat',
      'https://ukmindonesia.id/baca-deskripsi-posts/peraturan-bpom-nomor-7-tahun-2026-tentang-promosi-dan-iklan-obat-wajib-diketahui-umkm',
    ],
  },
  {
    id: 'alodokter-gooddoctor',
    name: 'Alodokter / Good Doctor (telemedis)',
    kind: 'affiliate',
    category: 'telemedicine',
    url: 'https://www.gooddoctor.co.id/en/why-good-doctor/partner-network',
    requirements: ['Tidak ditemukan program afiliasi publik; hanya kemitraan B2B'],
    allowed: false,
    blockedReason: 'Tidak ditemukan program afiliasi publik per 2026-12-08 (perlu kontak langsung)',
    needsLegalCheck: false,
    sources: [
      'https://www.gooddoctor.co.id/en/why-good-doctor/partner-network',
      'https://www.alodokter.com/syarat-dan-ketentuan/',
    ],
  },
  {
    id: 'shopee-affiliate',
    name: 'Shopee Affiliates Program (alat olahraga, buku, alat kesehatan umum non-obat)',
    kind: 'affiliate',
    category: 'marketplace',
    url: 'https://shopee.co.id/inspirasi-shopee/shopee-affiliates-program/',
    requirements: [
      'Akun media sosial publik pribadi dengan konten orisinal; tanpa minimum pengikut',
      'Komisi s.d. 4% (Mall/Supermarket/Star) + "Komisi XTRA" dari penjual',
      'Kanal website/blog tidak dijelaskan resmi — konfirmasi sebelum dipakai di situs',
      'Filter manual: jangan tautkan obat, suplemen, jamu, susu formula',
    ],
    allowed: true,
    needsLegalCheck: false,
    sources: ['https://shopee.co.id/inspirasi-shopee/shopee-affiliates-program/amp/?camp=27'],
  },
  {
    id: 'tokopedia-tiktok-affiliate',
    name: 'Tokopedia / TikTok Shop Affiliate',
    kind: 'affiliate',
    category: 'marketplace',
    url: 'https://www.tokopedia.com/help/article/syarat-ketentuan-tokopedia-affiliate',
    requirements: [
      'Akun Tokopedia terhubung ke akun TikTok',
      'Media boleh situs web milik sendiri',
      'KTP digital + selfie untuk penarikan pertama',
      'Batas komisi: Rp20.000/transaksi, Rp200.000/afiliasi/hari',
      'Dilarang klaim tidak akurat/berlebihan; patuhi hukum & etika periklanan',
      'Filter manual: jangan tautkan obat, suplemen, jamu, susu formula',
    ],
    allowed: true,
    needsLegalCheck: false,
    sources: ['https://www.tokopedia.com/help/article/syarat-ketentuan-tokopedia-affiliate'],
  },
  {
    id: 'involve-asia',
    name: 'Involve Asia (jaringan afiliasi)',
    kind: 'affiliate',
    category: 'affiliate-network',
    url: 'https://involve.asia',
    requirements: [
      'Punya properti online (website/blog diterima) dengan konten orisinal',
      'Data pendaftaran akurat; patuhi T&C dan aturan tiap advertiser',
      'Seleksi per-offer: hanya non-obat/non-suplemen/non-formula',
    ],
    allowed: true,
    needsLegalCheck: false,
    sources: [
      'https://helpcentre.involve.asia/portal/en/kb/articles/involve-asia-publishers',
      'https://involve.asia/blog/involve-asia-affiliate-requirements/',
    ],
  },
  {
    id: 'accesstrade-id',
    name: 'ACCESSTRADE Indonesia (jaringan afiliasi)',
    kind: 'affiliate',
    category: 'affiliate-network',
    url: 'https://accesstrade.co.id',
    requirements: [
      'Rekening bank terdaftar; konversi harus divalidasi advertiser',
      'Contoh minimum pembayaran Rp100.000; diproses tgl 15 s.d. akhir bulan',
      'Seleksi per-kampanye: hanya non-obat/non-suplemen/non-formula',
    ],
    allowed: true,
    needsLegalCheck: false,
    sources: ['https://academy.accesstrade.global/payment-2493'],
  },
  {
    id: 'health-insurance-marketplace',
    name: 'Marketplace asuransi kesehatan (Lifepal, Cermati, dll.)',
    kind: 'affiliate',
    category: 'insurance',
    url: 'https://lifepal.co.id',
    requirements: [
      'Tidak ditemukan program afiliasi publik yang terverifikasi',
      'POJK 8/2024: pemasaran digital asuransi bekerja sama dengan pihak lain wajib persetujuan OJK',
      'POJK 6/2026 (financial influencer) mencakup afiliasi: wajib ungkap komisi; bisa perlu izin/sertifikasi',
    ],
    allowed: false,
    blockedReason: 'Rezim OJK (POJK 8/2024, POJK 6/2026) — jangan jalankan sebelum ada opini hukum',
    needsLegalCheck: true,
    sources: [
      'https://ojk.go.id/id/regulasi/Documents/Pages/POJK-8-Tahun-2024-Produk-Asuransi-dan-Saluran-Pemasaran-Produk-Asuransi/FAQ%20POJK%208%20Tahun%202024%20Produk%20Asuransi%20dan%20Saluran%20Pemasaran%20Produk%20Asuransi.pdf',
      'https://katadata.co.id/finansial/keuangan/6a3b96900cb74/ojk-perketat-influencer-keuangan-ini-poin-poin-aturan-pojk-6-tahun-2026',
    ],
  },
  {
    id: 'lab-test-booking',
    name: 'Booking cek lab (Prodia, Kimia Farma, dll.)',
    kind: 'affiliate',
    category: 'lab-test',
    url: 'https://prodia.co.id',
    requirements: ['Tidak ditemukan program afiliasi publik'],
    allowed: false,
    blockedReason:
      'Tidak ditemukan program afiliasi publik; iklan fasyankes tunduk aturan Kemenkes (tanpa testimoni, tanpa klaim menyesatkan)',
    needsLegalCheck: true,
    sources: ['https://kemkes.go.id/id/rumah-sakit-boleh-beriklan'],
  },
  {
    id: 'amazon-associates-sg',
    name: 'Amazon Associates (Amazon.sg)',
    kind: 'affiliate',
    category: 'marketplace',
    url: 'https://affiliate-program.amazon.com/help/node/topic/GCE3F2NCVZLDFM6A',
    requirements: ['Indonesia tidak punya program Amazon; terdekat Amazon.sg'],
    allowed: false,
    blockedReason: 'Tidak ada Amazon Indonesia; relevansi rendah untuk pembaca Indonesia',
    needsLegalCheck: false,
    sources: ['https://affiliate-program.amazon.com/help/node/topic/GCE3F2NCVZLDFM6A'],
  },

  // ------------------------------------------------ Kategori yang diblokir
  {
    id: 'blocked-drugs',
    name: 'Obat (resep & bebas), apotek online',
    kind: 'affiliate',
    category: 'drugs',
    url: 'https://www.pom.go.id/siaran-pers/bpom-perkuat-pengawasan-promosi-dan-iklan-demi-perlindungan-masyarakat',
    requirements: [],
    allowed: false,
    blockedReason:
      'PerBPOM 7/2026: perorangan/influencer dilarang promosi obat; obat resep hanya di media ilmiah; iklan obat bebas wajib persetujuan BPOM via pemegang NIE',
    needsLegalCheck: false,
    sources: [
      'https://www.pom.go.id/siaran-pers/bpom-perkuat-pengawasan-promosi-dan-iklan-demi-perlindungan-masyarakat',
      'https://ukmindonesia.id/baca-deskripsi-posts/peraturan-bpom-nomor-7-tahun-2026-tentang-promosi-dan-iklan-obat-wajib-diketahui-umkm',
    ],
  },
  {
    id: 'blocked-supplements-herbal',
    name: 'Suplemen, herbal/jamu, obat bahan alam',
    kind: 'affiliate',
    category: 'supplements',
    url: 'https://support.google.com/adspolicy/answer/176031?hl=en',
    requirements: [],
    allowed: false,
    blockedReason:
      'Kebijakan editorial sakitapa; risiko klaim kesehatan menyesatkan (EPI, aturan BPOM terpisah untuk OBA/suplemen — tidak diverifikasi di riset ini)',
    needsLegalCheck: false,
    sources: ['https://support.google.com/adspolicy/answer/176031?hl=en'],
  },
  {
    id: 'blocked-infant-formula',
    name: 'Susu formula bayi & pengganti ASI',
    kind: 'affiliate',
    category: 'infant-formula',
    url: 'https://kemkes.go.id/id/penjelasan-aturan-susu-formula-bayi',
    requirements: [],
    allowed: false,
    blockedReason:
      'PP 28/2024 Pasal 33: larangan iklan & promosi susu formula bayi, termasuk lewat influencer dan media sosial',
    needsLegalCheck: false,
    sources: ['https://kemkes.go.id/id/penjelasan-aturan-susu-formula-bayi'],
  },
];
