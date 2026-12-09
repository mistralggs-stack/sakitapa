import { query } from "@/lib/db";

/** Sampul SVG artikel yang SUDAH terbit (draf tidak pernah disajikan publik). */
export async function GET(_req: Request, ctx: RouteContext<"/media/articles/[slug]">) {
  const { slug } = await ctx.params;
  const clean = slug.replace(/\.svg$/, "");
  try {
    const [a] = await query<{ image: { svg: string } | null }>(`select image from articles where slug=$1 and locale='id' and status='published'`, [clean]);
    if (!a?.image?.svg) return new Response("Not found", { status: 404 });
    return new Response(a.image.svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
