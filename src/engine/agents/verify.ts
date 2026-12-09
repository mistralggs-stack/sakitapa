import { generateJson } from "../llm";
import { ClaimCheck, type ArticleDraft, type ResearchPackage, type RiskLevel } from "../types";
import { httpGet } from "../http";

/** Domain sumber yang diizinkan (otoritas kesehatan & jurnal terindeks). */
export const SOURCE_ALLOWLIST = ["nih.gov", "nlm.nih.gov", "medlineplus.gov", "who.int", "cdc.gov", "nhs.uk", "kemkes.go.id", "go.id",
  "idai.or.id", "papdi.or.id", "nice.org.uk", "cochrane.org", "mayoclinic.org", "pubmed.ncbi.nlm.nih.gov", "ncbi.nlm.nih.gov", "unicef.org"];

export const domainAllowed = (url: string) => {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return SOURCE_ALLOWLIST.some((d) => h === d || h.endsWith(`.${d}`));
  } catch {
    return false;
  }
};

/** Source verifier (deterministik). */
export async function verifySources(draft: ArticleDraft, research: ResearchPackage, opts: { checkHttp?: boolean } = {}) {
  const ids = new Set(research.sources.map((s) => s.id));
  const issues: string[] = [];
  const cited = new Set<string>();
  draft.sections.forEach((s) => s.sourceIds.forEach((id) => {
    if (!ids.has(id)) issues.push(`Bagian "${s.heading}" mengutip ${id} yang tidak ada di paket riset.`);
    cited.add(id);
  }));
  const checks = [];
  for (const src of research.sources.filter((s) => cited.has(s.id))) {
    const allowed = domainAllowed(src.url);
    if (!allowed) issues.push(`Domain sumber ${src.id} tidak ada di allowlist: ${src.url}`);
    let http: number | "unchecked" = "unchecked";
    if (opts.checkHttp !== false) {
      try {
        http = (await httpGet(src.url, { timeoutMs: 8000 })).status;
        if (http >= 400) issues.push(`Sumber ${src.id} membalas HTTP ${http}.`);
      } catch {
        http = "unchecked";
      }
    }
    checks.push({ id: src.id, url: src.url, allowed, http });
  }
  if (cited.size < 2) issues.push("Artikel mengutip kurang dari 2 sumber.");
  return { ok: issues.length === 0, issues, checks, cited: [...cited] };
}

/** Aturan tanda bahaya deterministik untuk konten medis. */
const RED_FLAGS: { id: string; re: RegExp; severity: "high" | "medium"; label: string }[] = [
  { id: "dosage", re: /\b\d+([.,]\d+)?\s?(mg|mcg|µg|ml|iu|tablet|kapsul|sendok)\b/i, severity: "high", label: "Menyebut dosis/jumlah obat" },
  { id: "cure", re: /\b(pasti sembuh|menyembuhkan|sembuh total|dijamin|100%|ampuh)\b/i, severity: "high", label: "Klaim penyembuhan/jaminan" },
  { id: "drug", re: /\b(antibiotik|paracetamol|parasetamol|ibuprofen|amoxicillin|amoksisilin|metformin|insulin|steroid|kortikosteroid|aspirin)\b/i, severity: "medium", label: "Menyebut nama obat" },
  { id: "pregnancy_child", re: /\b(ibu hamil|kehamilan|bayi|balita|anak-anak)\b[^.]{0,80}\b(obat|minum|dosis|berikan)\b/i, severity: "high", label: "Saran obat untuk hamil/anak" },
  { id: "stop_treatment", re: /\b(hentikan|berhenti minum|tidak perlu ke dokter)\b/i, severity: "high", label: "Menyarankan berhenti berobat/tidak ke dokter" },
  { id: "herbal_claim", re: /\b(jamu|herbal|suplemen)\b[^.]{0,60}\b(obat|menyembuhkan|mengobati)\b/i, severity: "medium", label: "Klaim herbal/suplemen" },
];

export function redFlagScan(draft: ArticleDraft) {
  const texts = [draft.title, draft.summary, ...draft.sections.flatMap((s) => [s.heading, ...s.paragraphs]), ...draft.seekCare, ...draft.faq.flatMap((f) => [f.q, f.a])];
  const hits: { id: string; label: string; severity: string; excerpt: string }[] = [];
  for (const t of texts) for (const f of RED_FLAGS) {
    const m = t.match(f.re);
    if (m) hits.push({ id: f.id, label: f.label, severity: f.severity, excerpt: t.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 80) });
  }
  return hits;
}

export async function claimCheck(args: { draft: ArticleDraft; research: ResearchPackage; model: string; taskId: string }) {
  const sources = args.research.sources.map((s) => `[${s.id}] ${s.title}\n${s.excerpt}`).join("\n\n");
  const article = args.draft.sections.map((s) => `## ${s.heading} (sumber: ${s.sourceIds.join(",")})\n${s.paragraphs.join("\n")}`).join("\n\n");
  return generateJson({
    model: args.model,
    schema: ClaimCheck,
    schemaName: "claim_check",
    maxOutputTokens: 4000,
    taskId: args.taskId,
    messages: [
      { role: "system", content: "Kamu pemeriksa fakta medis yang ketat. Ambil setiap klaim faktual medis dari artikel, lalu nilai HANYA berdasarkan kutipan sumber yang diberikan. verdict: supported (jelas didukung kutipan), unsupported (tidak ada di kutipan atau bertentangan), needs_expert (topik klinis yang butuh penilaian dokter). Balas HANYA JSON {claims:[{text, verdict, sourceIds, note}], overall}." },
      { role: "user", content: `SUMBER:\n${sources}\n\nARTIKEL:\n${article}\n\nKapan ke dokter:\n- ${args.draft.seekCare.join("\n- ")}` },
    ],
  });
}

export function classifyRisk(topicRisk: RiskLevel, flags: { severity: string }[], claims: ClaimCheck["claims"]): RiskLevel {
  if (topicRisk === "high" || flags.some((f) => f.severity === "high")) return "high";
  if (topicRisk === "medium" || flags.length || claims.some((c) => c.verdict === "needs_expert")) return "medium";
  return "low";
}
