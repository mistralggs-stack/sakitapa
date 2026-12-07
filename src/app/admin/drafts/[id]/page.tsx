import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Disclaimer } from "@/components/Disclaimer";
import { getTopic } from "@/content/topics";
import { getDraft, listDrafts } from "@/lib/drafts/store";
import { reviewDraft } from "../actions";
import { StatusBadge } from "../StatusBadge";

export default function DraftPage({ params }: PageProps<"/admin/drafts/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/admin/drafts" className="text-sm text-slate-600 hover:underline">← Semua draf</Link>
      <Suspense fallback={<p className="text-sm text-slate-500">Memuat draf…</p>}>
        <DraftDetail params={params} />
      </Suspense>
    </div>
  );
}

async function DraftDetail({ params }: { params: PageProps<"/admin/drafts/[id]">["params"] }) {
  const { id } = await params;
  const draft = await getDraft(id);
  if (!draft) notFound();
  const topic = getTopic(draft.topic);
  const pair = draft.translationKey
    ? (await listDrafts()).find((d) => d.translationKey === draft.translationKey && d.id !== draft.id)
    : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <article className="space-y-6 rounded-lg bg-white p-6 shadow-sm">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge status={draft.status} />
            <span className="rounded bg-slate-200 px-1.5 font-semibold uppercase">{draft.locale}</span>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-indigo-900">Dibantu AI</span>
            <span className="text-slate-500">{topic?.name.id ?? draft.topic}</span>
          </div>
          <h1 className="text-2xl font-bold">{draft.title}</h1>
          <p className="text-slate-700">{draft.summary}</p>
        </header>

        <Disclaimer locale={draft.locale} />

        {draft.sections.map((s, i) => (
          <section key={i}>
            <h2 className="mb-2 text-lg font-semibold">{s.heading}</h2>
            {s.paragraphs.map((p, j) => <p key={j} className="mb-3 leading-relaxed">{p}</p>)}
          </section>
        ))}

        {draft.seekCare && draft.seekCare.length > 0 ? (
          <section className="rounded-lg border border-rose-300 bg-rose-50 p-4">
            <h2 className="font-semibold text-rose-900">{draft.locale === "id" ? "Kapan harus ke dokter" : "When to see a doctor"}</h2>
            <ul className="mt-2 list-disc pl-5 text-rose-950">{draft.seekCare.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        ) : (
          <p className="rounded border border-dashed border-rose-400 p-3 text-sm text-rose-900">
            Peringatan: draf ini tidak punya bagian &quot;kapan harus ke dokter&quot;.
          </p>
        )}

        <section>
          <h2 className="mb-2 font-semibold">Sumber ({draft.sources.length})</h2>
          <p className="mb-2 text-xs text-slate-500">Buka setiap sumber dan pastikan isinya benar-benar mendukung artikel.</p>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {draft.sources.map((s, i) => (
              <li key={i}>
                <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-teal-700 underline">{s.title}</a>
                {" "}· {s.publisher} · diakses {s.accessed}
              </li>
            ))}
          </ol>
        </section>
      </article>

      <aside className="space-y-4">
        <form action={reviewDraft} className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
          <input type="hidden" name="id" value={draft.id} />
          <label className="block text-sm font-medium" htmlFor="note">Catatan peninjau</label>
          <textarea
            id="note"
            name="note"
            rows={4}
            defaultValue={draft.reviewNote ?? ""}
            className="w-full rounded border border-slate-300 p-2 text-sm"
            placeholder="Wajib diisi bila menolak"
          />
          <div className="flex flex-col gap-2">
            <button name="status" value="approved" className="rounded bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Setujui</button>
            <button name="status" value="rejected" className="rounded bg-rose-700 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-800">Tolak</button>
            {draft.status !== "pending" && (
              <button name="status" value="pending" className="rounded border border-slate-300 px-3 py-2 text-sm">Kembalikan ke antrean</button>
            )}
          </div>
          <p className="text-xs text-slate-500">Menyetujui hanya menandai draf. Artikel belum tampil di situs.</p>
        </form>

        <dl className="space-y-1 rounded-lg bg-white p-4 text-xs text-slate-600 shadow-sm">
          <div><dt className="inline font-medium">Slug: </dt><dd className="inline">{draft.slug}</dd></div>
          <div><dt className="inline font-medium">Masuk: </dt><dd className="inline">{new Date(draft.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</dd></div>
          <div><dt className="inline font-medium">Diubah: </dt><dd className="inline">{new Date(draft.updatedAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</dd></div>
          {draft.origin?.workflow && <div><dt className="inline font-medium">Workflow: </dt><dd className="inline">{draft.origin.workflow}</dd></div>}
          {draft.origin?.executionId && <div><dt className="inline font-medium">Eksekusi n8n: </dt><dd className="inline">{draft.origin.executionId}</dd></div>}
          {draft.origin?.model && <div><dt className="inline font-medium">Model: </dt><dd className="inline">{draft.origin.model}</dd></div>}
          {pair && (
            <div className="pt-2">
              <Link href={`/admin/drafts/${pair.id}`} className="text-teal-700 underline">
                Lihat versi {pair.locale.toUpperCase()}
              </Link>
            </div>
          )}
        </dl>
      </aside>
    </div>
  );
}
