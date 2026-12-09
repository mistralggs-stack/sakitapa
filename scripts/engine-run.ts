/**
 * Jalankan mesin dari terminal (lokal PGlite, atau DATABASE_URL bila diisi).
 *   npx tsx scripts/engine-run.ts status | plan | tick | report | topic <slug>
 */
import { query } from "@/lib/db";
import { planToday, runWorker } from "@/engine/worker";
import { queueCounts } from "@/engine/queue";
import { aiSpend } from "@/engine/costs";
import { dailyReport } from "@/engine/agents/report";
import { startPipeline } from "@/engine/pipeline";
import { discover } from "@/engine/agents/trends";

async function main() {
  const [cmd = "status", arg] = process.argv.slice(2);
  if (cmd === "plan") console.log(await planToday("cli"));
  if (cmd === "plan" || cmd === "tick") console.log(JSON.stringify(await runWorker({ deadlineMs: 280_000, workerId: "cli" }), null, 2));
  if (cmd === "report") console.log((await dailyReport({ force: true })) as unknown);
  if (cmd === "topic") {
    await discover();
    const [t] = await query<{ id: string }>(`select id from topics where slug=$1`, [arg]);
    if (!t) throw new Error(`topik ${arg} tidak ada`);
    console.log(await startPipeline(t.id, "cli"));
  }
  console.log({ queue: await queueCounts(), aiSpendUsd: await aiSpend() });
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
