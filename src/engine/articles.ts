import { j, n, query, tx } from "@/lib/db";
import { audit } from "./settings";
import type { ArticleDraft, ResearchSource, RiskLevel } from "./types";

export type ArticleStatus = "draft" | "needs_changes" | "in_review" | "approved" | "published" | "rejected" | "unpublished";
export type ArticleRow = {
  id: string; slug: string; locale: string; topic_id: string | null; title: string; summary: string; status: ArticleStatus;
  risk_level: RiskLevel | null; body: { sections: ArticleDraft["sections"]; seekCare: string[]; faq: ArticleDraft["faq"] };
  sources: Pick<ResearchSource, "id" | "title" | "publisher" | "url" | "accessed">[]; research: unknown; factcheck: Record<string, unknown> | null;
  seo: Record<string, unknown> | null; image: { svg: string; alt: string; width: number; height: number } | null; ai: Record<string, unknown> | null;
  origin: Record<string, unknown> | null; reviewer_name: string | null; reviewer_credential: string | null; reviewed_at: Date | null;
  review_note: string | null; published_at: Date | null; created_at: Date; updated_at: Date; version: number;
};

export async function getArticle(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [a] = await query<ArticleRow>(`select * from articles where id = $1`, [id]);
  return a ? { ...a, version: n(a.version) } : null;
}

export async function listArticles(statuses?: ArticleStatus[]) {
  return statuses
    ? query<ArticleRow>(`select * from articles where status = any($1::text[]) order by updated_at desc`, [statuses])
    : query<ArticleRow>(`select * from articles order by updated_at desc limit 500`);
}

/** Simpan/perbarui draf dari pipeline. Konten berubah => versi naik dan persetujuan lama tidak berlaku. */
export async function upsertDraft(a: {
  slug: string; locale?: string; topicId?: string | null; draft: ArticleDraft; sources: ArticleRow["sources"]; research?: unknown;
  ai?: unknown; origin?: unknown; actor: string;
}) {
  const body = { sections: a.draft.sections, seekCare: a.draft.seekCare, faq: a.draft.faq };
  const rows = await query<{ id: string; version: unknown; status: string }>(
    `insert into articles (slug, locale, topic_id, title, summary, status, body, sources, research, ai, origin)
     values ($1,$2,$3,$4,$5,'draft',$6::jsonb,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb)
     on conflict (locale, slug) do update set title=excluded.title, summary=excluded.summary, body=excluded.body, sources=excluded.sources,
       research=coalesce(excluded.research, articles.research), ai=excluded.ai, status='draft', factcheck=null, risk_level=null,
       reviewer_name=null, reviewer_credential=null, reviewed_at=null, version=articles.version+1, updated_at=now()
     where articles.status not in ('published','approved')
     returning id, version, status`,
    [a.slug, a.locale ?? "id", a.topicId ?? null, a.draft.title, a.draft.summary, j(body), j(a.sources), j(a.research ?? null), j(a.ai ?? null), j(a.origin ?? null)],
  );
  if (!rows[0]) throw new Error(`Artikel ${a.slug} sudah disetujui/terbit; tidak ditimpa otomatis.`);
  await audit(a.actor, "article.drafted", "article", rows[0].id, { slug: a.slug, version: n(rows[0].version) });
  return { id: rows[0].id, version: n(rows[0].version) };
}

export async function patchArticle(id: string, fields: Partial<Record<"factcheck" | "seo" | "image" | "ai", unknown>> & { status?: ArticleStatus; risk_level?: RiskLevel }) {
  const sets: string[] = [];
  const params: unknown[] = [id];
  for (const [k, v] of Object.entries(fields)) {
    params.push(["status", "risk_level"].includes(k) ? v : j(v));
    sets.push(`${k} = $${params.length}${["status", "risk_level"].includes(k) ? "" : "::jsonb"}`);
  }
  if (!sets.length) return;
  await query(`update articles set ${sets.join(", ")}, updated_at = now() where id = $1`, params);
}

export class ReviewError extends Error {}

/**
 * Keputusan peninjau manusia. Persetujuan WAJIB menyertakan nama dan kredensial (mis. nomor STR)
 * dan hanya berlaku untuk versi yang dilihat peninjau.
 */
