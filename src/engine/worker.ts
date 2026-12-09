import { randomUUID } from "node:crypto";
import { n, query } from "@/lib/db";
import { claim, complete, defer, enqueue, fail, hasRunnable, type Task } from "./queue";
import { EXEMPT_TYPES, NonRetryableError, handlers } from "./pipeline";
import { BudgetExceededError } from "./costs";
import { LlmNotConfiguredError } from "./llm";
import { audit, getSettings } from "./settings";
import { jakartaDate, jakartaDayStart } from "./time";

export type WorkerResult = {
  workerId: string;
  ran: { id: string; type: string; outcome: "succeeded" | "failed" | "retry" | "deferred"; ms: number; error?: string }[];
  stopReason: "empty" | "deadline" | "max_tasks" | "paused" | "daily_limit";
  moreRunnable: boolean;
};

export async function tasksStartedToday() {
  const [r] = await query<{ c: unknown }>(
    `select count(*) as c from tasks where started_at >= $1 and not (type = any($2::text[]))`, [jakartaDayStart().toISOString(), EXEMPT_TYPES]);
  return n(r?.c);
}

/**
 * Worker: ambil tugas satu per satu sampai antrean kosong, waktu habis, atau pagar pengaman aktif.
 * Pagar global dicek sebelum SETIAP tugas: emergency stop, batas tugas harian.
 * (Batas biaya AI dicek di setiap panggilan AI oleh Cost Controller.)
 */
export async function runWorker(opts: { workerId?: string; maxTasks?: number; deadlineMs?: number; leaseMs?: number } = {}): Promise<WorkerResult> {
  const workerId = opts.workerId ?? `w-${randomUUID().slice(0, 8)}`;
  const start = Date.now();
  const deadline = opts.deadlineMs ?? 240_000;
  const ran: WorkerResult["ran"] = [];
  let stopReason: WorkerResult["stopReason"] = "empty";

  while (true) {
    if (Date.now() - start > deadline) { stopReason = "deadline"; break; }
    if (ran.length >= (opts.maxTasks ?? 100)) { stopReason = "max_tasks"; break; }
    const s = await getSettings();
    let only: string[] | null = null;
    if (s["engine.paused"]) { only = EXEMPT_TYPES; stopReason = "paused"; }
    else if ((await tasksStartedToday()) >= s["limits.dailyTasks"]) { only = EXEMPT_TYPES; stopReason = "daily_limit"; }
    const task = await claim(workerId, opts.leaseMs, only);
    if (!task) { if (!only) stopReason = "empty"; break; }
    ran.push(await runOne(task));
  }
  const moreRunnable = stopReason === "deadline" || stopReason === "max_tasks" ? await hasRunnable() : false;
  if (ran.length || stopReason !== "empty") await audit(workerId, "worker.run", null, null, { ran: ran.length, stopReason, moreRunnable });
  return { workerId, ran, stopReason, moreRunnable };
}

function nextJakartaMorning() {
  const tomorrow = new Date(jakartaDayStart().getTime() + 24 * 3600_000 + 5 * 60_000);
  return tomorrow.getTime() - Date.now();
}

export async function runOne(task: Task): Promise<WorkerResult["ran"][number]> {
  const t0 = Date.now();
  const handler = handlers[task.type];
  try {
    if (!handler) throw new NonRetryableError(`Tidak ada agen untuk tugas ${task.type}`);
    const result = await handler(task.payload ?? {}, {
      task,
      delegate: (type, payload, o = {}) =>
        enqueue(type, payload, { parentId: task.id, pipelineId: task.pipeline_id, actor: task.agent, ...o }).then((r) => r.task.id),
    });
    await complete(task, result ?? null);
    return { id: task.id, type: task.type, outcome: "succeeded", ms: Date.now() - t0 };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (e instanceof BudgetExceededError) {
      // Bukan kegagalan: tunda sampai anggaran tersedia (AI mati: cek lagi 6 jam; batas harian: besok pagi).
      await defer(task, msg, e.scope === "disabled" ? 6 * 3600_000 : e.scope === "daily" ? nextJakartaMorning() : 24 * 3600_000);
      return { id: task.id, type: task.type, outcome: "deferred", ms: Date.now() - t0, error: msg };
    }
    if (e instanceof LlmNotConfiguredError) {
      await defer(task, msg, 6 * 3600_000);
      return { id: task.id, type: task.type, outcome: "deferred", ms: Date.now() - t0, error: msg };
    }
    await fail(task, e, { retryable: !(e instanceof NonRetryableError) });
    const final = e instanceof NonRetryableError || task.attempts >= task.max_attempts;
    return { id: task.id, type: task.type, outcome: final ? "failed" : "retry", ms: Date.now() - t0, error: msg };
  }
}

/** Dipanggil cron harian: buat rencana CEO (sekali per tanggal Jakarta). */
export async function planToday(actor = "cron") {
  const date = jakartaDate();
  return enqueue("ceo.plan_day", { date }, { dedupeKey: `ceo.plan_day:${date}`, priority: 100, actor });
}
