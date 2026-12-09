/**
 * Konfigurasi monetisasi. Semua MATI sampai founder mengisi env dan menyetujui.
 * - Iklan: butuh NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-...) DAN placement enabled di bawah.
 * - Kategori sensitif (obat & suplemen, penurunan berat badan, kosmetik, seksual) WAJIB diblokir di dashboard AdSense.
 * - Iklan tidak pernah tampil di artikel berisiko tinggi atau di alat yang menerima input kesehatan.
 */
export type Placement = "home" | "toolsIndex" | "articleBottom";

export const adPlacements: Record<Placement, { enabled: boolean; slot?: string }> = {
  home: { enabled: false },
  toolsIndex: { enabled: false },
  articleBottom: { enabled: false },
};

export const adsenseClient = () => {
  const c = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
  return /^ca-pub-\d{10,20}$/.test(c) ? c : null;
};

export function adEnabled(p: Placement) {
  return Boolean(adsenseClient() && adPlacements[p].enabled && adPlacements[p].slot);
}
