/** Visual Designer (tanpa biaya AI): sampul SVG bermerek, ringan, dan bisa diaudit. */
const PALETTE: Record<string, [string, string]> = {
  pernapasan: ["#0ea5e9", "#e0f2fe"], pencernaan: ["#f59e0b", "#fef3c7"], jantung: ["#e11d48", "#ffe4e6"], metabolik: ["#7c3aed", "#ede9fe"],
  kulit: ["#db2777", "#fce7f3"], saraf: ["#4f46e5", "#e0e7ff"], anak: ["#16a34a", "#dcfce7"], wanita: ["#c026d3", "#fae8ff"],
  gizi: ["#ea580c", "#ffedd5"], infeksi: ["#0d9488", "#ccfbf1"], mental: ["#2563eb", "#dbeafe"],
};
const DEFAULT: [string, string] = ["#0f766e", "#ccfbf1"];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

export function wrap(text: string, maxChars: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

export function coverSvg(title: string, cluster: string | null) {
  const key = (cluster ?? "").toLowerCase();
  const [fg, bg] = Object.entries(PALETTE).find(([k]) => key.includes(k))?.[1] ?? DEFAULT;
  const lines = wrap(title, 26, 3);
  const W = 1200, H = 630;
  const text = lines.map((l, i) => `<text x="80" y="${250 + i * 78}" font-size="64" font-weight="700" fill="#0f172a">${esc(l)}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Arial, sans-serif">`
    + `<rect width="${W}" height="${H}" fill="${bg}"/>`
    + `<circle cx="1050" cy="120" r="220" fill="${fg}" opacity="0.15"/><circle cx="1120" cy="560" r="140" fill="${fg}" opacity="0.12"/>`
    + `<rect x="80" y="110" width="${Math.max(140, (cluster ?? "Kesehatan").length * 18 + 40)}" height="48" rx="24" fill="${fg}"/>`
    + `<text x="100" y="143" font-size="26" font-weight="600" fill="#ffffff">${esc(cluster ?? "Kesehatan")}</text>`
    + text
    + `<text x="80" y="560" font-size="34" font-weight="800" fill="${fg}">SakitApa</text>`
    + `<text x="270" y="560" font-size="24" fill="#334155">Informasi kesehatan umum · bukan pengganti dokter</text>`
    + `</svg>`;
  return { svg, alt: `Ilustrasi sampul artikel: ${title}`, width: W, height: H };
}
