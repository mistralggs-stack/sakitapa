import { generateJson } from "../llm";
import { ArticleDraft, type Outline, type ResearchPackage } from "../types";

/** Content Writer (AI, 1 panggilan): artikel Bahasa Indonesia yang hanya bersandar pada kutipan riset. */
export function writerMessages(research: ResearchPackage, plan: Outline, issues?: string[]) {
  const sources = research.sources.map((s) => `[${s.id}] ${s.title} — ${s.publisher}\n${s.excerpt}`).join("\n\n");
  const system = [
    "Kamu penulis kesehatan untuk situs informasi umum berbahasa Indonesia (SakitApa.com).",
    "ATURAN KERAS:",
    "1. Hanya tulis fakta yang didukung KUTIPAN SUMBER di bawah. Setiap bagian wajib mencantumkan sourceIds yang dipakai.",
    "2. Jangan menyebut dosis, jumlah mg/ml, merek obat, atau resep. Jangan menjanjikan kesembuhan. Jangan mendiagnosis pembaca.",
    "3. Bahasa awam, ramah, kalimat pendek. Gunakan istilah Indonesia yang umum; istilah medis dijelaskan.",
    "4. Bagian 'Kapan harus ke dokter' dan daftar seekCare wajib berisi tanda bahaya yang jelas dari sumber.",
    "5. Ini informasi umum, bukan pengganti dokter. Jangan menambahkan klaim di luar sumber.",
    "Ringkasan (summary) maksimal 300 karakter. Balas HANYA JSON: {title, summary, sections:[{heading, paragraphs:[...], sourceIds:[\"S1\"]}], seekCare:[...], faq:[{q,a}]}.",
  ].join("\n");
  const user = [
    `Kata kunci target: ${plan.targetKeyword}`,
    `Judul kerja: ${plan.workingTitle}`,
    `Niat pencarian: ${plan.intent}`,
    `Kerangka (urutan heading): ${plan.headings.join(" | ")}`,
    `Panjang: ${plan.wordTarget[0]}–${plan.wordTarget[1]} kata. FAQ 3–5 pertanyaan.`,
    issues?.length ? `PERBAIKI MASALAH DARI PEMERIKSA FAKTA:\n- ${issues.join("\n- ")}` : "",
    "SUMBER:",
    sources,
  ].filter(Boolean).join("\n\n");
  return [{ role: "system" as const, content: system }, { role: "user" as const, content: user }];
}

export async function writeArticle(args: { research: ResearchPackage; plan: Outline; model: string; taskId: string; issues?: string[] }) {
  return generateJson({
    model: args.model,
    messages: writerMessages(args.research, args.plan, args.issues),
    schema: ArticleDraft,
    schemaName: "article_draft",
    maxOutputTokens: 7000,
    taskId: args.taskId,
  });
}
