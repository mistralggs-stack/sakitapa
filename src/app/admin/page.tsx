import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { n, query } from "@/lib/db";
import { getSettings } from "@/engine/settings";
import { queueCounts } from "@/engine/queue";
import { aiSpend } from "@/engine/costs";
import { integrations } from "@/engine/integrations";
import { collectReportData } from "@/engine/agents/report";
import { taskLabel } from "@/engine/pipeline";
import { tasksStartedToday } from "@/engine/worker";
import { togglePause, runNow } from "./actions";
import { Card, Empty, NotConnected, Pill, Stat, btnDanger, btnGhost, btnPrimary, fmtIdr, fmtTime, fmtUsd, withDb } from "./ui";

export default function Overview() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Ringkasan bisnis</h1>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const [s, q, spend, d, today] = await Promise.all([getSettings(), queueCounts(), aiSpend(), collectReportData(), tasksStartedToday()]);
    const recentTasks = await query<{ id: string; type: string; status: string; finished_at: Date | null; created_at: Date; cost_usd: unknown }>(
      `select id, type, status, finished_at, created_at, cost_usd from tasks order by coalesce(finished_at, started_at, created_at) desc limit 15`);
    const auditRows = await query<{ at: Date; actor: string; action: string; entity_type: string | null; entity_id: string | null }>(
      `select at, actor, action, entity_type, entity_id from audit_log order by id desc limit 15`);
    const ints = integrations();
    return (
      <div className="space-y-6">
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-lg font-semibold">Mesin: {s["engine.paused"] ? <span className="text-rose-700">DIHENTIKAN</span> : <span className="text-emerald-700">berjalan</span>}</span>
            <span className="text-sm text-slate-600">AI: {s["ai.enabled"] ? "diizinkan" : "belum diizinkan (lihat Pengaturan)"}</span>
            <form action={togglePause} className="ml-auto">
              <input type="hidden" name="paused" value={s["engine.paused"] ? "false" : "true"} />
              <button className={s["engine.paused"] ? btnPrimary : btnDanger}>{s["engine.paused"] ? "Lanjutkan mesin" : "EMERGENCY STOP"}</button>
            </form>
            <form action={runNow}><input type="hidden" name="plan" value="1" /><button className={btnGhost}>Jalankan rencana hari ini sekarang</button></form>
          </div>
        </Card>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Pengunjung kemarin (GA4)" value={d.traffic.visitors ?? <NotConnected what="GA4" />} />
          <Stat label="Klik Google (GSC)" value={d.traffic.gsc ? d.traffic.gsc.clicks : <NotConnected what="Search Console" />} note={d.traffic.gsc?.date} />
          <Stat label="Menunggu review medis" value={d.articles.in_review} note={`${d.articles.needs_changes} perlu revisi`} />
          <Stat label="Artikel terbit" value={d.articles.published_total} note={`${d.articles.published_24h} dalam 24 jam`} />
          <Stat label="Biaya AI hari ini" value={fmtUsd(spend.day)} note={`batas $${s["limits.dailyAiUsd"]}/hari`} />
          <Stat label="Biaya AI bulan ini" value={fmtUsd(spend.month)} note={`batas $${s["limits.monthlyAiUsd"]}/bulan`} />
          <Stat label="Pendapatan terverifikasi (bulan ini)" value={fmtIdr(d.profit.revenueMtdIdr)} note={d.revenue.adsenseConnected ? undefined : "AdSense belum terhubung"} />
          <Stat label="Laba bersih operasional (bulan ini)" value={fmtIdr(d.profit.netMtdIdr)} note={`hosting dari angka founder: $${s["hosting.monthlyUsd"]}/bln`} />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card title={`Tugas agen (hari ini ${today}/${s["limits.dailyTasks"]})`}>
            <p className="mb-3 text-sm">{Object.entries(q).map(([k, v]) => <span key={k} className="mr-3"><Pill v={k} /> {v}</span>)}</p>
            <ul className="space-y-1 text-sm">
              {recentTasks.map((t) => (
                <li key={t.id} className="flex gap-2"><Pill v={t.status} /><Link href={`/admin/tasks?id=${t.id}`} className="hover:underline">{taskLabel(t.type)}</Link>
                  <span className="ml-auto text-xs text-slate-500">{n(t.cost_usd) ? `${fmtUsd(n(t.cost_usd))} · ` : ""}{fmtTime(t.finished_at ?? t.created_at)}</span></li>
              ))}
              {!recentTasks.length && <Empty />}
            </ul>
          </Card>
          <Card title="Integrasi">
            <ul className="space-y-1 text-sm">
              {ints.map((i) => (
                <li key={i.key} className="flex gap-2"><span>{i.ok ? "✅" : "⚠️"}</span><span>{i.name}</span>
                  {!i.ok && <span className="ml-auto text-xs text-rose-700">butuh: {i.missing.join(", ")}</span>}</li>
              ))}
            </ul>
          </Card>
        </div>
        <Card title="Audit log terbaru">
          <ul className="space-y-1 font-mono text-xs">
            {auditRows.map((a, i) => <li key={i}>{fmtTime(a.at)} · {a.actor} · {a.action}{a.entity_type ? ` · ${a.entity_type}:${(a.entity_id ?? "").slice(0, 8)}` : ""}</li>)}
            {!auditRows.length && <Empty />}
          </ul>
        </Card>
      </div>
    );
  });
}
