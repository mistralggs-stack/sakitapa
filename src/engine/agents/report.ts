import { j, n, query } from "@/lib/db";
import { getSettings } from "../settings";
import { integrations } from "../integrations";
import { addDays, jakartaDate, jakartaMonthStart } from "../time";

/**
 * Laporan harian founder. Semua angka diambil dari database; metrik tanpa sumber
 * terverifikasi ditulis "belum terhubung", bukan nol palsu.
 */
export type ReportData = Awaited<ReturnType<typeof collectReportData>>;

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
const idr = (v: number) => `Rp${Math.round(v).toLocaleString("id-ID")}`;
const usd = (v: number) => `$${v.toFixed(4)}`;

async function metric(source: string, name: string, date: string, dimension = "") {
  const [r] = await query<{ value: unknown }>(`select value from metrics_daily where source=$1 and metric=$2 and date=$3 and dimension=$4`, [source, name, date, dimension]);
  return r ? n(r.value) : null;
}

export async function collectReportData(now = new Date()) {
  const s = await getSettings();
  const today = jakartaDate(now);
  const yesterday = addDays(today, -1);
  const since = new Date(now.getTime() - 24 * 3600_000).toISOString();
  const monthStart = jakartaMonthStart(now).toISOString();
  const monthStartDate = monthStart.slice(0, 10) <= today ? `${today.slice(0, 7)}-01` : today;

  const visitors = await metric("ga4", "activeUsers", yesterday);
  const organicSessions = await metric("ga4", "sessions", yesterday, "Organic Search");
  const [gscLast] = await query<{ date: string | Date; clicks: unknown; impressions: unknown }>(
    `select date, max(value) filter (where metric='clicks') as clicks, max(value) filter (where metric='impressions') as impressions
     from metrics_daily where source='gsc' group by date order by date desc limit 1`);

  const [art] = await query<Record<string, unknown>>(
    `select count(*) filter (where created_at >= $1) as produced, count(*) filter (where published_at >= $1) as published_24h,
       count(*) filter (where status='published') as published_total, count(*) filter (where status='in_review') as in_review,
       count(*) filter (where status='needs_changes') as needs_changes, count(*) filter (where status='approved') as approved
     from articles`, [since]);

  const activity = await query<{ agent: string; status: string; c: unknown }>(
    `select agent, status, count(*) as c from tasks where finished_at >= $1 or (status='running' and started_at >= $1) group by agent, status order by agent`, [since]);

  const [toolsTask] = await query<{ result: { passed?: number; failed?: number; total?: number; status?: string } | null; finished_at: Date }>(
    `select result, finished_at from tasks where type='tools.selftest' and status='succeeded' order by finished_at desc limit 1`);

  const rev = await query<{ src: string; day: unknown; mtd: unknown }>(
    `select case when source like 'affiliate%' then 'affiliate' else source end as src,
       coalesce(sum(amount) filter (where date = $1), 0) as day, coalesce(sum(amount) filter (where date >= $2), 0) as mtd
     from revenue where verified = true and currency = 'IDR' group by 1`, [yesterday, monthStartDate]);
  const revOf = (k: string) => rev.find((r) => r.src === k);
  const adsenseConnected = integrations().find((i) => i.key === "adsense")!.ok;

  const [ai] = await query<{ day: unknown; mtd: unknown; estimated: unknown }>(
    `select coalesce(sum(usd) filter (where at >= $1), 0) as day, coalesce(sum(usd) filter (where at >= $2), 0) as mtd,
       count(*) filter (where estimated) as estimated from costs where kind='ai'`, [since, monthStart]);
  const [svc] = await query<{ mtd: unknown }>(`select coalesce(sum(usd),0) as mtd from costs where kind in ('hosting','service') and at >= $1`, [monthStart]);

  const dayOfMonth = Number(today.slice(8, 10));
  const daysInMonth = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();
  const hostingMtdUsd = (s["hosting.monthlyUsd"] * dayOfMonth) / daysInMonth;
  const expensesMtdUsd = n(ai?.mtd) + n(svc?.mtd) + hostingMtdUsd;
  const revenueMtdIdr = rev.reduce((a, r) => a + n(r.mtd), 0);
  const netMtdIdr = revenueMtdIdr - expensesMtdUsd * s["fx.usdToIdr"];

  const nextTopics = await query<{ title: string; score: unknown }>(
    `select title, score from topics where status in ('discovered','selected') order by score desc limit 3`);
  const [failed] = await query<{ c: unknown }>(`select count(*) as c from tasks where status='failed' and finished_at >= $1`, [since]);
  const [awaiting] = await query<{ c: unknown }>(`select count(*) as c from tasks where status='awaiting_approval'`);
  const missing = integrations().filter((i) => !i.ok);

  return {
    date: today, yesterday, paused: s["engine.paused"], aiEnabled: s["ai.enabled"],
    traffic: { visitors, organicSessions, gsc: gscLast ? { date: String(gscLast.date instanceof Date ? gscLast.date.toISOString().slice(0, 10) : gscLast.date), clicks: n(gscLast.clicks), impressions: n(gscLast.impressions) } : null },
    articles: Object.fromEntries(Object.entries(art ?? {}).map(([k, v]) => [k, n(v)])) as Record<"produced" | "published_24h" | "published_total" | "in_review" | "needs_changes" | "approved", number>,
    activity: activity.map((a) => ({ agent: a.agent, status: a.status, count: n(a.c) })),
    tools: toolsTask?.result ?? null,
    revenue: {
      adsense: revOf("adsense") ? { day: n(revOf("adsense")!.day), mtd: n(revOf("adsense")!.mtd) } : null,
      adsenseConnected,
      affiliate: revOf("affiliate") ? { day: n(revOf("affiliate")!.day), mtd: n(revOf("affiliate")!.mtd) } : null,
    },
    expenses: { aiDayUsd: n(ai?.day), aiMtdUsd: n(ai?.mtd), aiEstimatedRows: n(ai?.estimated), serviceMtdUsd: n(svc?.mtd), hostingMtdUsd, hostingConfiguredMonthlyUsd: s["hosting.monthlyUsd"], fx: s["fx.usdToIdr"] },
    profit: { revenueMtdIdr, expensesMtdUsd, netMtdIdr },
    nextTopics: nextTopics.map((t) => ({ title: t.title, score: n(t.score) })),
    failedTasks24h: n(failed?.c), awaitingApproval: n(awaiting?.c),
    missingIntegrations: missing.map((m) => ({ name: m.name, missing: m.missing })),
  };
}

