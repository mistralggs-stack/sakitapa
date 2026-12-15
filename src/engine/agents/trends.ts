import { j, n, query } from "@/lib/db";
import { getSeeds } from "../seeds";
import { getMemory, getSetting, setMemory } from "../settings";
import { httpGet, stripHtml } from "../http";
import { jakartaDate } from "../time";

/** Kata kunci kesehatan untuk menyaring tren harian Google (geo=ID). */
const HEALTH_TERMS = ["sakit", "gejala", "penyakit", "demam", "batuk", "flu", "virus", "dbd", "diare", "diabetes", "hipertensi", "jantung",
  "kanker", "stroke", "kolesterol", "asam urat", "vaksin", "imunisasi", "gizi", "diet", "stunting", "tbc", "covid", "infeksi", "alergi",
  "kesehatan", "rumah sakit", "bpjs", "obesitas", "anemia", "maag", "ginjal", "hepatitis", "campak", "cacar"];

export async function autocomplete(q: string): Promise<string[]> {
  const r = await httpGet(`https://suggestqueries.google.com/complete/search?client=firefox&hl=id&gl=id&q=${encodeURIComponent(q)}`, { timeoutMs: 8000 });
  if (!r.ok) throw new Error(`autocomplete ${r.status}`);
  const data = JSON.parse(r.text) as [string, string[]];
  return Array.isArray(data?.[1]) ? data[1] : [];
}

export async function dailyTrendsId(): Promise<{ title: string; traffic: string }[]> {
  const r = await httpGet("https://trends.google.com/trending/rss?geo=ID", { timeoutMs: 10000 });
  if (!r.ok) throw new Error(`trends ${r.status}`);
  return [...r.text.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => ({
    title: stripHtml(m[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ""),
    traffic: stripHtml(m[1].match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/)?.[1] ?? ""),
  }));
}

export type Signals = { date: string; autocomplete: Record<string, string[]>; trends: { title: string; traffic: string }[]; errors: string[] };

/** Trend Hunter: masukkan seed ke tabel topics, kumpulkan sinyal permintaan (tanpa AI). */
export async function discover() {
  const seeds = getSeeds();
  let inserted = 0;
  for (const s of seeds) {
    const rows = await query(
      `insert into topics (slug, keyword, title, cluster, intent, risk, source) values ($1,$2,$3,$4,$5,$6,$7::jsonb)
       on conflict (slug) do nothing returning id`,
      [s.slug, s.keyword, s.title, s.cluster, s.intent, s.risk, j({ type: "seed", demandEvidence: s.demandEvidence, priority: s.priority ?? null })],
    );
    inserted += rows.length;
  }

  // Sinyal autocomplete: maksimal 15 topik per hari, prioritas yang belum pernah dicek.
  const prev = (await getMemory<Record<string, { checked: string; suggestions: string[] }>>("signals:autocomplete")) ?? {};
  const candidates = await query<{ slug: string; keyword: string }>(
    `select slug, keyword from topics where status in ('discovered','selected') order by created_at`);
  const toCheck = candidates.sort((a, b) => (prev[a.slug]?.checked ?? "").localeCompare(prev[b.slug]?.checked ?? "")).slice(0, 15);
  const signals: Signals = { date: jakartaDate(), autocomplete: {}, trends: [], errors: [] };
  for (const c of toCheck) {
    try {
      const sug = await autocomplete(c.keyword);
      signals.autocomplete[c.slug] = sug;
      prev[c.slug] = { checked: signals.date, suggestions: sug };
    } catch (e) {
      signals.errors.push(`autocomplete ${c.slug}: ${e instanceof Error ? e.message : e}`);
      if (signals.errors.length >= 3) break; // jaringan bermasalah; jangan buang waktu
    }
  }
  try {
    const all = await dailyTrendsId();
    signals.trends = all.filter((t) => HEALTH_TERMS.some((h) => t.title.toLowerCase().includes(h)));
  } catch (e) {
    signals.errors.push(`trends: ${e instanceof Error ? e.message : e}`);
  }
  await setMemory("signals:autocomplete", prev);
  await setMemory("signals:trends", { date: signals.date, items: signals.trends });
  return { seeds: seeds.length, inserted, autocompleteChecked: Object.keys(signals.autocomplete).length, healthTrends: signals.trends, errors: signals.errors };
}

