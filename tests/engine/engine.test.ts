// Tes mesin bisnis: antrean, pemulihan, pagar pengaman, pipeline, review, laporan.
// Jalankan: npm test   (PGlite di memori, LLM tiruan, jaringan diblokir)
process.env.ENGINE_DB = "memory";
process.env.ENGINE_LLM = "mock";
delete process.env.DATABASE_URL;
delete process.env.VERCEL;
delete process.env.TELEGRAM_BOT_TOKEN;

import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { query, resetDbForTests } from "@/lib/db";
import { claim, complete, enqueue, approveTask } from "@/engine/queue";
import { runWorker, planToday } from "@/engine/worker";
import { setSetting, getSettings } from "@/engine/settings";
import { setMockLlm } from "@/engine/llm";
import { reviewArticle, publishApproved, getArticle, publishWithoutMedicalReview } from "@/engine/articles";
import { collectReportData, formatReport } from "@/engine/agents/report";

/* ---------- jaringan tiruan: MedlinePlus + PubMed, sisanya gagal ---------- */
const realFetch = globalThis.fetch;
const MEDLINE_XML = `<?xml version="1.0"?><nlmSearchResult><list>
<document rank="0" url="https://medlineplus.gov/highbloodpressure.html">
<content name="title">High Blood Pressure</content>
<content name="FullSummary">&lt;p&gt;Blood pressure is the force of your blood pushing against the walls of your arteries. High blood pressure, also called hypertension, usually has no symptoms, so many people do not know they have it. It can lead to heart disease, stroke and kidney disease. You can lower your risk by eating a healthy diet with less salt, being physically active, staying at a healthy weight, limiting alcohol and not smoking. Checking your blood pressure regularly is the only way to know.&lt;/p&gt;</content>
</document></list></nlmSearchResult>`;
const PUBMED_SEARCH = JSON.stringify({ esearchresult: { idlist: ["11111111"] } });
const PUBMED_SUMMARY = JSON.stringify({ result: { "11111111": { title: "Lifestyle interventions for hypertension: a systematic review", fulljournalname: "Journal of Hypertension", pubdate: "2023 Jan" } } });
const PUBMED_ABSTRACT = `<PubmedArticleSet><PubmedArticle><PMID>11111111</PMID><AbstractText>Reducing dietary sodium, increasing physical activity and weight loss lowered systolic blood pressure in adults with hypertension across randomized trials. Effects were consistent across age groups and settings. Regular blood pressure monitoring was recommended to detect hypertension early because it is often asymptomatic.</AbstractText></PubmedArticle></PubmedArticleSet>`;

function fakeFetch(input: RequestInfo | URL): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  const ok = (body: string) => Promise.resolve(new Response(body, { status: 200 }));
  if (url.includes("wsearch.nlm.nih.gov")) return ok(MEDLINE_XML);
  if (url.includes("esearch.fcgi")) return ok(PUBMED_SEARCH);
  if (url.includes("esummary.fcgi")) return ok(PUBMED_SUMMARY);
  if (url.includes("efetch.fcgi")) return ok(PUBMED_ABSTRACT);
  if (url.includes("medlineplus.gov") || url.includes("pubmed.ncbi.nlm.nih.gov")) return ok("<html>ok</html>");
  return Promise.reject(new Error(`network blocked in tests: ${url}`));
}

/* ---------- LLM tiruan ---------- */
const goodDraft = {
  title: "Hipertensi: Gejala, Risiko, dan Cara Mencegahnya",
  summary: "Hipertensi sering tanpa gejala. Kenali risikonya dan langkah gaya hidup yang terbukti membantu menurunkan tekanan darah.",
  sections: [
    { heading: "Apa itu hipertensi?", paragraphs: ["Tekanan darah adalah kekuatan darah yang mendorong dinding pembuluh arteri."], sourceIds: ["S1"] },
    { heading: "Gejala", paragraphs: ["Hipertensi biasanya tidak menimbulkan gejala sehingga banyak orang tidak tahu."], sourceIds: ["S1", "S2"] },
    { heading: "Pencegahan", paragraphs: ["Mengurangi garam, aktif bergerak, dan menjaga berat badan membantu menurunkan tekanan darah."], sourceIds: ["S1", "S2"] },
    { heading: "Kapan harus ke dokter", paragraphs: ["Periksa tekanan darah secara rutin karena itu satu-satunya cara untuk tahu."], sourceIds: ["S1"] },
  ],
  seekCare: ["Nyeri dada atau sesak napas", "Sakit kepala hebat mendadak dengan lemah satu sisi tubuh"],
  faq: [{ q: "Apakah hipertensi selalu bergejala?", a: "Tidak. Sering tanpa gejala, jadi perlu cek rutin." }, { q: "Apa yang bisa dilakukan?", a: "Kurangi garam, aktif bergerak, jaga berat badan." }],
};
let llmCalls = 0;
function mockLlm({ schemaName }: { schemaName: string }) {
  llmCalls++;
  if (schemaName === "article_draft") return goodDraft;
  return { claims: [{ text: "Hipertensi sering tanpa gejala", verdict: "supported", sourceIds: ["S1"] }], overall: "Semua klaim didukung." };
}

