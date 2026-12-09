import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getArticle } from "@/engine/articles";
import { query } from "@/lib/db";
import { Card, Empty, Pill, fmtTime, withDb } from "../../ui";
import { ReviewForm } from "./ReviewForm";

export default function ReviewDetail({ params }: PageProps<"/admin/review/[id]">) {
  return <Suspense fallback={<Empty>Memuat…</Empty>}><Detail params={params} /></Suspense>;
}

type Claim = { text: string; verdict: string; sourceIds: string[]; note?: string };
type Fc = { passed?: boolean; claims?: Claim[]; redFlags?: { label: string; excerpt: string; severity: string }[]; issues?: string[]; sources?: { checks?: { id: string; url: string; allowed: boolean; http: number | string }[] }; ai?: { model?: string; usd?: number } };

async function Detail({ params }: { params: PageProps<"/admin/review/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  return withDb(async () => {
    const a = await getArticle(id);
    if (!a) notFound();
    const fc = (a.factcheck ?? {}) as Fc;
    const seo = (a.seo ?? {}) as { metaTitle?: string; description?: string; issues?: string[]; wordCount?: number; internalLinks?: { href: string; label: string }[] };
    const reviews = await query<{ reviewer_name: string; decision: string; note: string | null; at: Date; article_version: number }>(
      `select reviewer_name, decision, note, at, article_version from reviews where article_id=$1 order by at desc`, [a.id]);
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2"><Pill v={a.status} /><Pill v={a.risk_level} /><span className="text-xs text-slate-500">v{a.version} · {a.slug} · dibuat {fmtTime(a.created_at)} · berlabel AI</span></div>
          <h1 className="text-2xl font-bold">{a.title}</h1>
          <p className="text-slate-700">{a.summary}</p>
          {a.image && <img src={`/admin/image/${a.id}`} alt={a.image.alt} className="w-full rounded-lg border" />}
          <Card>
            <div className="space-y-4 leading-relaxed">
              {(a.body.sections ?? []).map((s) => (
                <section key={s.heading}>
                  <h2 className="text-lg font-semibold">{s.heading} <span className="text-xs font-normal text-slate-400">[{s.sourceIds.join(", ")}]</span></h2>
                  {s.paragraphs.map((p, i) => <p key={i} className="mt-1">{p}</p>)}
                </section>
              ))}
              <section className="rounded-lg bg-rose-50 p-3"><h2 className="font-semibold">Kapan harus ke dokter</h2><ul className="list-disc pl-5">{(a.body.seekCare ?? []).map((x) => <li key={x}>{x}</li>)}</ul></section>
              {(a.body.faq ?? []).length > 0 && <section><h2 className="font-semibold">FAQ</h2>{a.body.faq.map((f) => <p key={f.q} className="mt-1"><b>{f.q}</b> {f.a}</p>)}</section>}
            </div>
          </Card>
          <Card title="Sumber">
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {a.sources.map((s) => {
                const chk = fc.sources?.checks?.find((c) => c.id === s.id);
                return <li key={s.url}><b>[{s.id}]</b> {s.publisher}. <a href={s.url} target="_blank" rel="noreferrer" className="text-teal-700 underline">{s.title}</a> <span className="text-xs text-slate-500">({chk ? `${chk.allowed ? "domain OK" : "domain TIDAK di allowlist"}, HTTP ${chk.http}` : "belum dicek"})</span></li>;
              })}
            </ol>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Keputusan peninjau"><ReviewForm id={a.id} version={a.version} /></Card>
          <Card title={`Fact check otomatis ${fc.passed ? "✅ lulus" : "⚠️ ada catatan"}`}>
            {fc.issues?.length ? <ul className="mb-3 list-disc space-y-1 pl-5 text-sm text-rose-800">{fc.issues.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
            <ul className="space-y-2 text-sm">
              {(fc.claims ?? []).map((c, i) => <li key={i}><Pill v={c.verdict === "supported" ? "succeeded" : c.verdict === "unsupported" ? "failed" : "awaiting_approval"} /> {c.text} <span className="text-xs text-slate-500">[{c.sourceIds.join(", ")}]</span>{c.note && <div className="text-xs text-slate-500">{c.note}</div>}</li>)}
              {!fc.claims?.length && <Empty>Belum ada pemeriksaan klaim.</Empty>}
            </ul>
            {fc.redFlags?.length ? <><h3 className="mt-3 text-sm font-semibold">Tanda bahaya</h3><ul className="text-xs">{fc.redFlags.map((f, i) => <li key={i}>{f.severity}: {f.label} — “{f.excerpt}”</li>)}</ul></> : null}
            {fc.ai?.model && <p className="mt-2 text-xs text-slate-500">Model: {fc.ai.model} · biaya ${fc.ai.usd?.toFixed(4)}</p>}
          </Card>
          <Card title="SEO">
            <p className="text-sm"><b>Meta title:</b> {seo.metaTitle ?? "—"}</p>
            <p className="text-sm"><b>Deskripsi:</b> {seo.description ?? "—"}</p>
            <p className="text-sm"><b>Kata:</b> {seo.wordCount ?? "—"}</p>
            {seo.issues?.length ? <ul className="list-disc pl-5 text-xs text-amber-800">{seo.issues.map((x) => <li key={x}>{x}</li>)}</ul> : null}
            {seo.internalLinks?.length ? <p className="mt-1 text-xs">Tautan internal: {seo.internalLinks.map((l) => l.label).join(", ")}</p> : null}
          </Card>
          <Card title="Riwayat review">
            {reviews.length ? <ul className="space-y-1 text-xs">{reviews.map((r, i) => <li key={i}>{fmtTime(r.at)} · {r.reviewer_name} · {r.decision} (v{r.article_version}){r.note ? ` — ${r.note}` : ""}</li>)}</ul> : <Empty>Belum ada.</Empty>}
          </Card>
        </div>
      </div>
    );
  });
}
