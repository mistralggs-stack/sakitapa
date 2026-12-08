# Mesin bisnis sakitapa

Satu aplikasi Next.js di Vercel + satu database Postgres. Tidak ada server lain.

## Alur harian (Asia/Jakarta)

1. **06:00 WIB** Vercel Cron memanggil `/api/cron/daily` → tugas `ceo.plan_day` (sekali per tanggal).
2. CEO (berbasis aturan, tanpa biaya AI) mendelegasikan: publish konten yang sudah disetujui, Trend Hunter, skor peluang, pilih topik, sinkron analitik & pendapatan, self-test kalkulator, audit SEO, laporan harian.
3. Worker mengambil tugas satu per satu (lease 5 menit). Bila waktu habis dan tugas masih ada, ia memanggil `/api/cron/tick` lagi (rantai maks 50). Cadangan: cron `/api/cron/tick` 08:00 WIB dan GitHub Actions tiap jam.
4. Pipeline per topik: `research.gather → strategy.outline → content.write → sources.verify → factcheck.medical → visual.prepare → seo.optimize → antrean review manusia`.
5. Dokter meninjau di `/admin/review` (nama + nomor STR wajib). Artikel `approved` diterbitkan oleh `publish.approved` pada run berikutnya.
6. Laporan harian disimpan di tabel `reports` dan dikirim ke Telegram bila token ada.

## Pagar pengaman

| Pagar | Di mana |
| --- | --- |
| Emergency stop | Tombol di `/admin`, atau `/stop` di Telegram. Semua tugas berhenti kecuali laporan. |
| AI mati sampai disetujui | `ai.enabled=false` default, nyalakan di `/admin/settings`. |
| Batas biaya AI | Harian & bulanan (default $0,50 / $5). Dicek SEBELUM tiap panggilan; tugas ditunda, bukan gagal. |
| Batas tugas harian | `limits.dailyTasks` (default 60), `limits.dailyNewTopics` (default 3). |
| Duplikasi | `dedupe_key` unik per tugas; topik & artikel unik per slug. |
| Pemulihan error | Retry backoff eksponensial (maks 3), lease kedaluwarsa diambil worker lain. |
| Review medis | Publikasi hanya untuk status `approved` + nama + kredensial peninjau. Isi berubah → persetujuan batal (versi naik). |
| Audit | Semua transisi tugas, review, publikasi, dan pengaturan tercatat di `audit_log`. |

## Variabel lingkungan

Lihat `.env.example`. Minimal untuk jalan: `DATABASE_URL`, `CRON_SECRET`, `ADMIN_PASSWORD`. AI memakai OIDC Vercel otomatis (AI Gateway).

## Perintah lokal

```bash
npm test                               # 42 tes (mesin + kalkulator), PGlite di memori
npx tsx scripts/engine-run.ts status   # status antrean & biaya
npx tsx scripts/engine-run.ts plan     # jalankan rencana hari ini
npx tsx scripts/engine-run.ts topic hipertensi
```

## Telegram

1. Buat bot di @BotFather → `TELEGRAM_BOT_TOKEN`.
2. Kirim pesan ke bot, ambil chat id → `TELEGRAM_CHAT_ID`.
3. Isi `TELEGRAM_WEBHOOK_SECRET` (acak), lalu daftarkan webhook:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://sakitapa.com/api/telegram/webhook&secret_token=<SECRET>`
4. Perintah: `/status`, `/report`, `/stop`, `/resume` (hanya dari chat founder).