/** Opportunity scoring deterministik (0–100). Rumus dicatat di score_detail agar bisa diaudit. */
export function scoreTopic(t: { slug: string; keyword: string; intent: string | null; risk: string; cluster: string | null; hasEvidence: boolean; seedPriority?: number | null },
  ctx: { suggestions?: string[]; trends: string[]; clusterCount: number }) {
  const kw = t.keyword.toLowerCase();
  const sug = ctx.suggestions ?? [];
  const related = sug.filter((s) => s.toLowerCase().includes(kw.split(" ")[0])).length;
  const demandAutocomplete = Math.min(30, related * 3);
  const demandSeed = t.hasEvidence ? 20 : 8;
  // Prioritas riset manual (1 = terbaik) untuk 30 topik gelombang pertama.
  const priorityBonus = t.seedPriority && t.seedPriority <= 30 ? Math.max(0, 10 - Math.floor((t.seedPriority - 1) / 3)) : 0;
  const trendBoost = ctx.trends.some((x) => x.toLowerCase().includes(kw.split(" ")[0])) ? 10 : 0;
  const evergreen = t.intent === "news" ? 0 : 15;
  const riskPenalty = t.risk === "high" ? -15 : t.risk === "medium" ? -5 : 0;
  const clusterPenalty = -Math.min(15, ctx.clusterCount * 3);
  const score = Math.max(0, Math.min(100, 25 + demandAutocomplete + demandSeed + priorityBonus + trendBoost + evergreen + riskPenalty + clusterPenalty));
  return { score, detail: { base: 25, demandAutocomplete, autocompleteRelated: related, demandSeed, priorityBonus, trendBoost, evergreen, riskPenalty, clusterPenalty, suggestions: sug.slice(0, 10) } };
}

export async function scoreAll() {
  const prev = (await getMemory<Record<string, { suggestions: string[] }>>("signals:autocomplete")) ?? {};
  const trends = ((await getMemory<{ items: { title: string }[] }>("signals:trends"))?.items ?? []).map((t) => t.title);
  const topics = await query<{ id: string; slug: string; keyword: string; intent: string; risk: string; cluster: string; source: { demandEvidence?: string; priority?: number | null } | null }>(
    `select id, slug, keyword, intent, risk, cluster, source from topics where status in ('discovered','selected')`);
  const clusterRows = await query<{ cluster: string; c: unknown }>(
    `select t.cluster, count(*) as c from articles a join topics t on t.id = a.topic_id group by t.cluster`);
  const clusterCount = Object.fromEntries(clusterRows.map((r) => [r.cluster, n(r.c)]));
  // Cakupan: topik yang slug-nya sudah jadi artikel ditandai skipped (cegah duplikat).
  const existing = new Set((await query<{ slug: string }>(`select slug from articles`)).map((r) => r.slug));
  let scored = 0, skipped = 0;
  for (const t of topics) {
    if (existing.has(t.slug)) {
      await query(`update topics set status='skipped', updated_at=now() where id=$1`, [t.id]);
      skipped++;
      continue;
    }
    const { score, detail } = scoreTopic({ ...t, hasEvidence: Boolean(t.source?.demandEvidence), seedPriority: t.source?.priority ?? null },
      { suggestions: prev[t.slug]?.suggestions, trends, clusterCount: clusterCount[t.cluster] ?? 0 });
    await query(`update topics set score=$2, score_detail=$3::jsonb, updated_at=now() where id=$1`, [t.id, score, j(detail)]);
    scored++;
  }
  return { scored, skipped };
}

/** CEO: pilih N topik teratas per hari untuk masuk pipeline. */
export async function selectTopics(limit?: number) {
  const max = limit ?? (await getSetting("limits.dailyNewTopics"));
  const picked = await query<{ id: string; slug: string; score: unknown }>(
    `update topics set status='in_pipeline', updated_at=now() where id in (
       -- Pemerataan: dahulukan kluster yang paling sedikit punya artikel/pipeline, lalu skor tertinggi.
       select t.id from topics t where t.status in ('discovered','selected')
       order by (select count(*) from topics t2 where t2.cluster is not distinct from t.cluster and t2.status not in ('discovered','selected','rejected')) asc,
                t.score desc, t.created_at
       limit $1)
     returning id, slug, score`, [max]);
  return picked.map((p) => ({ ...p, score: n(p.score) }));
}