export function formatReport(d: ReportData) {
  const L: string[] = [];
  const nc = "<i>belum terhubung</i>";
  L.push(`<b>Laporan Harian SakitApa — ${d.date}</b>`);
  if (d.paused) L.push("⛔ <b>MESIN DIHENTIKAN (emergency stop aktif)</b>");
  L.push("", "<b>Trafik</b> (kemarin, " + d.yesterday + ")");
  L.push(`• Pengunjung (GA4): ${d.traffic.visitors ?? nc}`);
  L.push(`• Sesi organik (GA4): ${d.traffic.organicSessions ?? nc}`);
  L.push(`• Klik Google (GSC): ${d.traffic.gsc ? `${d.traffic.gsc.clicks} klik, ${d.traffic.gsc.impressions} tayangan (${d.traffic.gsc.date})` : nc}`);
  L.push("", "<b>Konten</b> (24 jam)");
  L.push(`• Draf diproduksi: ${d.articles.produced}`);
  L.push(`• Terbit: ${d.articles.published_24h} (total terbit ${d.articles.published_total})`);
  L.push(`• Menunggu review medis: ${d.articles.in_review} · perlu revisi: ${d.articles.needs_changes} · disetujui belum terbit: ${d.articles.approved}`);
  L.push(`• Alat kesehatan (self-test): ${d.tools ? (d.tools.status === "absent" ? "modul tes belum ada" : `${d.tools.passed}/${d.tools.total} lulus`) : "belum dijalankan"}`);
  L.push("", "<b>Aktivitas agen</b> (24 jam)");
  if (!d.activity.length) L.push("• Belum ada tugas selesai");
  const byAgent = new Map<string, string[]>();
  for (const a of d.activity) byAgent.set(a.agent, [...(byAgent.get(a.agent) ?? []), `${a.status} ${a.count}`]);
  for (const [agent, parts] of byAgent) L.push(`• ${esc(agent)}: ${parts.join(", ")}`);
  L.push("", "<b>Keuangan</b> (terverifikasi saja)");
  L.push(`• Iklan (AdSense): ${d.revenue.adsense ? `${idr(d.revenue.adsense.day)} kemarin, ${idr(d.revenue.adsense.mtd)} bulan ini` : d.revenue.adsenseConnected ? "Rp0 tercatat" : nc}`);
  L.push(`• Afiliasi: ${d.revenue.affiliate ? `${idr(d.revenue.affiliate.day)} kemarin, ${idr(d.revenue.affiliate.mtd)} bulan ini` : "belum ada pendapatan terverifikasi"}`);
  L.push(`• Biaya AI: ${usd(d.expenses.aiDayUsd)} (24 jam), ${usd(d.expenses.aiMtdUsd)} bulan ini${d.expenses.aiEstimatedRows ? " (sebagian estimasi dari tarif)" : ""}`);
  L.push(`• Hosting: ${d.expenses.hostingConfiguredMonthlyUsd > 0 ? `$${d.expenses.hostingMtdUsd.toFixed(2)} bulan ini (dari angka yang diisi founder)` : "belum diisi founder ($0 diasumsikan, paket gratis)"}`);
  L.push(`• Laba bersih operasional bulan ini: <b>${idr(d.profit.netMtdIdr)}</b> (pendapatan ${idr(d.profit.revenueMtdIdr)} − biaya $${d.profit.expensesMtdUsd.toFixed(4)} × kurs ${d.expenses.fx})`);
  L.push("", "<b>Prioritas besok</b>");
  if (d.articles.in_review) L.push(`• Selesaikan ${d.articles.in_review} review medis agar bisa terbit`);
  for (const t of d.nextTopics) L.push(`• Riset topik: ${esc(t.title)} (skor ${t.score})`);
  if (!d.nextTopics.length && !d.articles.in_review) L.push("• Lanjutkan pemeliharaan halaman yang sudah terbit");
  L.push("", "<b>Perlu tindakan founder</b>");
  const acts: string[] = [];
  if (d.paused) acts.push("Mesin sedang dihentikan. Kirim /resume bila aman.");
  if (!d.aiEnabled) acts.push("AI belum diizinkan: nyalakan di /admin/settings agar penulisan draf berjalan.");
  if (d.articles.in_review + d.articles.needs_changes) acts.push(`Tinjau ${d.articles.in_review + d.articles.needs_changes} artikel di /admin/review (butuh peninjau bernomor STR).`);
  if (d.failedTasks24h) acts.push(`${d.failedTasks24h} tugas gagal: cek /admin/tasks.`);
  if (d.awaitingApproval) acts.push(`${d.awaitingApproval} tugas menunggu persetujuan di /admin/tasks.`);
  for (const m of d.missingIntegrations) acts.push(`Hubungkan ${esc(m.name)}: ${esc(m.missing.join(", "))}`);
  L.push(...(acts.length ? acts.map((a) => `• ${a}`) : ["• Tidak ada"]));
  return L.join("\n");
}

