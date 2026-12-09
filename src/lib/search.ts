export const normalizeSearch = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
export const toHaystack = (...parts: string[]) => normalizeSearch(parts.join(" "));
