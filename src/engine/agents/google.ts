import { createSign } from "node:crypto";
import { query } from "@/lib/db";
import { addDays, jakartaDate } from "../time";

/**
 * Adapter Google (tanpa dependensi googleapis):
 * - GA4 Data API & Search Console API dengan service account (JWT RS256).
 * - AdSense Management API dengan OAuth refresh token founder.
 * Tanpa kredensial -> status "blocked_by_credentials". Tidak pernah mengarang angka.
 */
export type Blocked = { status: "blocked_by_credentials"; missing: string[] };

export function missingEnv(keys: string[]) {
  return keys.filter((k) => !process.env[k]);
}

async function serviceAccountToken(scopes: string[]) {
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!) as { client_email: string; private_key: string; token_uri?: string };
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: sa.client_email, scope: scopes.join(" "), aud: sa.token_uri ?? "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const sig = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const res = await fetch(sa.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
  });
  const body = (await res.json()) as { access_token?: string; error_description?: string };
  if (!body.access_token) throw new Error(`Token Google gagal: ${body.error_description ?? res.status}`);
  return body.access_token;
}

async function saveMetric(date: string, source: string, metric: string, value: number, dimension = "") {
  await query(
    `insert into metrics_daily (date, source, metric, dimension, value) values ($1,$2,$3,$4,$5)
     on conflict (date, source, metric, dimension) do update set value = excluded.value, fetched_at = now()`,
    [date, source, metric, dimension, value],
  );
}

export async function syncGa4(date = addDays(jakartaDate(), -1)): Promise<Blocked | { status: "ok"; date: string; rows: number }> {
  const missing = missingEnv(["GOOGLE_SERVICE_ACCOUNT_JSON", "GA4_PROPERTY_ID"]);
  if (missing.length) return { status: "blocked_by_credentials", missing };
  const token = await serviceAccountToken(["https://www.googleapis.com/auth/analytics.readonly"]);
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${process.env.GA4_PROPERTY_ID}:runReport`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: date, endDate: date }],
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }],
    }),
  });
  const body = (await res.json()) as { rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[]; error?: { message: string } };
  if (!res.ok) throw new Error(`GA4 ${res.status}: ${body.error?.message}`);
  const totals = { activeUsers: 0, sessions: 0, screenPageViews: 0 };
  for (const r of body.rows ?? []) {
    const ch = r.dimensionValues[0].value;
    const [u, s, v] = r.metricValues.map((m) => Number(m.value));
    totals.activeUsers += u; totals.sessions += s; totals.screenPageViews += v;
    await saveMetric(date, "ga4", "sessions", s, ch);
    await saveMetric(date, "ga4", "activeUsers", u, ch);
  }
  // Catatan: activeUsers lintas channel bisa tumpang tindih; total dipakai sebagai perkiraan pengunjung.
  for (const [k, v] of Object.entries(totals)) await saveMetric(date, "ga4", k, v);
  return { status: "ok", date, rows: body.rows?.length ?? 0 };
}

export async function syncSearchConsole(date = addDays(jakartaDate(), -3)): Promise<Blocked | { status: "ok"; date: string }> {
  const missing = missingEnv(["GOOGLE_SERVICE_ACCOUNT_JSON", "GSC_SITE_URL"]);
  if (missing.length) return { status: "blocked_by_credentials", missing };
  const token = await serviceAccountToken(["https://www.googleapis.com/auth/webmasters.readonly"]);
  const site = encodeURIComponent(process.env.GSC_SITE_URL!);
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ startDate: date, endDate: date, dataState: "final" }),
  });
  const body = (await res.json()) as { rows?: { clicks: number; impressions: number; ctr: number; position: number }[]; error?: { message: string } };
  if (!res.ok) throw new Error(`Search Console ${res.status}: ${body.error?.message}`);
  const r = body.rows?.[0] ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  await saveMetric(date, "gsc", "clicks", r.clicks);
  await saveMetric(date, "gsc", "impressions", r.impressions);
  await saveMetric(date, "gsc", "ctr", r.ctr);
  await saveMetric(date, "gsc", "position", r.position);
  return { status: "ok", date };
}

export async function syncAdsense(date = addDays(jakartaDate(), -1)): Promise<Blocked | { status: "ok"; date: string; amount: number }> {
  const missing = missingEnv(["ADSENSE_CLIENT_ID", "ADSENSE_CLIENT_SECRET", "ADSENSE_REFRESH_TOKEN", "ADSENSE_ACCOUNT_ID"]);
  if (missing.length) return { status: "blocked_by_credentials", missing };
  const tok = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: process.env.ADSENSE_CLIENT_ID!, client_secret: process.env.ADSENSE_CLIENT_SECRET!, refresh_token: process.env.ADSENSE_REFRESH_TOKEN! }),
  }).then((r) => r.json() as Promise<{ access_token?: string; error?: string }>);
  if (!tok.access_token) throw new Error(`Token AdSense gagal: ${tok.error}`);
  const [y, m, d] = date.split("-").map(Number);
  const params = new URLSearchParams({ dateRange: "CUSTOM", "startDate.year": String(y), "startDate.month": String(m), "startDate.day": String(d),
    "endDate.year": String(y), "endDate.month": String(m), "endDate.day": String(d), metrics: "ESTIMATED_EARNINGS", currencyCode: "IDR" });
  const res = await fetch(`https://adsense.googleapis.com/v2/accounts/${process.env.ADSENSE_ACCOUNT_ID}/reports:generate?${params}`, {
    headers: { authorization: `Bearer ${tok.access_token}` },
  });
  const body = (await res.json()) as { totals?: { cells?: { value?: string }[] }; error?: { message: string } };
  if (!res.ok) throw new Error(`AdSense ${res.status}: ${body.error?.message}`);
  const amount = Number(body.totals?.cells?.[0]?.value ?? 0);
  await query(
    `insert into revenue (date, source, amount, currency, verified, reference, note) values ($1,'adsense',$2,'IDR',true,'adsense-api','Estimated earnings dari AdSense Management API')
     on conflict (date, source, reference) do update set amount = excluded.amount`,
    [date, amount],
  );
  return { status: "ok", date, amount };
}