async function wipe() {
  for (const t of ["tasks", "audit_log", "costs", "memory", "topics", "reviews", "articles", "settings", "reports", "revenue", "metrics_daily"])
    await query(`delete from ${t}`);
}

before(() => {
  globalThis.fetch = fakeFetch as typeof fetch;
  setMockLlm(mockLlm);
});
after(async () => {
  globalThis.fetch = realFetch;
  await resetDbForTests();
});
beforeEach(async () => {
  await wipe();
  llmCalls = 0;
});

describe("antrean", () => {
  test("dedupe key mencegah tugas ganda", async () => {
    const a = await enqueue("report.daily", {}, { dedupeKey: "x:1" });
    const b = await enqueue("report.daily", {}, { dedupeKey: "x:1" });
    assert.equal(a.created, true);
    assert.equal(b.created, false);
    assert.equal(a.task.id, b.task.id);
    const [c] = await query<{ c: string }>(`select count(*)::text as c from tasks`);
    assert.equal(c.c, "1");
  });

  test("pemulihan crash (lease habis) lalu selesai oleh worker baru", async () => {
    await enqueue("tools.selftest", {}, { dedupeKey: "t:2" });
    const dead = await claim("worker-mati", 50);
    assert.ok(dead);
    await new Promise((r) => setTimeout(r, 80));
    const r = await runWorker({ workerId: "worker-baru", deadlineMs: 10_000 });
    assert.equal(r.ran.length, 1);
    assert.equal(r.ran[0].outcome, "succeeded");
    const [t] = await query<{ status: string; attempts: number; locked_by: string }>(`select status, attempts, locked_by from tasks`);
    assert.equal(t.status, "succeeded");
    assert.equal(Number(t.attempts), 2);
    assert.equal(t.locked_by, "worker-baru");
    // worker mati tidak bisa menimpa hasil setelah tugas diambil alih
    await complete(dead!, { stale: true });
    const [t2] = await query<{ result: unknown }>(`select result from tasks`);
    assert.notDeepEqual(t2.result, { stale: true });
  });

  test("gagal -> retry dengan backoff -> failed setelah max_attempts", async () => {
    await enqueue("tidak.ada", {}, { dedupeKey: "bad", maxAttempts: 2 });
    const r = await runWorker({ deadlineMs: 5000 });
    assert.equal(r.ran[0].outcome, "failed"); // NonRetryable: handler tidak ada
    await enqueue("research.gather", { topicId: "00000000-0000-0000-0000-000000000000" }, { dedupeKey: "r", maxAttempts: 2 });
    const r2 = await runWorker({ deadlineMs: 5000 });
    assert.equal(r2.ran[0].outcome, "failed");
  });

  test("retry yang bisa diulang dijadwalkan ulang (backoff)", async () => {
    await query(`insert into topics (slug, keyword, title, risk) values ('x','x','x','low')`);
    const [tp] = await query<{ id: string }>(`select id from topics`);
    globalThis.fetch = (() => Promise.reject(new Error("down"))) as typeof fetch;
    try {
      await enqueue("research.gather", { topicId: tp.id }, { dedupeKey: "rg", maxAttempts: 3 });
      const r = await runWorker({ deadlineMs: 5000 });
      assert.equal(r.ran[0].outcome, "retry");
      const [t] = await query<{ status: string; run_after: Date }>(`select status, run_after from tasks`);
      assert.equal(t.status, "queued");
      assert.ok(new Date(t.run_after).getTime() > Date.now() + 20_000);
    } finally {
      globalThis.fetch = fakeFetch as typeof fetch;
    }
  });
});

