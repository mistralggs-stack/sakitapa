import { j, n, query, tx } from "@/lib/db";
import { audit } from "./settings";

export type TaskStatus = "queued" | "running" | "succeeded" | "failed" | "awaiting_approval" | "cancelled";
export type Task = {
  id: string; type: string; agent: string; status: TaskStatus; priority: number;
  payload: Record<string, unknown>; result: unknown; error: string | null;
  attempts: number; max_attempts: number; run_after: Date; locked_until: Date | null; locked_by: string | null;
  dedupe_key: string | null; parent_id: string | null; pipeline_id: string | null; cost_usd: number;
  created_at: Date; started_at: Date | null; finished_at: Date | null;
};

export type EnqueueOptions = {
  dedupeKey?: string;
  priority?: number;
  runAfter?: Date;
  parentId?: string | null;
  pipelineId?: string | null;
  requiresApproval?: boolean;
  maxAttempts?: number;
  actor?: string;
};

/** Nama agen untuk tiap tipe tugas (untuk laporan aktivitas). */
export const agentOf = (type: string) => type.split(".")[0];

const obj = (v: unknown) => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return v; }
};
const norm = (t: Task): Task => ({ ...t, payload: obj(t.payload) as Task["payload"], result: obj(t.result), priority: n(t.priority), attempts: n(t.attempts), max_attempts: n(t.max_attempts), cost_usd: n(t.cost_usd) });

/**
 * Masukkan tugas ke antrean. Bila dedupeKey sudah ada, tugas lama dikembalikan
 * (tidak ada baris baru) — inilah pencegah duplikasi.
 */
export async function enqueue(type: string, payload: Record<string, unknown> = {}, o: EnqueueOptions = {}): Promise<{ task: Task; created: boolean }> {
  const status: TaskStatus = o.requiresApproval ? "awaiting_approval" : "queued";
  const rows = await query<Task>(
    `insert into tasks (type, agent, status, priority, payload, run_after, dedupe_key, parent_id, pipeline_id, max_attempts)
     values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10)
     on conflict (dedupe_key) do nothing returning *`,
    [type, agentOf(type), status, o.priority ?? 0, j(payload), (o.runAfter ?? new Date()).toISOString(), o.dedupeKey ?? null,
      o.parentId ?? null, o.pipelineId ?? null, o.maxAttempts ?? 3],
  );
  if (rows[0]) {
    await audit(o.actor ?? "engine", status === "awaiting_approval" ? "task.awaiting_approval" : "task.enqueued", "task", rows[0].id, { type, dedupeKey: o.dedupeKey });
    return { task: norm(rows[0]), created: true };
  }
  const [existing] = await query<Task>(`select * from tasks where dedupe_key = $1`, [o.dedupeKey]);
  return { task: norm(existing), created: false };
}

/** Ambil satu tugas siap jalan dengan lease. Lease kedaluwarsa = tugas dari worker yang mati, diambil ulang. */
export async function claim(workerId: string, leaseMs = 5 * 60_000, onlyTypes: string[] | null = null): Promise<Task | null> {
  return tx(async (q) => {
    const rows = await q.query<Task>(
      `update tasks set status = 'running', locked_by = $1, locked_until = now() + ($2::int * interval '1 millisecond'),
         started_at = coalesce(started_at, now()), attempts = attempts + 1
       where id = (
         select id from tasks
         where ((status = 'queued' and run_after <= now()) or (status = 'running' and locked_until < now()))
           and ($3::text[] is null or type = any($3::text[]))
         order by priority desc, created_at
         for update skip locked limit 1)
       returning *`,
      [workerId, leaseMs, onlyTypes],
    );
    return rows[0] ? norm(rows[0]) : null;
  });
}

export async function complete(task: Task, result: unknown) {
  await query(`update tasks set status='succeeded', result=$2::jsonb, error=null, locked_until=null, finished_at=now() where id=$1 and locked_by=$3`,
    [task.id, j(result), task.locked_by]);
  await audit(task.locked_by ?? "worker", "task.succeeded", "task", task.id, { type: task.type });
}

/** Gagal: coba lagi dengan backoff eksponensial, atau gagal permanen setelah max_attempts. */
export async function fail(task: Task, err: unknown, opts: { retryable?: boolean } = {}) {
  const message = err instanceof Error ? err.message : String(err);
  const final = opts.retryable === false || task.attempts >= task.max_attempts;
  const backoffMs = Math.min(60 * 60_000, 30_000 * 2 ** Math.max(0, task.attempts - 1));
  await query(
    `update tasks set status=$2, error=$3, locked_until=null, locked_by=null,
       run_after = now() + ($4::int * interval '1 millisecond'), finished_at = case when $2='failed' then now() else null end
     where id=$1 and locked_by is not distinct from $5`,
    [task.id, final ? "failed" : "queued", message.slice(0, 2000), final ? 0 : backoffMs, task.locked_by],
  );
  await audit(task.locked_by ?? "worker", final ? "task.failed" : "task.retry_scheduled", "task", task.id,
    { type: task.type, attempt: task.attempts, error: message.slice(0, 500), backoffMs: final ? null : backoffMs });
}

/** Tugas ditunda (mis. kredensial belum ada atau anggaran habis) tanpa menghabiskan percobaan. */
export async function defer(task: Task, reason: string, ms: number) {
  await query(
    `update tasks set status='queued', attempts = greatest(attempts - 1, 0), error=$2, locked_until=null, locked_by=null,
       run_after = now() + ($3::int * interval '1 millisecond') where id=$1 and locked_by is not distinct from $4`,
    [task.id, reason.slice(0, 2000), ms, task.locked_by],
  );
  await audit(task.locked_by ?? "worker", "task.deferred", "task", task.id, { type: task.type, reason: reason.slice(0, 500), ms });
}

export async function approveTask(id: string, actor: string) {
  const rows = await query(`update tasks set status='queued', run_after=now() where id=$1 and status='awaiting_approval' returning id`, [id]);
  if (rows.length) await audit(actor, "task.approved", "task", id);
  return rows.length > 0;
}

export async function cancelTask(id: string, actor: string) {
  const rows = await query(`update tasks set status='cancelled', locked_until=null, finished_at=now() where id=$1 and status in ('queued','awaiting_approval','failed') returning id`, [id]);
  if (rows.length) await audit(actor, "task.cancelled", "task", id);
  return rows.length > 0;
}

export async function retryTask(id: string, actor: string) {
  const rows = await query(`update tasks set status='queued', attempts=0, error=null, run_after=now(), finished_at=null where id=$1 and status in ('failed','cancelled') returning id`, [id]);
  if (rows.length) await audit(actor, "task.retried", "task", id);
  return rows.length > 0;
}

export async function queueCounts() {
  const rows = await query<{ status: string; c: unknown }>(`select status, count(*) as c from tasks group by status`);
  return Object.fromEntries(rows.map((r) => [r.status, n(r.c)])) as Partial<Record<TaskStatus, number>>;
}

export async function hasRunnable() {
  const [r] = await query<{ c: unknown }>(
    `select count(*) as c from tasks where (status='queued' and run_after <= now()) or (status='running' and locked_until < now())`);
  return n(r?.c) > 0;
}
