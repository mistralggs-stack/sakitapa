import { handleCron } from "@/lib/engine-http/cron";

/** Tick worker: dipanggil Vercel Cron (cadangan harian), GitHub Actions per jam, dan rantai dirinya sendiri. */
export const maxDuration = 300;

export async function GET(req: Request) {
  return handleCron(req);
}
export const POST = GET;
