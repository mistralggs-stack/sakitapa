import { safeEqual } from "@/lib/auth";
import { DatabaseNotConfiguredError } from "@/lib/db";
import { validateDraft } from "@/lib/drafts/validate";
import { upsertDraft } from "@/engine/articles";
import { enqueue } from "@/engine/queue";
import { slugify } from "@/engine/agents/seo";

/**
 * Webhook untuk menerima DRAF artikel dari n8n.
 *
 * POST /api/webhooks/n8n/draft
 * Header: Authorization: Bearer <N8N_WEBHOOK_SECRET>
 *
 * Draf masuk ke tabel articles (status draft), lalu otomatis melewati verifikasi
 * sumber, fact check, visual, dan SEO sebelum masuk antrean review manusia.
 * Endpoint ini TIDAK pernah menerbitkan artikel.
 */
const MAX_BYTES = 200_000;

function authorized(req: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: "payload too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const result = validateDraft(body);
  if (!result.ok) return Response.json({ error: "invalid payload", details: result.errors }, { status: 422 });
  const d = result.draft;
  const sources = d.sources.map((s, i) => ({ id: `S${i + 1}`, ...s }));
  try {
    const { id, version } = await upsertDraft({
      slug: slugify(d.translationKey ?? d.title) || "draf",
      locale: d.locale,
      draft: {
        title: d.title, summary: d.summary, seekCare: d.seekCare ?? [], faq: [],
        sections: d.sections.map((s) => ({ ...s, sourceIds: sources.map((x) => x.id) })),
      },
      sources,
      origin: { via: "n8n", topic: d.topic, translationKey: d.translationKey, ...d.origin },
      actor: "n8n-webhook",
    });
    await enqueue("sources.verify", { articleId: id }, { dedupeKey: `sources.verify:${id}:v${version}`, priority: 43, actor: "n8n-webhook" });
    return Response.json({ status: "stored", id, version, reviewStatus: "draft", aiAssisted: true }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) return Response.json({ error: "database not configured", details: [err.message] }, { status: 503 });
    console.error("[n8n-draft] gagal menyimpan", err);
    return Response.json({ error: "storage error", details: [err instanceof Error ? err.message : "unknown"] }, { status: 500 });
  }
}
