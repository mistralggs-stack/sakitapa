import type { z } from "zod";
import { assertAiBudget, estimateUsd, recordCost } from "./costs";

/**
 * Klien LLM tunggal. Default: Vercel AI Gateway (OpenAI-compatible).
 * Autentikasi: AI_GATEWAY_API_KEY, atau token OIDC Vercel (otomatis di deployment Vercel).
 * OPENAI_API_KEY (bila dipasang) dipakai lebih dulu, langsung ke OpenAI (model tanpa awalan "openai/").
 * ENGINE_LLM=mock untuk tes (tanpa jaringan, biaya 0).
 *
 * Setiap panggilan: cek anggaran dulu (Cost Controller), lalu catat biaya nyata.
 */
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type LlmResult<T> = { data: T; model: string; inputTokens: number; outputTokens: number; usd: number; estimated: boolean };

type MockFn = (args: { model: string; messages: ChatMessage[]; schemaName: string }) => unknown;
let mockFn: MockFn | null = null;
/** Tes: pasang fungsi pengganti LLM. */
export function setMockLlm(fn: MockFn | null) {
  mockFn = fn;
}

async function gatewayAuth(): Promise<{ base: string; key: string; provider: string } | null> {
  // Kunci yang dipasang founder secara eksplisit menang atas token OIDC bawaan Vercel.
  if (process.env.OPENAI_API_KEY) return { base: "https://api.openai.com/v1", key: process.env.OPENAI_API_KEY, provider: "openai" };
  if (process.env.AI_GATEWAY_API_KEY) return { base: "https://ai-gateway.vercel.sh/v1", key: process.env.AI_GATEWAY_API_KEY, provider: "vercel-ai-gateway" };
  try {
    const { getVercelOidcToken } = await import("@vercel/oidc");
    const token = await getVercelOidcToken();
    if (token) return { base: "https://ai-gateway.vercel.sh/v1", key: token, provider: "vercel-ai-gateway" };
  } catch {
    // bukan di Vercel / token tidak tersedia
  }
  if (process.env.VERCEL_OIDC_TOKEN) return { base: "https://ai-gateway.vercel.sh/v1", key: process.env.VERCEL_OIDC_TOKEN, provider: "vercel-ai-gateway" };
  return null;
}

export class LlmNotConfiguredError extends Error {}

export async function llmConfigured() {
  return process.env.ENGINE_LLM === "mock" || (await gatewayAuth()) !== null;
}

/** Perkiraan token kasar: ~4 karakter per token. */
const approxTokens = (s: string) => Math.ceil(s.length / 3.5);

export async function generateJson<T>(opts: {
  model: string;
  messages: ChatMessage[];
  schema: z.ZodType<T>;
  schemaName: string;
  maxOutputTokens?: number;
  taskId?: string | null;
}): Promise<LlmResult<T>> {
  const maxOut = opts.maxOutputTokens ?? 6000;
  const inTok = approxTokens(opts.messages.map((m) => m.content).join("\n"));
  const isMock = process.env.ENGINE_LLM === "mock";
  const model = isMock ? "mock" : opts.model;
  // Cost Controller: tolak sebelum memanggil bila anggaran tidak cukup.
  await assertAiBudget(estimateUsd(model, inTok, maxOut));

  let messages = opts.messages;
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = isMock ? mockCall(model, messages, opts.schemaName) : await httpCall(model, messages, maxOut);
    await recordCost({
      taskId: opts.taskId, kind: "ai", provider: r.provider, model, inputTokens: r.inputTokens, outputTokens: r.outputTokens,
      usd: r.usd ?? estimateUsd(model, r.inputTokens, r.outputTokens), estimated: r.usd === null, note: opts.schemaName,
    });
    let parsed: unknown;
    try {
      parsed = JSON.parse(stripFences(r.text));
    } catch {
      lastErr = "Output bukan JSON valid.";
      messages = [...opts.messages, { role: "assistant", content: r.text.slice(0, 4000) }, { role: "user", content: `${lastErr} Kirim ulang HANYA JSON valid.` }];
      continue;
    }
    const v = opts.schema.safeParse(parsed);
    if (v.success) {
      return { data: v.data, model, inputTokens: r.inputTokens, outputTokens: r.outputTokens, usd: r.usd ?? estimateUsd(model, r.inputTokens, r.outputTokens), estimated: r.usd === null };
    }
    lastErr = v.error.issues.slice(0, 8).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    // Satu kali perbaikan saja (hemat biaya).
    messages = [...opts.messages, { role: "assistant", content: r.text.slice(0, 8000) }, { role: "user", content: `JSON tidak sesuai skema: ${lastErr}. Perbaiki dan kirim ulang HANYA JSON.` }];
    if (attempt === 0) await assertAiBudget(estimateUsd(model, inTok * 2, maxOut));
  }
  throw new Error(`LLM gagal menghasilkan JSON valid (${opts.schemaName}): ${lastErr}`);
}

const stripFences = (s: string) => s.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");

function mockCall(model: string, messages: ChatMessage[], schemaName: string) {
  if (!mockFn) throw new LlmNotConfiguredError("ENGINE_LLM=mock tetapi mock belum dipasang.");
  const out = mockFn({ model, messages, schemaName });
  const text = typeof out === "string" ? out : JSON.stringify(out);
  return { text, inputTokens: approxTokens(messages.map((m) => m.content).join("")), outputTokens: approxTokens(text), usd: 0 as number | null, provider: "mock" };
}

async function httpCall(model: string, messages: ChatMessage[], maxOut: number) {
  const auth = await gatewayAuth();
  if (!auth) throw new LlmNotConfiguredError("Tidak ada kredensial AI (AI Gateway/OIDC/OPENAI_API_KEY).");
  const m = auth.provider === "openai" ? model.replace(/^openai\//, "") : model;
  const res = await fetch(`${auth.base}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${auth.key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: m, messages, response_format: { type: "json_object" }, max_completion_tokens: maxOut,
      // Hemat biaya: model penalaran OpenAI cukup dengan usaha rendah untuk tugas berbasis sumber.
      ...(/(^|\/)gpt-5/.test(m) ? { reasoning_effort: "low" } : {}),
    }),
    signal: AbortSignal.timeout(180_000),
  });
  const body = (await res.json().catch(() => ({}))) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number | string };
    error?: { message?: string };
  };
  // 401/402/403 = akun/kredensial/billing belum siap: tunda tugas (tanpa membakar percobaan), bukan gagal.
  if ([401, 402, 403].includes(res.status)) throw new LlmNotConfiguredError(`AI ${res.status} (${auth.provider}): ${body.error?.message ?? "akses ditolak"}`);
  if (!res.ok) throw new Error(`AI ${res.status}: ${body.error?.message ?? "error"}`);
  const cost = body.usage?.cost;
  return {
    text: body.choices?.[0]?.message?.content ?? "",
    inputTokens: body.usage?.prompt_tokens ?? 0,
    outputTokens: body.usage?.completion_tokens ?? 0,
    usd: cost === undefined || cost === null ? null : Number(cost),
    provider: auth.provider,
  };
}
