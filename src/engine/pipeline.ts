import { n, query } from "@/lib/db";
import { enqueue, type EnqueueOptions, type Task } from "./queue";
import { getMemory, getSetting, setMemory, audit } from "./settings";
import { getArticle, patchArticle, publishApproved, publishWithoutMedicalReview, upsertDraft, type ArticleRow } from "./articles";
import { getSeed } from "./seeds";
import { jakartaDate } from "./time";
import type { ArticleDraft, Outline, ResearchPackage, RiskLevel, Seed } from "./types";
import { discover, scoreAll, selectTopics } from "./agents/trends";
import { gatherResearch } from "./agents/research";
import { outline } from "./agents/strategy";
import { writeArticle } from "./agents/writer";
import { claimCheck, classifyRisk, redFlagScan, verifySources } from "./agents/verify";
import { coverSvg } from "./agents/visual";
import { seoFor } from "./agents/seo";
import { syncAdsense, syncGa4, syncSearchConsole } from "./agents/google";
import { dailyReport } from "./agents/report";
import { runToolSelfTests } from "./agents/tools";

/** Error yang tidak perlu dicoba ulang. */
export class NonRetryableError extends Error {}

export type Ctx = {
  task: Task;
  /** Delegasi ke agen lain: tugas anak mewarisi pipeline & parent. */
  delegate: (type: string, payload: Record<string, unknown>, o?: EnqueueOptions) => Promise<unknown>;
};
type Handler = (payload: Record<string, unknown>, ctx: Ctx) => Promise<unknown>;

/** Urutan prioritas: langkah akhir lebih tinggi agar artikel cepat tuntas. */
const P = { research: 40, outline: 41, write: 42, verify: 43, factcheck: 44, visual: 45, seo: 46 };

type TopicRow = { id: string; slug: string; keyword: string; title: string; cluster: string | null; intent: Seed["intent"] | null; risk: RiskLevel };
async function topic(id: string) {
  const [t] = await query<TopicRow>(`select id, slug, keyword, title, cluster, intent, risk from topics where id = $1`, [id]);
  if (!t) throw new NonRetryableError(`Topik ${id} tidak ditemukan`);
  return t;
}
const str = (v: unknown) => String(v ?? "");

async function mustArticle(id: string): Promise<ArticleRow> {
  const a = await getArticle(id);
  if (!a) throw new NonRetryableError(`Artikel ${id} tidak ditemukan`);
  return a;
}
const draftOf = (a: ArticleRow): ArticleDraft => ({ title: a.title, summary: a.summary, sections: a.body.sections ?? [], seekCare: a.body.seekCare ?? [], faq: a.body.faq ?? [] });

