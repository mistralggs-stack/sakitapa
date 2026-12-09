import { Suspense } from "react";
import { connection } from "next/server";
import { n, query } from "@/lib/db";
import { taskLabel } from "@/engine/pipeline";
import type { Task } from "@/engine/queue";
import { taskAction } from "../actions";
import { Card, Empty, Pill, btnGhost, fmtTime, fmtUsd, withDb } from "../ui";

export default function TasksPage({ searchParams }: PageProps<"/admin/tasks">) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Tugas agen</h1>
      <p className="text-sm text-slate-600">Setiap tugas tercatat dengan input, hasil terstruktur, biaya, dan audit log. Tugas yang butuh persetujuan berhenti di status awaiting_approval.</p>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body searchParams={searchParams} /></Suspense>
    </div>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/tasks">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : null;
  const id = typeof sp.id === "string" ? sp.id : null;
  return withDb(async () => {
    if (id && /^[0-9a-f-]{36}$/.test(id)) {
      const [t] = await query<Task>(`select * from tasks where id=$1`, [id]);
      if (t) return <TaskDetail t={t} />;
    }
    const rows = await query<Task>(
      `select * from tasks where ($1::text is null or status=$1) order by coalesce(finished_at, started_at, created_at) desc limit 200`, [status]);
    return (
      <Card>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          {["all", "queued", "running", "awaiting_approval", "failed", "succeeded", "cancelled"].map((s) => (
            <a key={s} href={s === "all" ? "/admin/tasks" : `/admin/tasks?status=${s}`} className={`rounded-full px-3 py-1 ${status === s || (!status && s === "all") ? "bg-teal-700 text-white" : "bg-slate-100"}`}>{s}</a>
          ))}
        </div>
        {!rows.length ? <Empty /> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th>Tugas</th><th>Status</th><th>Percobaan</th><th>Biaya</th><th>Waktu</th><th /></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="border-t border-slate-100 align-top">
                  <td className="py-2"><a href={`/admin/tasks?id=${t.id}`} className="font-medium hover:underline">{taskLabel(t.type)}</a><div className="text-xs text-slate-500">{t.type}{t.error ? ` · ${t.error.slice(0, 120)}` : ""}</div></td>
                  <td><Pill v={t.status} /></td>
                  <td>{n(t.attempts)}/{n(t.max_attempts)}</td>
                  <td>{n(t.cost_usd) ? fmtUsd(n(t.cost_usd)) : "—"}</td>
                  <td className="text-xs text-slate-500">{fmtTime(t.finished_at ?? t.started_at ?? t.created_at)}</td>
                  <td><Actions t={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    );
  });
}

function Actions({ t }: { t: Task }) {
  const ops: [string, string][] = [];
  if (t.status === "awaiting_approval") ops.push(["approve", "Setujui"]);
  if (["queued", "awaiting_approval", "failed"].includes(t.status)) ops.push(["cancel", "Batalkan"]);
  if (["failed", "cancelled"].includes(t.status)) ops.push(["retry", "Ulangi"]);
  return (
    <div className="flex gap-1">
      {ops.map(([op, label]) => (
        <form key={op} action={taskAction}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="op" value={op} /><button className={btnGhost}>{label}</button></form>
      ))}
    </div>
  );
}

function TaskDetail({ t }: { t: Task }) {
  return (
    <Card title={`${taskLabel(t.type)} · ${t.id}`}>
      <div className="mb-3 flex flex-wrap gap-3 text-sm"><Pill v={t.status} /><span>agen: {t.agent}</span><span>percobaan {n(t.attempts)}/{n(t.max_attempts)}</span><span>biaya {fmtUsd(n(t.cost_usd))}</span>
        <span>dibuat {fmtTime(t.created_at)}</span><span>selesai {fmtTime(t.finished_at)}</span>{t.dedupe_key && <span className="font-mono text-xs">{t.dedupe_key}</span>}</div>
      {t.error && <p className="mb-2 rounded bg-rose-50 p-2 text-sm text-rose-900">{t.error}</p>}
      <h3 className="text-sm font-semibold">Input</h3>
      <pre className="mb-3 max-h-64 overflow-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(t.payload, null, 2)}</pre>
      <h3 className="text-sm font-semibold">Hasil terstruktur</h3>
      <pre className="max-h-[32rem] overflow-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(t.result, null, 2)}</pre>
      <Actions t={t} />
    </Card>
  );
}
