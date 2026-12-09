/** Utilitas waktu Asia/Jakarta (WIB, UTC+7, tanpa DST). */
export const TZ = "Asia/Jakarta";

/** Tanggal lokal Jakarta dalam format YYYY-MM-DD. */
export function jakartaDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Awal hari Jakarta (sebagai Date UTC). */
export function jakartaDayStart(d = new Date()) {
  return new Date(`${jakartaDate(d)}T00:00:00+07:00`);
}

/** Awal bulan Jakarta. */
export function jakartaMonthStart(d = new Date()) {
  return new Date(`${jakartaDate(d).slice(0, 7)}-01T00:00:00+07:00`);
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
