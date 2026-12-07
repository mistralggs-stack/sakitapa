import { timingSafeEqual } from "node:crypto";

/** Bandingkan dua string tanpa membocorkan info lewat waktu eksekusi. */
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Cek header HTTP Basic Auth untuk area /admin.
 * Kredensial dari env ADMIN_USER (default "admin") dan ADMIN_PASSWORD.
 * Bila ADMIN_PASSWORD kosong, admin selalu ditolak.
 */
export function isAdminAuthorized(authorization: string | null) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const user = process.env.ADMIN_USER || "admin";
  const expected = `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
  return safeEqual(authorization ?? "", expected);
}
