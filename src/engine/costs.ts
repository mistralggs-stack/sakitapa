import { n, query } from "@/lib/db";
import { getSettings } from "./settings";
import { jakartaDayStart, jakartaMonthStart } from "./time";

/** Cost Controller: catat & batasi biaya AI. */
export class BudgetExceededError extends Error {
  constructor(message: string, readonly scope: "daily" | "monthly" | "disabled") {
    super(message);
  }
}

/** Harga per 1 juta token (USD) untuk estimasi bila gateway tidak mengirim biaya. */
export const PRICES: Record<string, { in: number; out: number }> = {
  "openai/gpt-5.4-mini": { in: 0.75, out: 4.5 },
  "openai/gpt-5.4-nano": { in: 0.2, out: 1.25 },
  "openai/gpt-5-mini": { in: 0.25, out: 2 },
  "google/gemini-3.5-flash-lite": { in: 0.1, out: 0.4 },
  "anthropic/claude-haiku-5-5": { in: 1, out: 5 },
  mock: { in: 0, out: 0 },
};
const FALLBACK_PRICE = { in: 3, out: 15 }; // konservatif: anggap mahal bila model tak dikenal

export function estimateUsd(model: string, inputTokens: number, outputTokens: number) {
  const p = PRICES[model] ?? FALLBACK_PRICE;
  return (inputTokens * p.in + outputTokens * p.out) / 1_000_000;
}

export async function aiSpend(now = new Date()) {
  const [r] = await query<{ day: unknown; month: unknown }>(
    `select coalesce(sum(usd) filter (where at >= $1), 0) as day, coalesce(sum(usd) filter (where at >= $2), 0) as month
     from costs where kind = 'ai'`,
    [jakartaDayStart(now).toISOString(), jakartaMonthStart(now).toISOString()],
  );
  return { day: n(r?.day), month: n(r?.month) };
}

/** Tolak panggilan AI bila AI dimatikan atau estimasi biaya melewati sisa anggaran. */
export async function assertAiBudget(estimatedUsd: number) {
  const s = await getSettings();
  if (!s["ai.enabled"]) throw new BudgetExceededError("AI belum diizinkan founder (ai.enabled=false).", "disabled");
  const spend = await aiSpend();
  if (spend.day + estimatedUsd > s["limits.dailyAiUsd"])
    throw new BudgetExceededError(`Batas AI harian $${s["limits.dailyAiUsd"]} akan terlampaui (terpakai $${spend.day.toFixed(4)}).`, "daily");
  if (spend.month + estimatedUsd > s["limits.monthlyAiUsd"])
    throw new BudgetExceededError(`Batas AI bulanan $${s["limits.monthlyAiUsd"]} akan terlampaui (terpakai $${spend.month.toFixed(4)}).`, "monthly");
  return spend;
}

export async function recordCost(c: {
  taskId?: string | null; kind: "ai" | "hosting" | "service"; provider?: string; model?: string;
  inputTokens?: number; outputTokens?: number; usd: number; estimated: boolean; note?: string;
}) {
  await query(
    `insert into costs (task_id, kind, provider, model, input_tokens, output_tokens, usd, estimated, note)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [c.taskId ?? null, c.kind, c.provider ?? null, c.model ?? null, c.inputTokens ?? null, c.outputTokens ?? null, c.usd, c.estimated, c.note ?? null],
  );
  if (c.taskId) await query(`update tasks set cost_usd = cost_usd + $2 where id = $1`, [c.taskId, c.usd]);
}
