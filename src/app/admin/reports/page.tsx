import { Suspense } from "react";
import { connection } from "next/server";
import { query } from "@/lib/db";
import { sendReportNow } from "../actions";
import { Card, Empty, Pill, btnPrimary, fmtTime, withDb } from "../ui";

export default function ReportsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3"><h1 className="text-2xl font-bold">Laporan harian</h1>
        <form action={sendReportNow} className="ml-auto"><button className={btnPrimary}>Buat & kirim laporan sekarang</button></form></div>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const rows = await query<{ date: string | Date; body: string; status: string; sent_at: Date | null; error: string | null }>(
      `select date, body, status, sent_at, error from reports order by date desc limit 30`);
    if (!rows.length) return <Empty>Belum ada laporan.</Empty>;
    return (
      <div className="space-y-4">
        {rows.map((r) => (
          <Card key={String(r.date)} title={String(r.date instanceof Date ? r.date.toISOString().slice(0, 10) : r.date)}>
            <p className="mb-2 text-xs"><Pill v={r.status === "sent" ? "succeeded" : r.status === "error" ? "failed" : "queued"} /> {r.status} {r.sent_at ? `· ${fmtTime(r.sent_at)}` : ""} {r.error ? `· ${r.error}` : ""}</p>
            {/* Isi laporan memakai HTML sederhana Telegram (b/i) yang dibuat sendiri dari data DB dan sudah di-escape. */}
            <div className="whitespace-pre-wrap text-sm" dangerouslySetInnerHTML={{ __html: r.body }} />
          </Card>
        ))}
      </div>
    );
  });
}
