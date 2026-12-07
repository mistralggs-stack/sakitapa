import Link from "next/link";
import { Suspense } from "react";
import { getTopic } from "@/content/topics";
import { listDrafts, storageKind } from "@/lib/drafts/store";
import type { DraftStatus } from "@/lib/drafts/types";
import { StatusBadge } from "./StatusBadge";

const FILTERS: { value: DraftStatus | "all"; label: string }[] = [
  { value: "pending", label: "Menunggu" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "all", label: "Semua" },
];

export default function DraftsPage({ searchParams }: PageProps<"/admin/drafts">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Draf artikel</h1>
      <p className="text-sm text-slate-600">
        Draf dari n8n (dibantu AI). Setiap draf harus dibaca dan dicek sumbernya oleh manusia. Menyetujui draf belum
        menerbitkannya ke situs.
      </p>
      <Suspense fallback={<p className="text-sm text-slate-500">Memuat draf…</p>}>
        <DraftList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DraftList({ searchParams }: { searchParams: PageProps<"/admin/drafts">["searchParams"] }) {
  const sp = await searchParams;
  const status = (typeof sp.status === "string" ? sp.status : "pending") as DraftStatus | "all";
  const kind = storageKind();
  if (!kind) {
    return (
      <p className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
        Penyimpanan belum diatur. Hubungkan Vercel Blob store ke project ini (env BLOB_READ_WRITE_TOKEN).
      </p>
    );
  }
  const all = await listDrafts();
  const drafts = status === "all" ? all : all.filter((d) => d.status === status);

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((f) => {
          const count = f.value === "all" ? all.length : all.filter((d) => d.status === f.value).length;
          const active = f.value === status;
          return (
            <Link
              key={f.value}
              href={`/admin/drafts?status=${f.value}`}
              className={`rounded-full border px-3 py-1 ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"}`}
            >
              {f.label} ({count})
            </Link>
          );
        })}
        <span className="ml-auto self-center text-xs text-slate-500">Penyimpanan: {kind === "blob" ? "Vercel Blob" : "file lokal"}</span>
      </nav>

      {drafts.length === 0 ? (
        <p className="rounded-lg bg-white p-6 text-sm text-slate-600">Belum ada draf di sini.</p>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-lg bg-white shadow-sm">
          {drafts.map((d) => (
            <li key={d.id}>
              <Link href={`/admin/drafts/${d.id}`} className="block p-4 hover:bg-slate-50">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={d.status} />
                  <span className="rounded bg-slate-200 px-1.5 text-xs font-semibold uppercase">{d.locale}</span>
                  <span className="text-xs text-slate-500">{getTopic(d.topic)?.name.id ?? d.topic}</span>
                  <span className="ml-auto text-xs text-slate-500">{new Date(d.createdAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</span>
                </div>
                <p className="mt-1 font-semibold">{d.title}</p>
                <p className="line-clamp-2 text-sm text-slate-600">{d.summary}</p>
                <p className="mt-1 text-xs text-slate-500">{d.sources.length} sumber{d.translationKey ? ` · pasangan: ${d.translationKey}` : ""}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
