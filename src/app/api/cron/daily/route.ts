import { handleCron } from "@/lib/engine-http/cron";
import { planToday } from "@/engine/worker";

/** Cron harian 06:00 WIB: CEO menyusun rencana hari ini lalu worker mulai bekerja. */
export const maxDuration = 300;

export async function GET(req: Request) {
  return handleCron(req, async () => {
    const { task, created } = await planToday("cron");
    return { planTask: task.id, created };
  });
}
export const POST = GET;