export const handlers: Record<string, Handler> = {
  /** AI CEO (berbasis aturan, tanpa biaya AI): menyusun rencana harian dan mendelegasikan. */
  async "ceo.plan_day"(p, ctx) {
    const date = str(p.date) || jakartaDate();
    const plan: [string, number][] = [
      ["publish.approved", 95], ["trends.discover", 90], ["analytics.sync", 70], ["revenue.sync", 70],
      ["tools.selftest", 60], ["seo.audit", 50], ["report.daily", -100],
    ];
    for (const [type, priority] of plan) await ctx.delegate(type, { date }, { dedupeKey: `${type}:${date}`, priority });
    const [pending] = await query<{ c: unknown }>(`select count(*) as c from articles where status in ('in_review','needs_changes')`);
    const priorities = [
      n(pending?.c) ? `Selesaikan ${n(pending.c)} review medis` : "Tidak ada antrean review",
      `Temukan & riset maksimal ${await getSetting("limits.dailyNewTopics")} topik baru`,
      "Terbitkan konten yang sudah disetujui", "Audit SEO halaman terbit", "Sinkron trafik & pendapatan (bila kredensial ada)",
    ];
    await setMemory(`plan:${date}`, { date, tasks: plan.map(([t]) => t), priorities });
    return { date, delegated: plan.map(([t]) => t), priorities };
  },

  async "trends.discover"(p, ctx) {
    const r = await discover();
    await ctx.delegate("topic.score", {}, { dedupeKey: `topic.score:${str(p.date) || jakartaDate()}`, priority: 85 });
    return r;
  },

  async "topic.score"(_p, ctx) {
    const r = await scoreAll();
    await ctx.delegate("ceo.select", {}, { dedupeKey: `ceo.select:${jakartaDate()}`, priority: 84 });
    return r;
  },

  /** CEO memilih topik terbaik dan membuka pipeline per topik. */
  async "ceo.select"(p, ctx) {
    const picked = await selectTopics(p.limit ? Number(p.limit) : undefined);
    for (const t of picked) {
      await ctx.delegate("research.gather", { topicId: t.id }, { dedupeKey: `research.gather:${t.id}`, pipelineId: t.id, priority: P.research });
    }
    return { picked };
  },

  async "research.gather"(p, ctx) {
    const t = await topic(str(p.topicId));
    const seed = getSeed(t.slug);
    const pkg = await gatherResearch({ slug: t.slug, keyword: t.keyword, medlineplusQuery: seed?.medlineplusQuery ?? t.keyword, authorityLinks: seed?.authorityLinks });
    if (pkg.sources.length < 2) throw new Error(`Sumber layak kurang dari 2 (${pkg.notes.join("; ")})`);
    await setMemory(`research:${t.id}`, pkg);
    await ctx.delegate("strategy.outline", { topicId: t.id }, { dedupeKey: `strategy.outline:${t.id}`, priority: P.outline });
    return { sources: pkg.sources.map((s) => ({ id: s.id, title: s.title, url: s.url, kind: s.kind })), notes: pkg.notes };
  },

  async "strategy.outline"(p, ctx) {
    const t = await topic(str(p.topicId));
    const related = await query<{ slug: string; title: string }>(
      `select a.slug, a.title from articles a join topics tp on tp.id = a.topic_id where a.status='published' and tp.cluster = $1 limit 3`, [t.cluster]);
    const plan = outline({ keyword: t.keyword, title: t.title, intent: t.intent ?? "condition", cluster: t.cluster ?? "" }, related);
    await setMemory(`outline:${t.id}`, plan);
    await ctx.delegate("content.write", { topicId: t.id, rev: 1 }, { dedupeKey: `content.write:${t.id}`, priority: P.write });
    return plan;
  },

  async "content.write"(p, ctx) {
    const t = await topic(str(p.topicId));
    const rev = Number(p.rev ?? 1);
    const research = await getMemory<ResearchPackage>(`research:${t.id}`);
    const plan = await getMemory<Outline>(`outline:${t.id}`);
    if (!research || !plan) throw new NonRetryableError("Paket riset/kerangka belum ada");
    const model = await getSetting("ai.model");
    const r = await writeArticle({ research, plan, model, taskId: ctx.task.id, issues: (p.issues as string[] | undefined) ?? undefined });
    const cited = new Set(r.data.sections.flatMap((s) => s.sourceIds));
    const sources = research.sources.filter((s) => cited.has(s.id)).map(({ id, title, publisher, url, accessed }) => ({ id, title, publisher, url, accessed }));
    const { id, version } = await upsertDraft({
      slug: t.slug, topicId: t.id, draft: r.data, sources, research: { query: research.query, notes: research.notes, sourceCount: research.sources.length },
      ai: { writer: { model: r.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, usd: r.usd, estimated: r.estimated, rev } }, actor: "content-writer",
    });
    await query(`update topics set status='drafted', updated_at=now() where id=$1`, [t.id]);
    await ctx.delegate("sources.verify", { articleId: id, topicId: t.id, rev }, { dedupeKey: `sources.verify:${t.id}:r${rev}`, priority: P.verify });
    return { articleId: id, version, words: r.data.sections.flatMap((s) => s.paragraphs).join(" ").split(/\s+/).length, usd: r.usd };
  },

  async "sources.verify"(p, ctx) {
    const a = await mustArticle(str(p.articleId));
    const research = p.topicId ? await getMemory<ResearchPackage>(`research:${str(p.topicId)}`) : null;
    const pkg: ResearchPackage = research ?? {
      topicSlug: a.slug, query: a.title, notes: ["sumber dari draf eksternal (n8n)"], gatheredAt: new Date().toISOString(),
      sources: a.sources.map((s, i) => ({ id: s.id ?? `S${i + 1}`, title: s.title, publisher: s.publisher, url: s.url, accessed: s.accessed, kind: "authority" as const, excerpt: "" })),
    };
    const result = await verifySources(draftOf(a), pkg);
    await patchArticle(a.id, { factcheck: { ...(a.factcheck ?? {}), sources: result } });
    await ctx.delegate("factcheck.medical", { articleId: a.id, topicId: p.topicId ?? null, rev: p.rev ?? 1 },
      { dedupeKey: `factcheck.medical:${a.id}:v${a.version}`, priority: P.factcheck });
    return result;
  },

  /** Medical Fact Checker: aturan tanda bahaya + pemeriksaan klaim AI terhadap kutipan sumber. */
  async "factcheck.medical"(p, ctx) {
    const a = await mustArticle(str(p.articleId));
    const rev = Number(p.rev ?? 1);
    const research = p.topicId ? await getMemory<ResearchPackage>(`research:${str(p.topicId)}`) : null;
    const t = p.topicId ? await topic(str(p.topicId)) : null;
    const draft = draftOf(a);
    const flags = redFlagScan(draft);
    const hasExcerpts = Boolean(research?.sources.some((s) => s.excerpt.length > 0));
    let claims: { text: string; verdict: "supported" | "unsupported" | "needs_expert"; sourceIds: string[]; note?: string }[] = [];
    let ai: unknown = null;
    if (hasExcerpts && research) {
      const r = await claimCheck({ draft, research, model: await getSetting("ai.checkerModel"), taskId: ctx.task.id });
      claims = r.data.claims;
      ai = { model: r.model, usd: r.usd, estimated: r.estimated, overall: r.data.overall };
    }
    const sourceIssues = ((a.factcheck?.sources as { issues?: string[] } | undefined)?.issues) ?? [];
    const unsupported = claims.filter((c) => c.verdict === "unsupported");
    const risk = classifyRisk(t?.risk ?? "medium", flags, claims);
    const issues = [
      ...sourceIssues,
      ...unsupported.map((c) => `Klaim tidak didukung sumber: "${c.text}"`),
      ...flags.filter((f) => f.severity === "high").map((f) => `${f.label}: "${f.excerpt}"`),
      ...(hasExcerpts ? [] : ["Pemeriksaan klaim otomatis dilewati: tidak ada kutipan sumber. Peninjau wajib cek manual."]),
    ];
    const passed = hasExcerpts && unsupported.length === 0 && sourceIssues.length === 0 && !flags.some((f) => f.severity === "high");
    const factcheck = { ...(a.factcheck ?? {}), rev, passed, claims, redFlags: flags, issues, ai, checkedAt: new Date().toISOString(),
      summary: { total: claims.length, supported: claims.filter((c) => c.verdict === "supported").length, unsupported: unsupported.length, needsExpert: claims.filter((c) => c.verdict === "needs_expert").length } };
    await patchArticle(a.id, { factcheck, risk_level: risk });

    // Satu kali tulis ulang otomatis bila ada masalah (hanya untuk draf dari pipeline sendiri).
    if (!passed && rev === 1 && p.topicId && hasExcerpts) {
      await patchArticle(a.id, { status: "needs_changes" });
      await ctx.delegate("content.write", { topicId: p.topicId, rev: 2, issues: issues.slice(0, 15) }, { dedupeKey: `content.write:${str(p.topicId)}:r2`, priority: P.write });
      return { passed, risk, issues, next: "rewrite" };
    }
    await ctx.delegate("visual.prepare", { articleId: a.id }, { dedupeKey: `visual.prepare:${a.id}:v${a.version}`, priority: P.visual });
    return { passed, risk, issues, summary: factcheck.summary };
  },

  async "visual.prepare"(p, ctx) {
    const a = await mustArticle(str(p.articleId));
    const [t] = a.topic_id ? await query<{ cluster: string | null }>(`select cluster from topics where id=$1`, [a.topic_id]) : [];
    const image = coverSvg(a.title, t?.cluster ?? null);
    await patchArticle(a.id, { image });
    await ctx.delegate("seo.optimize", { articleId: a.id }, { dedupeKey: `seo.optimize:${a.id}:v${a.version}`, priority: P.seo });
    return { alt: image.alt, bytes: image.svg.length };
  },

  /** SEO Agent lalu serahkan ke antrean review manusia (TIDAK pernah terbit otomatis). */
  async "seo.optimize"(p) {
    const a = await mustArticle(str(p.articleId));
    const plan = a.topic_id ? await getMemory<Outline>(`outline:${a.topic_id}`) : null;
    const seo = seoFor({ slug: a.slug, draft: draftOf(a), plan, locale: a.locale });
    const passed = Boolean((a.factcheck as { passed?: boolean } | null)?.passed);
    const status = passed ? "in_review" : "needs_changes";
    await patchArticle(a.id, { seo, status });
    await audit("seo-agent", "article.ready_for_review", "article", a.id, { status, risk: a.risk_level });
    // Terbit otomatis hanya bila founder menyalakannya; pagar (lolos cek fakta, bukan risiko tinggi) ada di fungsi terbit.
    if (passed && (await getSetting("publish.autoUnreviewed"))) {
      const pub = await publishWithoutMedicalReview({ actor: "publishing-agent", ids: [a.id] });
      if (pub.published.length) return { status: "published", metaTitle: seo.metaTitle, description: seo.description, issues: seo.issues };
    }
    return { status, metaTitle: seo.metaTitle, description: seo.description, issues: seo.issues };
  },

  async "publish.approved"() {
    return publishApproved();
  },

  /** Perbaikan halaman terbit: audit SEO + tandai konten yang perlu ditinjau ulang (12 bulan). */
  async "seo.audit"() {
    const rows = await query<ArticleRow>(`select * from articles where status='published'`);
    const findings = rows.map((a) => {
      const seo = seoFor({ slug: a.slug, draft: draftOf(a), locale: a.locale });
      const ageDays = (Date.now() - new Date(a.reviewed_at ?? a.published_at ?? a.updated_at).getTime()) / 86_400_000;
      return { id: a.id, slug: a.slug, issues: [...seo.issues, ...(ageDays > 365 ? ["Tinjauan medis lebih dari 12 bulan, perlu review ulang"] : [])] };
    }).filter((f) => f.issues.length);
    await setMemory("seo:audit", { at: new Date().toISOString(), checked: rows.length, findings });
    return { checked: rows.length, findings };
  },

  async "analytics.sync"() {
    const safe = async <T,>(fn: () => Promise<T>) => { try { return await fn(); } catch (e) { return { status: "error", error: String(e).slice(0, 300) }; } };
    return { ga4: await safe(() => syncGa4()), gsc: await safe(() => syncSearchConsole()) };
  },

  async "revenue.sync"() {
    return { adsense: await syncAdsense(), affiliate: "Pendapatan afiliasi dicatat manual (terverifikasi) di /admin/revenue" };
  },

  async "tools.selftest"() {
    return runToolSelfTests();
  },

  async "report.daily"(p) {
    return dailyReport({ force: Boolean(p.force) });
  },
};

