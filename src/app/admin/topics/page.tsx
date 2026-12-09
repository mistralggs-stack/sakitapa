import { Suspense } from "react";
import { connection } from "next/server";
import { n, query } from "@/lib/db";
import { getMemory } from "@/engine/settings";
import { startTopic } from "../actions";
import { Card, Empty, Pill, btnGhost, fmtTime, withDb } from "../ui";

export default function TopicsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Riset topik & peluang</h1>
      <p className="text-sm text-slate-600">Trend Hunter mengumpulkan topik evergreen + sinyal Google Autocomplete/Trends. Skor dihitung deterministik (rincian di kolom skor).</p>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const rows = await query<{ id: string; slug: string; title: string; cluster: string; intent: string; risk: string; status: string; score: unknown; score_detail: Record<string, unknown> | null; updated_at: Date }>(
      `select id, slug, title, cluster, intent, risk, status, score, score_detail, updated_at from topics order by score desc, created_at limit 300`);
    const trends = await getMemory<{ date: string; items: { title: string; traffic: string }[] }>("signals:trends");
    return (
      <div className="space-y-4">
        <Card title={`Tren kesehatan Google hari ini${trends ? ` (${trends.date})` : ""}`}>
          {trends?.items.length ? <ul className="text-sm">{trends.items.map((t) => <li key={t.title}>{t.title} <span className="text-xs text-slate-500">{t.traffic}</span></li>)}</ul> : <Empty>Tidak ada tren kesehatan tercatat (atau sumber tidak terjangkau).</Empty>}
        </Card>
        <Card>
          {!rows.length ? <Empty>Belum ada topik. Jalankan rencana harian.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th>Topik</th><th>Klaster</th><th>Risiko</th><th>Status</th><th>Skor</th><th /></tr></thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-t border-slate-100 align-top">
                    <td className="py-2 font-medium">{t.title}<div className="text-xs text-slate-500">{t.slug} · {t.intent}</div></td>
                    <td>{t.cluster}</td><td><Pill v={t.risk} /></td><td><Pill v={t.status} /></td>
                    <td title={JSON.stringify(t.score_detail)}>{n(t.score)}<div className="text-xs text-slate-500">{t.score_detail ? `autocomplete ${t.score_detail.autocompleteRelated ?? 0} · ${fmtTime(t.updated_at)}` : ""}</div></td>
                    <td>{["discovered", "selected"].includes(t.status) && <form action={startTopic}><input type="hidden" name="topicId" value={t.id} /><button className={btnGhost}>Riset sekarang</button></form>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    );
  });
}
