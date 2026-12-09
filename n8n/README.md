# Workflow n8n: riset topik → draf bilingual

File: `sakitapa-research-draft.json` (bisa di-import ke n8n: menu **Import from file**).
Sudah dibuat juga di instance n8n sebagai workflow **belum aktif**: "Sakitapa - Riset topik ke draf bilingual".

## Alur

1. **Mulai manual** → **Atur topik**: isi `topicSlug` (slug topik situs), `searchTerm` (istilah bahasa Inggris), `angle` (fokus artikel), `webhookUrl`.
2. **Cari di MedlinePlus**: API pencarian gratis milik U.S. National Library of Medicine (tanpa API key).
3. **Kumpulkan sumber**: ambil judul, URL, dan ringkasan 3 hasil teratas (hanya URL `medlineplus.gov`).
4. **Tulis draf id + en** (OpenAI, model `gpt-5.4-mini`): menulis versi Indonesia dan Inggris HANYA dari teks sumber, tanpa dosis obat atau diagnosis, plus daftar "kapan harus ke dokter".
5. **Susun payload + cek sumber**: memetakan nomor sumber ke URL asli. Draf yang tidak mengutip sumber dibuang (workflow berhenti dengan error).
6. **Kirim draf ke Sakitapa**: dua POST ke `/api/webhooks/n8n/draft` (satu per bahasa, `translationKey` sama).

Draf masuk dengan status `pending` di `/admin/drafts`. **Tidak ada yang terbit otomatis.**

## Setup sebelum dijalankan

- Credential **Custom Auth (templated)** untuk node "Kirim draf ke Sakitapa":
  header `Authorization: Bearer <N8N_WEBHOOK_SECRET>`. Nilainya sama dengan env di Vercel.
- Ganti `webhookUrl` dengan domain/preview URL Sakitapa.
- Node OpenAI memakai credential OpenAI yang sudah ada. Setiap run memakai kredit OpenAI (kecil, satu panggilan per topik).

## Catatan

- Sumber saat ini hanya MedlinePlus (bahasa Inggris). Sumber Indonesia (Kemenkes, IDAI, dll.) belum ada karena belum ada API resmi yang stabil; bisa ditambah nanti.
- Isi draf tetap harus dibaca dan dicek manusia. Lebih baik lagi ditinjau tenaga kesehatan sebelum terbit.
