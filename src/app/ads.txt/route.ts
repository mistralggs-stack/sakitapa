import { adsenseClient } from "@/lib/monetization/config";

/** ads.txt dibuat dari NEXT_PUBLIC_ADSENSE_CLIENT. Tanpa publisher ID: 404. */
export function GET() {
  const client = adsenseClient();
  if (!client) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${client.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`, { headers: { "content-type": "text/plain" } });
}
