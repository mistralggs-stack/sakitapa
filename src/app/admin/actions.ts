"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { isAdminAuthorized } from "@/lib/auth";
import { query } from "@/lib/db";
import { DEFAULT_SETTINGS, audit, setSetting, type SettingKey } from "@/engine/settings";
import { approveTask, cancelTask, enqueue, retryTask } from "@/engine/queue";
import { ReviewError, reviewArticle, unpublishArticle } from "@/engine/articles";
import { startPipeline } from "@/engine/pipeline";
import { planToday, runWorker } from "@/engine/worker";
import { dailyReport } from "@/engine/agents/report";

/** Cek ulang Basic Auth di setiap aksi; jangan hanya mengandalkan proxy. */
async function admin() {
  if (!isAdminAuthorized((await headers()).get("authorization"))) throw new Error("unauthorized");
  return `admin:${process.env.ADMIN_USER || "admin"}`;
}
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function togglePause(f: FormData) {
  const actor = await admin();
  await setSetting("engine.paused", s(f, "paused") === "true", actor);
  revalidatePath("/admin");
}

export async function saveSettings(f: FormData) {
  const actor = await admin();
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingKey[]) {
    if (key === "engine.paused" || !f.has(key)) continue;
    const def = DEFAULT_SETTINGS[key];
    const raw = s(f, key);
    const value = typeof def === "boolean" ? raw === "true" : typeof def === "number" ? Number(raw) : raw;
    if (typeof def === "number" && !Number.isFinite(value as number)) throw new Error(`Angka tidak valid untuk ${key}`);
    await setSetting(key, value as never, actor);
  }
  revalidatePath("/admin/settings");
}

export async function taskAction(f: FormData) {
  const actor = await admin();
  const id = s(f, "id");
  const op = s(f, "op");
  if (op === "approve") await approveTask(id, actor);
  else if (op === "cancel") await cancelTask(id, actor);
  else if (op === "retry") await retryTask(id, actor);
  revalidatePath("/admin/tasks");
}

export async function runNow(f: FormData) {
  const actor = await admin();
  if (s(f, "plan") === "1") await planToday(actor);
  await audit(actor, "worker.manual_run", null, null);
  // Jalankan sebentar di request ini (maks ~50 detik); sisanya diteruskan cron.
  await runWorker({ deadlineMs: 50_000, workerId: `manual-${Date.now()}` });
  revalidatePath("/admin");
  revalidatePath("/admin/tasks");
}

export async function startTopic(f: FormData) {
  const actor = await admin();
  await startPipeline(s(f, "topicId"), actor);
  revalidatePath("/admin/topics");
}

export type ReviewState = { error?: string; ok?: string };
export async function reviewAction(_prev: ReviewState, f: FormData): Promise<ReviewState> {
  const actor = await admin();
  try {
    const status = await reviewArticle({
      id: s(f, "id"), decision: s(f, "decision") as "approve" | "request_changes" | "reject", reviewerName: s(f, "reviewerName"),
      credential: s(f, "credential"), note: s(f, "note"), version: Number(s(f, "version")), actor,
    });
    revalidatePath("/admin/review");
    return { ok: `Tersimpan: status sekarang ${status}.` };
  } catch (e) {
    if (e instanceof ReviewError) return { error: e.message };
    throw e;
  }
}

export async function publishNow() {
  const actor = await admin();
  await enqueue("publish.approved", {}, { dedupeKey: `publish.approved:manual:${Date.now()}`, priority: 95, actor });
  await runWorker({ deadlineMs: 20_000, maxTasks: 3, workerId: `manual-${Date.now()}` });
  revalidatePath("/admin/content");
}

export async function unpublish(f: FormData) {
  const actor = await admin();
  await unpublishArticle(s(f, "id"), actor, s(f, "note") || "Ditarik founder");
  revalidatePath("/admin/content");
}

export async function addRevenue(f: FormData) {
  const actor = await admin();
  const amount = Number(s(f, "amount"));
  const reference = s(f, "reference");
  const partner = s(f, "partner").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Jumlah tidak valid");
  if (reference.length < 3) throw new Error("Referensi bukti wajib (mis. nomor laporan/payout dari mitra)");
  if (!partner) throw new Error("Nama mitra wajib");
  await query(`insert into revenue (date, source, amount, currency, verified, reference, note) values ($1,$2,$3,'IDR',true,$4,$5)
     on conflict (date, source, reference) do update set amount = excluded.amount, note = excluded.note`,
    [s(f, "date"), `affiliate:${partner}`, amount, reference, s(f, "note") || null]);
  await audit(actor, "revenue.manual_entry", "revenue", reference, { partner, amount, date: s(f, "date") });
  revalidatePath("/admin/revenue");
}

export async function addCost(f: FormData) {
  const actor = await admin();
  const usd = Number(s(f, "usd"));
  if (!Number.isFinite(usd) || usd < 0) throw new Error("Jumlah tidak valid");
  const kind = s(f, "kind") === "hosting" ? "hosting" : "service";
  await query(`insert into costs (kind, provider, usd, estimated, note) values ($1,$2,$3,false,$4)`, [kind, s(f, "provider") || null, usd, s(f, "note") || null]);
  await audit(actor, "cost.manual_entry", "cost", null, { kind, usd, provider: s(f, "provider") });
  revalidatePath("/admin/costs");
}

export async function sendReportNow() {
  const actor = await admin();
  await audit(actor, "report.manual", null, null);
  await dailyReport({ force: true });
  revalidatePath("/admin/reports");
}

