import { safeEqual } from "@/lib/auth";
import { StorageNotConfiguredError, createDraft } from "@/lib/drafts/store";
import { validateDraft } from "@/lib/drafts/validate";

/**
 * Webhook untuk menerima DRAF artikel dari n8n.
 *
 * POST /api/webhooks/n8n/draft
 * Header: Authorization: Bearer <N8N_WEBHOOK_SECRET>
 *
 * Endpoint ini TIDAK menerbitkan artikel. Draf disimpan dengan status
 * "pending" dan aiAssisted=true, lalu ditinjau manusia di /admin/drafts.
 * Kirim satu request per bahasa; pakai translationKey yang sama untuk id & en.
 */

const MAX_BYTES = 200_000;

function authorized(req: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BYTES) {
    return Response.json({ error: "payload too large" }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  const result = validateDraft(body);
  if (!result.ok) {
    return Response.json({ error: "invalid payload", details: result.errors }, { status: 422 });
  }

  try {
    const draft = await createDraft(result.draft);
    return Response.json(
      { status: "stored", id: draft.id, slug: draft.slug, locale: draft.locale, reviewStatus: draft.status, aiAssisted: true },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof StorageNotConfiguredError) {
      return Response.json({ error: "storage not configured", details: [err.message] }, { status: 503 });
    }
    console.error("[n8n-draft] gagal menyimpan", err);
    return Response.json({ error: "storage error" }, { status: 500 });
  }
}
