import { isAdminAuthorized } from "@/lib/auth";
import { getArticle } from "@/engine/articles";

/** Pratinjau sampul untuk peninjau (draf juga), dilindungi Basic Auth admin. */
export async function GET(req: Request, ctx: RouteContext<"/admin/image/[id]">) {
  if (!isAdminAuthorized(req.headers.get("authorization"))) return new Response("unauthorized", { status: 401 });
  const a = await getArticle((await ctx.params).id);
  if (!a?.image?.svg) return new Response("Not found", { status: 404 });
  return new Response(a.image.svg, { headers: { "content-type": "image/svg+xml", "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });
}
