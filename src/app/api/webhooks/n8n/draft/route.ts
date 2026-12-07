import { timingSafeEqual } from "node:crypto";
import { topics } from "@/content/topics";
import { hasLocale } from "@/i18n/config";

/**
 * Webhook untuk menerima DRAF artikel dari n8n.
 *
 * POST /api/webhooks/n8n/draft
 * Header: Authorization: Bearer <N8N_WEBHOOK_SECRET>
 *
 * Endpoint ini TIDAK menerbitkan artikel. Draf hanya divalidasi dan (nanti)
 * disimpan untuk ditinjau manusia sebelum terbit.
 * TODO: simpan ke database (mis. Supabase) dengan reviewStatus "draft".
 */

type DraftPayload = {
  locale: "id" | "en";
  title: string;
  summary: string;
  topic: string;
  sections: { heading: string; paragraphs: string[] }[];
  seekCare?: string[];
  sources: { title: string; publisher: string; url: string; accessed: string }[];
};

function authorized(req: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function validate(body: unknown): { ok: true; draft: DraftPayload } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const b = (body ?? {}) as Record<string, unknown>;
  if (!isStr(b.locale) || !hasLocale(b.locale)) errors.push("locale harus \"id\" atau \"en\"");
  if (!isStr(b.title)) errors.push("title wajib diisi");
  if (!isStr(b.summary)) errors.push("summary wajib diisi");
  if (!isStr(b.topic) || !topics.some((t) => t.slug === b.topic)) errors.push("topic harus slug topik yang terdaftar");
  if (
    !Array.isArray(b.sections) ||
    b.sections.length === 0 ||
    !b.sections.every((s) => isStr(s?.heading) && Array.isArray(s?.paragraphs) && s.paragraphs.every(isStr))
  )
    errors.push("sections wajib berisi minimal satu bagian {heading, paragraphs[]}");
  if (
    !Array.isArray(b.sources) ||
    b.sources.length === 0 ||
    !b.sources.every((s) => isStr(s?.title) && isStr(s?.publisher) && isStr(s?.accessed) && isStr(s?.url) && /^https:\/\//.test(s.url))
  )
    errors.push("sources wajib berisi minimal satu sumber {title, publisher, url (https), accessed}");
  if (b.seekCare !== undefined && (!Array.isArray(b.seekCare) || !b.seekCare.every(isStr)))
    errors.push("seekCare harus array string");
  return errors.length ? { ok: false, errors } : { ok: true, draft: b as DraftPayload };
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = validate(body);
  if (!result.ok) {
    return Response.json({ error: "invalid payload", details: result.errors }, { status: 422 });
  }

  const slug = result.draft.title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  // Stub: belum ada penyimpanan. Draf selalu berstatus "draft" dan aiAssisted.
  console.info("[n8n-draft] diterima", { slug, locale: result.draft.locale, topic: result.draft.topic, sources: result.draft.sources.length });

  return Response.json(
    { status: "accepted", slug, locale: result.draft.locale, reviewStatus: "draft", aiAssisted: true, stored: false },
    { status: 202 },
  );
}
