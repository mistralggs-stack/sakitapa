# sakitapa.com

Situs informasi kesehatan dwibahasa (Indonesia `/id` dan Inggris `/en`). Next.js 16 (App Router) + Tailwind, siap di-deploy ke Vercel.

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi N8N_WEBHOOK_SECRET dan ADMIN_PASSWORD
npm run dev                  # http://localhost:3000 -> diarahkan ke /id atau /en
npm run build                # build produksi
```

## Mesin bisnis otomatis

Antrean tugas, agen, jadwal harian, dan command center `/admin`: lihat [docs/engine.md](docs/engine.md).

## Struktur

| Path | Isi |
| --- | --- |
| `src/app/[lang]/page.tsx` | Beranda |
| `src/app/[lang]/topics/` | Indeks topik gejala + halaman per topik |
| `src/app/[lang]/articles/[slug]/` | Template artikel: penafian medis, label AI, status tinjauan, "kapan ke dokter", daftar sumber |
| `src/app/[lang]/disclaimer/` | Penafian medis lengkap |
| `src/app/api/webhooks/n8n/draft/route.ts` | Webhook draf dari n8n, menyimpan draf berstatus `pending` |
| `src/app/admin/drafts/` | Halaman admin untuk meninjau draf (HTTP Basic Auth) |
| `src/lib/drafts/` | Validasi dan penyimpanan draf (Vercel Blob / file lokal) |
| `n8n/` | Workflow n8n: riset topik → draf bilingual |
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
  "sources": [{ "title": "...", "publisher": "WHO", "url": "https://...", "accessed": "2026-12-07" }],
  "translationKey": "batuk-kering-anak",
  "origin": { "workflow": "nama workflow", "executionId": "123", "model": "gpt-5.4-mini" }
}
```

Respons `201` berarti draf tersimpan. Draf **tidak pernah terbit otomatis**: selalu berstatus `pending` dan berlabel AI. Kirim satu request per bahasa; `translationKey` yang sama menautkan versi `id` dan `en`.

## Penyimpanan draf

- **Lokal**: file JSON di `.data/drafts/` (di-gitignore). Tidak perlu setup.
- **Vercel**: Vercel Blob (privat). Buat Blob store di dashboard Vercel (Storage → Blob, ada kuota gratis) dan hubungkan ke project; env `BLOB_READ_WRITE_TOKEN` akan terisi otomatis. Tanpa itu, webhook membalas `503` karena filesystem Vercel hanya-baca.

## Admin

`/admin/drafts` dilindungi HTTP Basic Auth: user `ADMIN_USER` (default `admin`), password `ADMIN_PASSWORD`. Tanpa `ADMIN_PASSWORD`, admin selalu ditolak. Peninjau bisa **Setujui** atau **Tolak** (alasan wajib). Menyetujui hanya menandai draf; artikel belum tampil di situs (langkah terbit dibuat terpisah).

## Catatan konten

- Artikel contoh (`placeholder: true`) hanya untuk menguji tampilan.
- Artikel berstatus `draft` diberi `noindex` agar tidak masuk mesin pencari sampai ditinjau.