export const TASK_TYPES = Object.keys(handlers);
/** Tugas yang tetap jalan saat emergency stop / batas harian (aman, tanpa AI, tanpa publikasi). */
export const EXEMPT_TYPES = ["report.daily"];

/** Mulai pipeline untuk satu topik secara manual (dari admin). */
export async function startPipeline(topicId: string, actor: string) {
  await query(`update topics set status='in_pipeline', updated_at=now() where id=$1`, [topicId]);
  return enqueue("research.gather", { topicId }, { dedupeKey: `research.gather:${topicId}`, pipelineId: topicId, priority: P.research, actor });
}

export function taskLabel(type: string) {
  return ({
    "ceo.plan_day": "CEO: rencana harian", "ceo.select": "CEO: pilih topik", "trends.discover": "Trend Hunter", "topic.score": "Skor peluang",
    "research.gather": "Riset medis", "strategy.outline": "Strategi konten", "content.write": "Penulis konten", "sources.verify": "Verifikasi sumber",
    "factcheck.medical": "Fact checker medis", "visual.prepare": "Desain visual", "seo.optimize": "SEO", "seo.audit": "Audit SEO halaman terbit",
    "publish.approved": "Publishing", "analytics.sync": "Sinkron analitik", "revenue.sync": "Sinkron pendapatan", "tools.selftest": "Uji alat kesehatan",
    "report.daily": "Laporan harian",
  } as Record<string, string>)[type] ?? type;
}

export type { Task };
export const _internals = { P, n };