describe("pagar pengaman", () => {
  test("emergency stop menghentikan semua tugas kecuali laporan", async () => {
    await setSetting("engine.paused", true, "test");
    await enqueue("tools.selftest", {}, { dedupeKey: "s" });
    const r = await runWorker({ deadlineMs: 5000 });
    assert.equal(r.ran.length, 0);
    assert.equal(r.stopReason, "paused");
    const [t] = await query<{ status: string }>(`select status from tasks`);
    assert.equal(t.status, "queued");
  });

  test("batas tugas harian", async () => {
    await setSetting("limits.dailyTasks", 2, "test");
    for (let i = 0; i < 4; i++) await enqueue("tools.selftest", {}, { dedupeKey: `s${i}` });
    const r = await runWorker({ deadlineMs: 5000 });
    assert.equal(r.ran.length, 2);
    assert.equal(r.stopReason, "daily_limit");
  });

  test("gerbang persetujuan: tugas awaiting_approval tidak jalan sebelum disetujui", async () => {
    const { task } = await enqueue("tools.selftest", {}, { dedupeKey: "ap", requiresApproval: true });
    assert.equal((await runWorker({ deadlineMs: 5000 })).ran.length, 0);
    assert.equal(await approveTask(task.id, "founder"), true);
    assert.equal((await runWorker({ deadlineMs: 5000 })).ran.length, 1);
  });

  test("AI mati (default) -> tugas penulis ditunda, tanpa biaya, tanpa panggilan AI", async () => {
    const s = await getSettings();
    assert.equal(s["ai.enabled"], false);
    await seedTopicThroughOutline();
    const r = await runWorker({ deadlineMs: 10_000 });
    const w = r.ran.find((x) => x.type === "content.write");
    assert.equal(w?.outcome, "deferred");
    assert.equal(llmCalls, 0);
    // Begitu founder menyalakan AI, tugas yang ditunda langsung bisa jalan lagi.
    await setSetting("ai.enabled", true, "test");
    const [row] = await query<{ due: boolean }>(`select run_after <= now() as due from tasks where type='content.write'`);
    assert.equal(row.due, true);
  });

  test("batas biaya AI harian menolak panggilan sebelum terjadi", async () => {
    await setSetting("ai.enabled", true, "test");
    await setSetting("limits.dailyAiUsd", 0, "test");
    await query(`insert into costs (kind, usd, estimated) values ('ai', 0.01, false)`);
    await seedTopicThroughOutline();
    const r = await runWorker({ deadlineMs: 10_000 });
    assert.equal(r.ran.find((x) => x.type === "content.write")?.outcome, "deferred");
    assert.equal(llmCalls, 0);
  });
});

async function seedTopicThroughOutline() {
  await query(`insert into topics (slug, keyword, title, cluster, intent, risk, status) values ('hipertensi','hipertensi','Hipertensi','jantung','condition','medium','in_pipeline')`);
  const [tp] = await query<{ id: string }>(`select id from topics where slug='hipertensi'`);
  await enqueue("research.gather", { topicId: tp.id }, { dedupeKey: `research.gather:${tp.id}`, pipelineId: tp.id });
  return tp.id;
}

