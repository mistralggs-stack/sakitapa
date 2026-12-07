# sakitapa.com

Situs informasi kesehatan dwibahasa (Indonesia `/id` dan Inggris `/en`). Next.js 16 (App Router) + Tailwind, siap di-deploy ke Vercel.

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi N8N_WEBHOOK_SECRET
npm run dev                  # http://localhost:3000 -> diarahkan ke /id atau /en
npm run build                # build produksi
```

## Struktur

| Path | Isi |
| --- | --- |
| `src/app/[lang]/page.tsx` | Beranda |
| `src/app/[lang]/topics/` | Indeks topik gejala + halaman per topik |
| `src/app/[lang]/articles/[slug]/` | Template artikel: penafian medis, label AI, status tinjauan, "kapan ke dokter", daftar sumber |
| `src/app/[lang]/disclaimer/` | Penafian medis lengkap |
| `src/app/api/webhooks/n8n/draft/route.ts` | Webhook draf dari n8n (stub) |
| `src/content/` | Topik dan artikel (sementara di file TypeScript) |
| `src/i18n/` | Daftar bahasa dan teks antarmuka |
| `src/proxy.ts` | Arahkan URL tanpa awalan bahasa ke `/id` atau `/en` |

## Webhook n8n

`POST /api/webhooks/n8n/draft` dengan header `Authorization: Bearer <N8N_WEBHOOK_SECRET>` dan body JSON:

```json
{
  "locale": "id",
  "title": "Batuk Kering pada Anak",
  "summary": "Ringkasan singkat.",
  "topic": "batuk",
  "sections": [{ "heading": "Apa itu batuk kering?", "paragraphs": ["..."] }],
  "seekCare": ["Sesak napas", "..."],
  "sources": [{ "title": "...", "publisher": "WHO", "url": "https://...", "accessed": "2026-12-07" }]
}
```

Respons `202` berarti draf valid. Draf **tidak pernah terbit otomatis**: selalu berstatus `draft` dan berlabel AI. Penyimpanan (mis. Supabase) belum dibuat, lihat `TODO` di file route.

## Catatan konten

- Artikel contoh (`placeholder: true`) hanya untuk menguji tampilan.
- Artikel berstatus `draft` diberi `noindex` agar tidak masuk mesin pencari sampai ditinjau.