export async function sendTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { sent: false as const, reason: "TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID belum diisi" };
  const chunks: string[] = [];
  let cur = "";
  for (const line of text.split("\n")) {
    if ((cur + "\n" + line).length > 3900) { chunks.push(cur); cur = line; } else cur = cur ? `${cur}\n${line}` : line;
  }
  if (cur) chunks.push(cur);
  for (const c of chunks) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: c, parse_mode: "HTML", disable_web_page_preview: true }),
    });
    if (!res.ok) throw new Error(`Telegram ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  return { sent: true as const, chunks: chunks.length };
}

/** Buat (sekali per tanggal) dan kirim laporan harian. */
export async function dailyReport(opts: { force?: boolean; now?: Date } = {}) {
  const data = await collectReportData(opts.now);
  const body = formatReport(data);
  const [existing] = await query<{ status: string }>(`select status from reports where date = $1`, [data.date]);
  if (existing?.status === "sent" && !opts.force) return { date: data.date, status: "already_sent" as const };
  await query(
    `insert into reports (date, kind, body, data, channel, status) values ($1,'daily',$2,$3::jsonb,'telegram','generated')
     on conflict (date) do update set body = excluded.body, data = excluded.data`,
    [data.date, body, j(data)],
  );
  try {
    const r = await sendTelegram(body);
    await query(`update reports set status=$2, sent_at=case when $2='sent' then now() else null end, error=$3 where date=$1`,
      [data.date, r.sent ? "sent" : "not_sent", r.sent ? null : r.reason]);
    return { date: data.date, status: r.sent ? ("sent" as const) : ("not_sent" as const), reason: r.sent ? undefined : r.reason };
  } catch (e) {
    await query(`update reports set status='error', error=$2 where date=$1`, [data.date, String(e).slice(0, 500)]);
    throw e;
  }
}