describe("pipeline konten", () => {
  test("topik -> riset -> tulis -> verifikasi -> fact check -> visual -> SEO -> antrean review (tidak terbit)", async () => {
    await setSetting("ai.enabled", true, "test");
    const topicId = await seedTopicThroughOutline();
    const r = await runWorker({ deadlineMs: 20_000 });
    const types = r.ran.map((x) => `${x.type}:${x.outcome}`);
    for (const step of ["research.gather", "strategy.outline", "content.write", "sources.verify", "factcheck.medical", "visual.prepare", "seo.optimize"])
      assert.ok(types.includes(`${step}:succeeded`), `${step} tidak sukses: ${types.join(", ")}`);
    const [a] = await query<{ id: string; status: string; risk_level: string; seo: { metaTitle: string; description: string }; image: { svg: string }; sources: unknown[]; factcheck: { passed: boolean } }>(
      `select * from articles where topic_id=$1`, [topicId]);
    assert.equal(a.status, "in_review");
    assert.ok(a.risk_level);
    assert.ok(a.seo.metaTitle.length <= 60);
    assert.ok(a.seo.description.length <= 155);
    assert.ok(a.image.svg.startsWith("<svg"));
    assert.ok(a.sources.length >= 2);
    assert.equal(a.factcheck.passed, true);
    assert.equal(llmCalls, 2); // 1 penulis + 1 pemeriksa fakta
    const [c] = await query<{ n: string }>(`select count(*)::text as n from costs where kind='ai'`);
    assert.equal(c.n, "2");
    // Publishing agent tidak menerbitkan konten yang belum ditinjau manusia
    const pub = await publishApproved();
    assert.equal(pub.published.length, 0);
    assert.equal((await getArticle(a.id))!.status, "in_review");
  });

  test("klaim tidak didukung -> tulis ulang satu kali -> tetap perlu revisi manusia", async () => {
    await setSetting("ai.enabled", true, "test");
    setMockLlm(({ schemaName }) => {
      llmCalls++;
      if (schemaName === "article_draft") return goodDraft;
      return { claims: [{ text: "Hipertensi bisa sembuh total", verdict: "unsupported", sourceIds: [] }], overall: "Ada klaim tidak didukung." };
    });
    try {
      const topicId = await seedTopicThroughOutline();
      await runWorker({ deadlineMs: 20_000 });
      const writes = await query(`select id from tasks where type='content.write'`);
      assert.equal(writes.length, 2, "harus ada tepat satu tulis ulang");
      const [a] = await query<{ status: string }>(`select status from articles where topic_id=$1`, [topicId]);
      assert.equal(a.status, "needs_changes");
    } finally {
      setMockLlm(mockLlm);
    }
  });

  test("review manusia: setuju wajib kredensial, lalu baru bisa terbit", async () => {
    await setSetting("ai.enabled", true, "test");
    const topicId = await seedTopicThroughOutline();
    await runWorker({ deadlineMs: 20_000 });
    const [a] = await query<{ id: string; version: number }>(`select id, version from articles where topic_id=$1`, [topicId]);
    await assert.rejects(() => reviewArticle({ id: a.id, decision: "approve", reviewerName: "dr. Uji", credential: "", version: Number(a.version), actor: "admin" }), /Kredensial/);
    await assert.rejects(() => reviewArticle({ id: a.id, decision: "approve", reviewerName: "dr. Uji", credential: "STR-123", version: Number(a.version) + 1, actor: "admin" }), /berubah/);
    await reviewArticle({ id: a.id, decision: "approve", reviewerName: "dr. Uji", credential: "STR-123", version: Number(a.version), actor: "admin" });
    const pub = await publishApproved();
    assert.equal(pub.published.length, 1);
    const after = await getArticle(a.id);
    assert.equal(after!.status, "published");
    const logs = await query<{ action: string }>(`select action from audit_log where entity_id=$1 order by id`, [a.id]);
    assert.ok(logs.some((l) => l.action === "article.review.approve"));
    assert.ok(logs.some((l) => l.action === "article.published"));
  });

  test("terbit tanpa dokter (keputusan founder): hanya yang lolos cek fakta dan bukan risiko tinggi", async () => {
    await setSetting("ai.enabled", true, "test");
    const topicId = await seedTopicThroughOutline();
    await runWorker({ deadlineMs: 20_000 });
    const [a] = await query<{ id: string }>(`select id from articles where topic_id=$1`, [topicId]);
    // Artikel lain yang gagal cek fakta dan yang berisiko tinggi tidak ikut terbit.
    await query(`insert into articles (slug, locale, title, summary, body, sources, status, risk_level, factcheck) values
      ('gagal','id','Gagal cek fakta','x','{}'::jsonb,'[]'::jsonb,'needs_changes','low','{"passed":false}'::jsonb),
      ('tinggi','id','Risiko tinggi','x','{}'::jsonb,'[]'::jsonb,'in_review','high','{"passed":true}'::jsonb)`);
    const r = await publishWithoutMedicalReview({ actor: "founder-api" });
    assert.deepEqual(r.published.map((x) => x.id), [a.id]);
    const after = await getArticle(a.id);
    assert.equal(after!.status, "published");
    const [g] = await query<{ c: string }>(`select count(*)::text as c from articles where slug in ('gagal','tinggi') and status='published'`);
    assert.equal(g.c, "0");
    const logs = await query<{ action: string }>(`select action from audit_log where entity_id=$1`, [a.id]);
    assert.ok(logs.some((l) => l.action === "article.published_unreviewed"));
  });

  test("terbit otomatis hanya bila founder menyalakannya, dan hanya yang lolos cek fakta", async () => {
    await setSetting("ai.enabled", true, "test");
    await setSetting("publish.autoUnreviewed", true, "test");
    const topicId = await seedTopicThroughOutline();
    await runWorker({ deadlineMs: 20_000 });
    const [a] = await query<{ status: string }>(`select status from articles where topic_id=$1`, [topicId]);
    assert.equal(a.status, "published");
  });

  test("rencana harian CEO hanya sekali per tanggal (dedupe) dan mendelegasikan", async () => {
    const a = await planToday("test");
    const b = await planToday("test");
    assert.equal(a.task.id, b.task.id);
    const r = await runWorker({ deadlineMs: 20_000, maxTasks: 1 });
    assert.equal(r.ran[0].type, "ceo.plan_day");
    const child = await query<{ type: string }>(`select type from tasks where parent_id=$1`, [a.task.id]);
    assert.ok(child.length >= 5);
  });
});

