import type { Locale } from "./config";

const id = {
  localeName: "Bahasa Indonesia",
  dateLocale: "id-ID",
  ogLocale: "id_ID",
  siteTitle: "Info Kesehatan Terpercaya",
  tagline: "Informasi kesehatan yang jelas, berdasar sumber terpercaya.",
  nav: { topics: "Topik Gejala", disclaimer: "Penafian", switchTo: "English" },
  footer: "Informasi umum, bukan nasihat medis. Darurat:",
  home: {
    heading: "Sakit apa, ya?",
    cta: "Cari berdasarkan gejala",
    topics: "Topik gejala",
    latest: "Artikel terbaru",
    none: "Belum ada artikel.",
  },
  disclaimer: {
    title: "Bukan pengganti nasihat dokter",
    body: "Informasi di sini bersifat umum dan untuk edukasi. Tidak untuk mendiagnosis atau mengobati. Konsultasikan keluhan Anda dengan dokter atau tenaga kesehatan.",
    emergency: "Dalam keadaan darurat, segera hubungi {n} atau datang ke IGD terdekat.",
    readFull: "Baca penafian lengkap",
    pageTitle: "Penafian medis",
    page: [
      "Seluruh konten di situs ini disediakan untuk informasi umum dan edukasi. Konten ini bukan nasihat medis, diagnosis, atau pengobatan, dan tidak menggantikan konsultasi langsung dengan dokter atau tenaga kesehatan yang berwenang.",
      "Jangan menunda atau mengabaikan saran tenaga kesehatan karena sesuatu yang Anda baca di situs ini. Bila mengalami keadaan darurat, segera hubungi {n} atau datang ke IGD terdekat.",
    ],
    aiTitle: "Penggunaan AI",
    ai: "Sebagian artikel disusun dengan bantuan AI. Artikel seperti itu diberi label, mencantumkan sumber, dan ditandai statusnya: draf atau sudah ditinjau tenaga kesehatan.",
    sourcesTitle: "Sumber",
    sources: "Kami mengutamakan sumber dari lembaga kesehatan resmi dan jurnal ilmiah. Daftar sumber tercantum di akhir setiap artikel.",
  },
  topics: {
    indexTitle: "Indeks topik gejala",
    indexIntro: "Pilih gejala untuk melihat artikel terkait.",
    indexMetaDesc: "Daftar gejala umum, dikelompokkan berdasarkan bagian tubuh.",
    breadcrumb: "Topik",
    articles: "artikel",
    empty: "Artikel untuk topik ini sedang disiapkan.",
  },
  article: {
    updated: "Diperbarui",
    reviewed: "Ditinjau",
    reviewedBy: "oleh",
    draft: "Draf: belum ditinjau tenaga kesehatan",
    unreviewed: "Belum ditinjau dokter",
    unreviewedNote: "Artikel ini informasi umum yang disusun dengan bantuan AI dari sumber kesehatan resmi dan sudah dicek otomatis terhadap sumbernya, tetapi belum ditinjau oleh dokter. Jangan gunakan untuk diagnosis atau pengobatan; konsultasikan keluhanmu dengan tenaga kesehatan.",
    ai: "Ditulis dengan bantuan AI",
    placeholder: "Ini artikel contoh untuk menguji tampilan. Jangan dijadikan acuan kesehatan.",
    seekCare: "Kapan harus ke dokter atau IGD",
    emergency: "Darurat: hubungi {n}.",
    sources: "Sumber",
    accessed: "Diakses",
  },
  notFound: { title: "Halaman tidak ditemukan", body: "Coba cari lewat indeks topik gejala.", link: "Ke indeks topik" },
  groups: {} as Record<string, string>,
};

export type Dictionary = typeof id;

const en: Dictionary = {
  localeName: "English",
  dateLocale: "en-GB",
  ogLocale: "en_US",
  siteTitle: "Trusted Health Information",
  tagline: "Clear health information, based on trusted sources.",
  nav: { topics: "Symptom Topics", disclaimer: "Disclaimer", switchTo: "Bahasa Indonesia" },
  footer: "General information, not medical advice. Emergency:",
  home: {
    heading: "What's making you sick?",
    cta: "Browse by symptom",
    topics: "Symptom topics",
    latest: "Latest articles",
    none: "No articles yet.",
  },
  disclaimer: {
    title: "Not a substitute for a doctor's advice",
    body: "Information here is general and for education only. It is not meant to diagnose or treat. Talk to a doctor or health professional about your symptoms.",
    emergency: "In an emergency, call {n} or go to the nearest emergency room.",
    readFull: "Read the full disclaimer",
    pageTitle: "Medical disclaimer",
    page: [
      "All content on this site is provided for general information and education. It is not medical advice, diagnosis, or treatment, and does not replace a consultation with a qualified doctor or health professional.",
      "Never delay or ignore advice from a health professional because of something you read on this site. In an emergency, call {n} or go to the nearest emergency room.",
    ],
    aiTitle: "Use of AI",
    ai: "Some articles are written with the help of AI. These articles are labelled, list their sources, and show their status: draft or reviewed by a health professional.",
    sourcesTitle: "Sources",
    sources: "We prioritise sources from official health institutions and scientific journals. Sources are listed at the end of every article.",
  },
  topics: {
    indexTitle: "Symptom topic index",
    indexIntro: "Pick a symptom to see related articles.",
    indexMetaDesc: "Common symptoms, grouped by body area.",
    breadcrumb: "Topics",
    articles: "articles",
    empty: "Articles for this topic are being prepared.",
  },
  article: {
    updated: "Updated",
    reviewed: "Reviewed",
    reviewedBy: "by",
    draft: "Draft: not yet reviewed by a health professional",
    unreviewed: "Not yet reviewed by a doctor",
    unreviewedNote: "This is general information written with AI assistance from official health sources and automatically checked against them, but it has not been reviewed by a doctor. Do not use it for diagnosis or treatment; talk to a health professional about your symptoms.",
    ai: "Written with AI assistance",
    placeholder: "This is a sample article to test the layout. Do not use it as health guidance.",
    seekCare: "When to see a doctor or go to the ER",
    emergency: "Emergency: call {n}.",
    sources: "Sources",
    accessed: "Accessed",
  },
  notFound: { title: "Page not found", body: "Try the symptom topic index.", link: "Go to topic index" },
  groups: {
    Umum: "General",
    Pernapasan: "Respiratory",
    Saraf: "Nervous system",
    Pencernaan: "Digestive",
    Kulit: "Skin",
    "Otot & Tulang": "Muscles & bones",
  },
};

const dictionaries: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
