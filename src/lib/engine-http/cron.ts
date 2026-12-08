import { after } from "next/server";
import { safeEqual } from "@/lib/auth";
import { DatabaseNotConfiguredError } from "@/lib/db";
import { getSetting } from "@/engine/settings";
import { runWorker, type WorkerResult } from "@/engine/worker";

export const MAX_CHAIN = 50;

export function cronAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

/** Jalankan worker; bila masih ada tugas, picu tick berikutnya (rantai, maks MAX_CHAIN). */
export async function workAndChain(req: Request, depth: number): Promise<WorkerResult> {
  const result = await runWorker({ deadlineMs: 240_000 });
  if (result.moreRunnable && depth < MAX_CHAIN && !(await getSetting("engine.paused"))) {
    const url = new URL("/api/cron/tick", req.url);
    await fetch(url, {
      headers: {
        authorization: `Bearer ${process.env.CRON_SECRET}`, "x-chain-depth": String(depth + 1),
        // Deployment Protection Vercel: lewati dengan secret otomatis bila diaktifkan.
        ...(process.env.VERCEL_AUTOMATION_BYPASS_SECRET ? { "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET } : {}),
      },
      signal: AbortSignal.timeout(15_000),
    }).catch((e) => console.error("[engine] chain gagal", e));
  }
  return result;
}

/** Respons standar: kerja di latar (after) kecuali ?sync=1. */
export async function handleCron(req: Request, before?: () => Promise<unknown>) {
  if (!cronAuthorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const depth = Math.max(0, Number(req.headers.get("x-chain-depth") ?? 0) || 0);
  try {
    const pre = before ? await before() : null;
    if (new URL(req.url).searchParams.get("sync") === "1") {
      return Response.json({ pre, worker: await workAndChain(req, depth) });
    }
    after(() => workAndChain(req, depth).then(() => undefined).catch((e) => console.error("[engine] worker error", e)));
    return Response.json({ accepted: true, depth, pre }, { status: 202 });
  } catch (e) {
    if (e instanceof DatabaseNotConfiguredError) return Response.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
