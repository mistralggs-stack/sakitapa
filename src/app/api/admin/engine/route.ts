import { isAdminAuthorized } from "@/lib/auth";
import { query } from "@/lib/db";
import { enqueue, queueCounts } from "@/engine/queue";
import { aiSpend } from "@/engine/costs";
import { getSettings, setSetting, type SettingKey, type Settings } from "@/engine/settings";
import { planToday } from "@/engine/worker";
import { workAndChain } from "@/lib/engine-http/cron";
import { after } from "next/server";
import { publishWithoutMedicalReview } from "@/engine/articles";

/**
 * API operasional untuk founder (Basic Auth admin yang sama). Semua aksi tercatat di audit log.
 *   GET                              -> status ringkas
 *   POST {action:"settings", values} -> ubah pengaturan
 *   POST {action:"plan"}             -> rencana hari ini + jalankan worker
 *   POST {action:"select", limit}    -> CEO memilih N topik teratas ke pipeline
 *   POST {action:"rescore"}           -> hitung ulang skor topik
 *   GET ?task=<type>                 -> 5 hasil terakhir tugas bertipe itu
 *   GET ?audit=<n>                   -> n baris audit log terakhir
 *   POST {action:"research", slug}   -> riset ulang satu topik
 *   POST {action:"tick"}             -> jalankan worker (latar)
 *   POST {action:"publish_unreviewed", ids?} -> founder menerbitkan draf lolos cek fakta TANPA review dokter (berlabel)
 *   POST {action:"revise"}           -> tulis ulang draf needs_changes (bukan risiko tinggi)
 */
export const maxDuration = 300;

const deny = () => Response.json({ error: "unauthorized" }, { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Sakitapa Admin"' } });

async function status() {
  const [articles] = await query<Record<string, unknown>>(`select count(*) filter (where status='in_review') as in_review, count(*) filter (where status='needs_changes') as needs_changes,
    count(*) filter (where status='published') as published, count(*) as total from articles`);
  return { queue: await queueCounts(), aiSpendUsd: await aiSpend(), articles, settings: await getSettings() };
}

export async function GET(req: Request) {
  if (!isAdminAuthorized(req.headers.get("authorization"))) return deny();
  const sp = new URL(req.url).searchParams;
  if (sp.has("audit")) {
    return Response.json(await query(`select at, actor, action, entity_type, entity_id, detail from audit_log order by id desc limit $1`, [Math.min(100, Number(sp.get("audit")) || 20)]));
  }
  const type = sp.get("task");
  if (type) {
    return Response.json(await query(`select id, status, attempts, error, result, cost_usd, started_at, finished_at from tasks where type=$1 order by created_at desc limit 5`, [type]));
  }
  return Response.json(await status());
}

export async function POST(req: Request) {
  if (!isAdminAuthorized(req.headers.get("authorization"))) return deny();
  const body = (await req.json().catch(() => ({}))) as { action?: string; values?: Partial<Settings>; limit?: number };
  const actor = "founder-api";
  switch (body.action) {
    case "settings":
      for (const [k, v] of Object.entries(body.values ?? {})) await setSetting(k as SettingKey, v as never, actor);
      break;
    case "publish_unreviewed": {
      // Keputusan founder (bukan dokter). Pagar: hanya yang lolos cek fakta dan bukan risiko tinggi.
      const ids = Array.isArray((body as { ids?: unknown }).ids) ? ((body as { ids: string[] }).ids) : undefined;
      const r = await publishWithoutMedicalReview({ actor, ids });
      return Response.json({ published: r.published, ...(await status()) });
    }
    case "revise": {
      // Tulis ulang draf yang ditandai cek fakta (kecuali risiko tinggi), memakai catatan masalahnya.
      const rows = await query<{ topic_id: string; issues: string[] | null }>(
        `select topic_id, factcheck->'issues' as issues from articles
         where status='needs_changes' and topic_id is not null and coalesce(risk_level,'medium') <> 'high'`);
      for (const r of rows) {
        const issues = Array.isArray(r.issues) ? r.issues.slice(0, 15) : [];
        await enqueue("content.write", { topicId: r.topic_id, rev: 3, issues }, { dedupeKey: `content.write:${r.topic_id}:r3`, priority: 70, actor });
      }
      break;
    }
    case "plan":
      await planToday(actor);
      break;
    case "select": {
      const limit = Math.min(50, Math.max(1, Number(body.limit) || 1));
      await enqueue("ceo.select", { limit }, { dedupeKey: `ceo.select:manual:${Date.now()}`, priority: 84, actor });
      break;
    }
    case "rescore":
      await enqueue("topic.score", {}, { dedupeKey: `topic.score:manual:${Date.now()}`, priority: 85, actor });
      break;
    case "research": {
      // Riset ulang satu topik (mis. setelah agen riset diperbaiki). Draf berikutnya memakai paket baru.
      const slug = String((body as { slug?: string }).slug ?? "");
      const [t] = await query<{ id: string }>(`select id from topics where slug=$1`, [slug]);
      if (!t) return Response.json({ error: "topic not found" }, { status: 404 });
      await enqueue("research.gather", { topicId: t.id }, { dedupeKey: `research.gather:${t.id}:redo:${Date.now()}`, pipelineId: t.id, priority: 40, actor });
      break;
    }
    case "tick":
      break;
    default:
      return Response.json({ error: "unknown action" }, { status: 400 });
  }
  if (body.action !== "settings") after(() => workAndChain(req, 0).then(() => undefined).catch((e) => console.error("[engine] worker", e)));
  return Response.json(await status());
}