describe("laporan founder", () => {
  test("tanpa kredensial: tidak ada angka palsu, hanya 'belum terhubung'", async () => {
    const d = await collectReportData();
    const text = formatReport(d);
    assert.match(text, /belum terhubung/i);
    assert.doesNotMatch(text, /Pengunjung[^\n]*: 0\b/);
  });

  test("laporan harian idempoten per tanggal", async () => {
    await enqueue("report.daily", {}, { dedupeKey: "rep" });
    await runWorker({ deadlineMs: 5000 });
    await enqueue("report.daily", {}, { dedupeKey: "rep2" });
    await runWorker({ deadlineMs: 5000 });
    const reps = await query(`select id from reports`);
    assert.equal(reps.length, 1);
  });
});

describe("restart", () => {
  test("data antrean bertahan setelah proses database dibuka ulang (PGlite di disk)", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sakitapa-pg-"));
    const prevDb = process.env.ENGINE_DB;
    try {
      await resetDbForTests();
      process.env.ENGINE_DB = "disk";
      process.env.PGLITE_DIR = dir;
      const { task } = await enqueue("tools.selftest", {}, { dedupeKey: "persist" });
      await claim("sebelum-restart", 10); // sedang jalan saat "server mati"
      await resetDbForTests(); // restart
      await new Promise((r) => setTimeout(r, 30));
      const r = await runWorker({ workerId: "setelah-restart", deadlineMs: 5000 });
      assert.equal(r.ran[0]?.id, task.id);
      assert.equal(r.ran[0]?.outcome, "succeeded");
    } finally {
      await resetDbForTests();
      process.env.ENGINE_DB = prevDb;
      delete process.env.PGLITE_DIR;
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("ringkasan draf yang terlalu panjang dipotong, bukan ditolak", async () => {
  const { clip } = await import("../../src/engine/types");
  const long = "Kalimat pertama yang cukup panjang untuk ringkasan. ".repeat(12);
  const out = clip(400)(long) as string;
  assert.ok(out.length <= 400);
  assert.ok(out.endsWith("."));
});

test("artikel mesin ditempatkan di topik & kategori situs", async () => {
  const { siteTopicsFor, categoryFor } = await import("../../src/lib/siteArticles");
  assert.deepEqual(siteTopicsFor("migrain"), ["sakit-kepala"]);
  assert.ok(siteTopicsFor("maag").includes("sakit-perut"));
  assert.deepEqual(siteTopicsFor("demam"), ["demam"]);
  assert.equal(categoryFor("kebutuhan-protein", "Gizi", "nutrition"), "nutrisi");
  assert.equal(categoryFor("aktivitas-fisik", "Gaya Hidup", "lifestyle"), "fitness");
  assert.equal(categoryFor("hipertensi", "Jantung & Pembuluh Darah", "condition"), "penyakit");
});