export async function reviewArticle(args: { id: string; decision: "approve" | "request_changes" | "reject"; reviewerName: string; credential?: string; note?: string; version: number; actor: string }) {
  const name = args.reviewerName.trim();
  const cred = (args.credential ?? "").trim();
  if (name.length < 3) throw new ReviewError("Nama peninjau wajib diisi.");
  if (args.decision === "approve" && cred.length < 4) throw new ReviewError("Kredensial peninjau (mis. nomor STR) wajib untuk menyetujui konten medis.");
  if (args.decision !== "approve" && !(args.note ?? "").trim()) throw new ReviewError("Catatan wajib diisi untuk minta revisi/menolak.");
  return tx(async (q) => {
    const [a] = await q.query<{ status: string; version: unknown }>(`select status, version from articles where id = $1 for update`, [args.id]);
    if (!a) throw new ReviewError("Artikel tidak ditemukan.");
    if (n(a.version) !== args.version) throw new ReviewError("Artikel sudah berubah sejak dibuka. Muat ulang dan tinjau versi terbaru.");
    if (!["in_review", "needs_changes", "draft"].includes(a.status)) throw new ReviewError(`Status ${a.status} tidak bisa ditinjau.`);
    const status = args.decision === "approve" ? "approved" : args.decision === "reject" ? "rejected" : "needs_changes";
    await q.query(
      `update articles set status=$2, reviewer_name=$3, reviewer_credential=$4, reviewed_at=now(), review_note=$5, updated_at=now() where id=$1`,
      [args.id, status, name, args.decision === "approve" ? cred : null, args.note?.trim() || null],
    );
    await q.query(`insert into reviews (article_id, reviewer_name, reviewer_credential, decision, note, article_version) values ($1,$2,$3,$4,$5,$6)`,
      [args.id, name, cred || null, args.decision, args.note?.trim() || null, args.version]);
    await q.query(`insert into audit_log (actor, action, entity_type, entity_id, detail) values ($1,$2,'article',$3,$4::jsonb)`,
      [args.actor, `article.review.${args.decision}`, args.id, j({ reviewer: name, credential: cred ? "provided" : null, version: args.version })]);
    return status;
  });
}

/** Publishing Agent: hanya artikel approved dengan peninjau + kredensial tercatat. */
export async function publishApproved(actor = "publishing-agent") {
  const rows = await query<{ id: string; slug: string }>(
    `update articles set status='published', published_at=coalesce(published_at, now()), updated_at=now()
     where status='approved' and reviewer_name is not null and reviewer_credential is not null and reviewed_at is not null
     returning id, slug`);
  for (const r of rows) await audit(actor, "article.published", "article", r.id, { slug: r.slug });
  if (rows.length) {
    try {
      const { revalidateTag } = await import("next/cache");
      revalidateTag("articles", "max");
    } catch {
      // di luar runtime Next (skrip/tes) tidak ada cache untuk diinvalidasi
    }
  }
  return { published: rows };
}

/**
 * Keputusan founder: terbitkan TANPA review dokter. Pagar yang tetap berlaku:
 * hanya artikel di antrean review (lolos cek fakta otomatis: semua klaim didukung sumber, tanpa tanda bahaya berat),
 * dan bukan risiko tinggi. Halaman publik memberi label "Belum ditinjau dokter". Bisa ditarik lagi (unpublish).
 */
export async function publishWithoutMedicalReview(args: { actor: string; ids?: string[] }) {
  const rows = await query<{ id: string; slug: string; risk_level: string | null }>(
    `update articles set status='published', published_at=coalesce(published_at, now()), updated_at=now(),
       reviewer_name=null, reviewer_credential=null, reviewed_at=null
     where status='in_review' and coalesce((factcheck->>'passed')::boolean, false) and coalesce(risk_level,'medium') <> 'high'
       and ($1::uuid[] is null or id = any($1::uuid[]))
     returning id, slug, risk_level`,
    [args.ids?.length ? args.ids : null],
  );
  for (const r of rows) await audit(args.actor, "article.published_unreviewed", "article", r.id, { slug: r.slug, risk: r.risk_level });
  if (rows.length) {
    try {
      const { revalidateTag } = await import("next/cache");
      revalidateTag("articles", "max");
    } catch {
      /* noop */
    }
  }
  return { published: rows };
}

export async function unpublishArticle(id: string, actor: string, note: string) {
  const rows = await query(`update articles set status='unpublished', updated_at=now(), review_note=$2 where id=$1 and status='published' returning id`, [id, note]);
  if (rows.length) {
    await audit(actor, "article.unpublished", "article", id, { note });
    try {
      const { revalidateTag } = await import("next/cache");
      revalidateTag("articles", "max");
    } catch {
      /* noop */
    }
  }
  return rows.length > 0;
}
