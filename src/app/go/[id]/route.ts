import { affiliates, isAllowedAffiliate } from "@/content/affiliates";
import { query } from "@/lib/db";

/**
 * Tautan keluar afiliasi: /go/<id>. Hanya partner yang lolos filter kepatuhan.
 * Mencatat jumlah klik per hari (tanpa IP, cookie, atau data pribadi) lalu redirect.
 */
export async function GET(_req: Request, ctx: RouteContext<"/go/[id]">) {
  const { id } = await ctx.params;
  const a = affiliates.find((x) => x.id === id);
  if (!a || !isAllowedAffiliate(a)) return new Response("Not found", { status: 404 });
  try {
    await query(
      `insert into affiliate_clicks (date, affiliate_id, clicks) values ((now() at time zone 'Asia/Jakarta')::date, $1, 1)
       on conflict (date, affiliate_id) do update set clicks = affiliate_clicks.clicks + 1`, [id]);
  } catch (e) {
    console.error("[go] gagal mencatat klik", e);
  }
  return new Response(null, { status: 302, headers: { location: a.url, "x-robots-tag": "noindex", "cache-control": "no-store" } });
}
