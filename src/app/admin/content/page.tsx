import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listArticles } from "@/engine/articles";
import { publishNow, unpublish } from "../actions";
import { Card, Empty, Pill, btnGhost, btnPrimary, fmtTime, withDb } from "../ui";

export default function ContentPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pipeline konten</h1>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const rows = await listArticles();
    const approved = rows.filter((r) => r.status === "approved").length;
    const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
    return (
      <div className="space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {Object.entries(counts).map(([k, v]) => <span key={k}><Pill v={k} /> {v}</span>)}
            <form action={publishNow} className="ml-auto"><button className={btnPrimary} disabled={!approved}>Terbitkan {approved} artikel yang disetujui</button></form>
          </div>
        </Card>
        <Card>
          {!rows.length ? <Empty>Belum ada artikel.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th>Judul</th><th>Status</th><th>Risiko</th><th>Peninjau</th><th>Terbit</th><th /></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100 align-top">
                    <td className="py-2"><Link href={`/admin/review/${a.id}`} className="font-medium hover:underline">{a.title}</Link><div className="text-xs text-slate-500">{a.locale}/{a.slug} · v{a.version}</div></td>
                    <td><Pill v={a.status} /></td><td><Pill v={a.risk_level} /></td>
                    <td className="text-xs">{a.reviewer_name ?? "—"}</td>
                    <td className="text-xs">{a.status === "published" ? <a className="text-teal-700 underline" href={`/${a.locale}/articles/${a.slug}`}>{fmtTime(a.published_at)}</a> : "—"}</td>
                    <td>{a.status === "published" && <form action={unpublish}><input type="hidden" name="id" value={a.id} /><button className={btnGhost}>Tarik</button></form>}</td>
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
