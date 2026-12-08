import { ResearchPackage, type ResearchSource, type Seed } from "../types";
import { decodeEntities, httpGet, stripHtml } from "../http";
import { jakartaDate } from "../time";

/**
 * Medical Research Agent (tanpa AI). Mengumpulkan sumber primer tepercaya:
 * - MedlinePlus Health Topics (NIH/NLM) lewat web service resmi.
 * - PubMed (NCBI E-utilities): tinjauan sistematis/pedoman terbaru + abstrak.
 * - Tautan otoritas (mis. Kemenkes/WHO) dari seed, bila ada dan bisa diambil.
 */
const MIN_EXCERPT = 200;

export async function medlinePlus(term: string, max = 2): Promise<Omit<ResearchSource, "id">[]> {
  const url = `https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&term=${encodeURIComponent(term)}&retmax=${max}`;
  const r = await httpGet(url, { accept: "application/xml" });
  if (!r.ok) throw new Error(`MedlinePlus ${r.status}`);
  const out: Omit<ResearchSource, "id">[] = [];
  for (const doc of r.text.matchAll(/<document[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const field = (name: string) => {
      const m = doc[2].match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`));
      return m ? stripHtml(decodeEntities(m[1])) : "";
    };
    const title = field("title");
    const summary = field("FullSummary");
    if (!title || !summary) continue;
    out.push({ title, publisher: "MedlinePlus (U.S. National Library of Medicine)", url: doc[1], kind: "medlineplus", excerpt: summary.slice(0, 4000), accessed: jakartaDate() });
  }
  return out;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function pubmed(term: string, max = 2): Promise<Omit<ResearchSource, "id">[]> {
  const base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
  // Utamakan topik di JUDUL (lebih relevan), baru jatuh ke pencarian bebas bila kosong.
  const filters = `AND (systematic[sb] OR guideline[pt]) AND english[lang] AND ("last 10 years"[dp])`;
  let ids: string[] = [];
  for (const q of [`(${term}[ti]) ${filters}`, `(${term}) ${filters}`]) {
    const s = await httpGet(`${base}/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=${max}&term=${encodeURIComponent(q)}&tool=sakitapa`);
    if (!s.ok) throw new Error(`PubMed esearch ${s.status}`);
    ids = JSON.parse(s.text)?.esearchresult?.idlist ?? [];
    if (ids.length) break;
    await pause(400);
  }
  if (!ids.length) return [];
  // NCBI tanpa API key: maks 3 permintaan/detik. Beri jeda agar tidak kena 429.
  await pause(400);
  const sum = await httpGet(`${base}/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(",")}&tool=sakitapa`);
  await pause(400);
  const abs = await httpGet(`${base}/efetch.fcgi?db=pubmed&rettype=abstract&retmode=xml&id=${ids.join(",")}&tool=sakitapa`);
  const result = sum.ok ? JSON.parse(sum.text)?.result ?? {} : {};
  const abstracts = new Map<string, string>();
  if (abs.ok) {
    for (const art of abs.text.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/g)) {
      const pmid = art[1].match(/<PMID[^>]*>(\d+)<\/PMID>/)?.[1];
      const text = [...art[1].matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map((m) => stripHtml(m[1])).join(" ");
      if (pmid) abstracts.set(pmid, text);
    }
  }
  return ids.map((id) => {
    const r = result[id] ?? {};
    const year = parseInt(String(r.pubdate ?? "").slice(0, 4), 10);
    return {
      title: stripHtml(String(r.title ?? `PubMed ${id}`)),
      publisher: `${r.fulljournalname ?? r.source ?? "PubMed"} (PubMed ${id})`,
      url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
      kind: "pubmed" as const,
      excerpt: (abstracts.get(id) ?? "").slice(0, 3000),
      year: Number.isFinite(year) ? year : undefined,
      accessed: jakartaDate(),
    };
  });
}

async function authority(link: { title: string; publisher: string; url: string }): Promise<Omit<ResearchSource, "id">> {
  let excerpt = "";
  try {
    const r = await httpGet(link.url, { accept: "text/html" });
    if (r.ok) {
      const main = r.text.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? r.text.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? r.text;
      excerpt = stripHtml(main).slice(0, 3000);
    }
  } catch {
    // tidak fatal
  }
  return { ...link, kind: "authority", excerpt, accessed: jakartaDate() };
}

export async function gatherResearch(seed: Pick<Seed, "slug" | "medlineplusQuery" | "keyword"> & { authorityLinks?: Seed["authorityLinks"] }) {
  const notes: string[] = [];
  const collected: Omit<ResearchSource, "id">[] = [];
  const attempt = async (label: string, fn: () => Promise<Omit<ResearchSource, "id">[]>) => {
    try {
      const got = await fn();
      collected.push(...got);
      notes.push(`${label}: ${got.length} sumber`);
    } catch (e) {
      notes.push(`${label}: gagal (${e instanceof Error ? e.message : e})`);
    }
  };
  await attempt("MedlinePlus", () => medlinePlus(seed.medlineplusQuery));
  await attempt("PubMed", () => pubmed(seed.medlineplusQuery));
  for (const link of seed.authorityLinks ?? []) await attempt(`Otoritas ${link.publisher}`, async () => [await authority(link)]);

  const seen = new Set<string>();
  const usable = collected.filter((s) => s.excerpt.length >= MIN_EXCERPT && !seen.has(s.url) && seen.add(s.url));
  const pkg = ResearchPackage.parse({
    topicSlug: seed.slug,
    query: seed.medlineplusQuery,
    sources: usable.map((s, i) => ({ ...s, id: `S${i + 1}` })),
    notes,
    gatheredAt: new Date().toISOString(),
  });
  return pkg;
}
