/** Status integrasi eksternal: hanya melihat apakah env tersedia (nilai tidak pernah ditampilkan). */
export type Integration = { key: string; name: string; envs: string[]; anyOf?: boolean; missing: string[]; ok: boolean; note?: string };

const DEFS: Omit<Integration, "missing" | "ok">[] = [
  { key: "db", name: "Database Postgres", envs: ["DATABASE_URL"] },
  { key: "cron", name: "Cron / jadwal harian", envs: ["CRON_SECRET"] },
  { key: "ai", name: "AI (Vercel AI Gateway / OpenAI)", envs: ["AI_GATEWAY_API_KEY", "VERCEL_OIDC_TOKEN", "OPENAI_API_KEY"], anyOf: true, note: "Di Vercel, token OIDC tersedia otomatis saat runtime." },
  { key: "telegram", name: "Telegram bot laporan", envs: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"] },
  { key: "telegram_cmd", name: "Perintah Telegram (/stop dll.)", envs: ["TELEGRAM_WEBHOOK_SECRET"] },
  { key: "ga4", name: "Google Analytics 4", envs: ["GOOGLE_SERVICE_ACCOUNT_JSON", "GA4_PROPERTY_ID"] },
  { key: "gsc", name: "Google Search Console", envs: ["GOOGLE_SERVICE_ACCOUNT_JSON", "GSC_SITE_URL"] },
  { key: "adsense", name: "Google AdSense (pendapatan)", envs: ["ADSENSE_CLIENT_ID", "ADSENSE_CLIENT_SECRET", "ADSENSE_REFRESH_TOKEN", "ADSENSE_ACCOUNT_ID"] },
];

export function integrations(): Integration[] {
  return DEFS.map((d) => {
    const present = d.envs.filter((e) => Boolean(process.env[e]));
    // Di Vercel, OIDC tersedia lewat header saat runtime walau env kosong.
    const vercelOidc = d.key === "ai" && Boolean(process.env.VERCEL);
    const ok = d.anyOf ? present.length > 0 || vercelOidc : present.length === d.envs.length;
    const local = d.key === "db" && !process.env.VERCEL; // lokal pakai PGlite
    return { ...d, ok: ok || local, missing: ok || local ? [] : d.anyOf ? [d.envs.join(" atau ")] : d.envs.filter((e) => !process.env[e]) };
  });
}
