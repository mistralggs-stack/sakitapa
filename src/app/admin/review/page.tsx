import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listArticles } from "@/engine/articles";
import { Card, Empty, Pill, fmtTime, withDb } from "../ui";

export default function ReviewQueue() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Antrean review medis</h1>
      <p className="text-sm text-slate-600">Semua konten klinis wajib ditinjau tenaga kesehatan berlisensi (nama + nomor STR) sebelum bisa terbit. Persetujuan hanya berlaku untuk versi yang dibaca.</p>
      <Suspense fallback={<Empty>Memuat…</Empty>}><List /></Suspense>
    </div>
  );
}

async function List() {
  await connection();
  return withDb(async () => {
    const rows = await listArticles(["in_review", "needs_changes", "draft"]);
    if (!rows.length) return <Empty>Tidak ada artikel yang menunggu review.</Empty>;
    return (
      <Card>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500"><tr><th className="py-1">Judul</th><th>Status</th><th>Risiko</th><th>Fact check</th><th>Diperbarui</th></tr></thead>
          <tbody>
            {rows.map((a) => {
              const fc = a.factcheck as { summary?: { supported: number; total: number; unsupported: number }; passed?: boolean } | null;
              return (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="py-2"><Link href={`/admin/review/${a.id}`} className="font-medium text-teal-800 hover:underline">{a.title}</Link><div className="text-xs text-slate-500">{a.slug} · v{a.version}</div></td>
                  <td><Pill v={a.status} /></td>
                  <td><Pill v={a.risk_level} /></td>
                  <td className="text-xs">{fc?.summary ? `${fc.summary.supported}/${fc.summary.total} didukung, ${fc.summary.unsupported} tidak` : "belum"}</td>
                  <td className="text-xs text-slate-500">{fmtTime(a.updated_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    );
  });
}
