/** HTTP kecil untuk agen: timeout, User-Agent jujur, tanpa melempar untuk status non-2xx. */
export const USER_AGENT = "SakitApaEngine/1.0 (+https://sakitapa.com; health-info research bot)";

export async function httpGet(url: string, opts: { timeoutMs?: number; accept?: string; headers?: Record<string, string> } = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: opts.accept ?? "*/*", ...opts.headers },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
    redirect: "follow",
  });
  return { status: res.status, ok: res.ok, text: await res.text(), url: res.url };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
export function decodeEntities(s: string) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z0-9]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function stripHtml(s: string) {
  return decodeEntities(
    s.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ").trim();
}
