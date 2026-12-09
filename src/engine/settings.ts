import { j, query } from "@/lib/db";

/** Pengaturan mesin. Nilai default dipakai bila belum ada di tabel settings. */
export const DEFAULT_SETTINGS = {
  "engine.paused": false,
  "limits.dailyTasks": 60,
  "limits.dailyNewTopics": 3,
  "limits.dailyAiUsd": 0.5,
  "limits.monthlyAiUsd": 5,
  /** Gerbang persetujuan: AI mati sampai founder menyalakannya di /admin/settings. */
  "ai.enabled": false,
  "ai.model": "openai/gpt-5.4-mini",
  "ai.checkerModel": "openai/gpt-5.4-mini",
  /**
   * Keputusan founder: terbitkan otomatis draf yang lolos cek fakta dan bukan risiko tinggi, tanpa review dokter.
   * Default mati; founder bisa mematikannya lagi di /admin/settings.
   */
  "publish.autoUnreviewed": false,
  /** Biaya hosting per bulan yang DIISI founder (bukan diukur). */
  "hosting.monthlyUsd": 0,
  /** Kurs yang DIISI founder untuk menggabungkan biaya USD dengan pendapatan IDR. */
  "fx.usdToIdr": 16500,
  timezone: "Asia/Jakarta",
  "report.hourLocal": 7,
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;
type Widen<T> = T extends boolean ? boolean : T extends number ? number : T extends string ? string : T;
export type Settings = { -readonly [K in SettingKey]: Widen<(typeof DEFAULT_SETTINGS)[K]> };

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: unknown }>(`select key, value from settings`);
  const out = { ...DEFAULT_SETTINGS } as Settings;
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) (out as Record<string, unknown>)[r.key] = r.value;
  return out;
}

export async function getSetting<K extends SettingKey>(key: K): Promise<Settings[K]> {
  const rows = await query<{ value: Settings[K] }>(`select value from settings where key = $1`, [key]);
  return rows[0] ? rows[0].value : (DEFAULT_SETTINGS[key] as Settings[K]);
}

export async function setSetting<K extends SettingKey>(key: K, value: Settings[K], actor: string) {
  const def = DEFAULT_SETTINGS[key];
  if (typeof value !== typeof def) throw new Error(`Tipe nilai ${key} salah`);
  if (typeof value === "number" && (!Number.isFinite(value) || value < 0)) throw new Error(`Nilai ${key} tidak valid`);
  await query(
    `insert into settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, j(value)],
  );
  await audit(actor, "settings.update", "setting", key, { value });
  // Tugas yang ditunda karena AI mati atau anggaran habis langsung dibangunkan begitu founder
  // menyalakan AI atau menaikkan batas, alih-alih menunggu jeda penundaan (sampai 24 jam).
  if (key === "ai.enabled" || key === "limits.dailyAiUsd" || key === "limits.monthlyAiUsd") {
    await query(`update tasks set run_after = now() where status = 'queued' and run_after > now() and error is not null`);
  }
}

/** Catat satu kejadian ke audit log. Semua aksi penting lewat sini. */
export async function audit(actor: string, action: string, entityType: string | null, entityId: string | null, detail?: unknown) {
  await query(
    `insert into audit_log (actor, action, entity_type, entity_id, detail) values ($1, $2, $3, $4, $5::jsonb)`,
    [actor, action, entityType, entityId, j(detail ?? null)],
  );
}

export async function getMemory<T>(key: string): Promise<T | null> {
  const rows = await query<{ value: T }>(`select value from memory where key = $1`, [key]);
  return rows[0]?.value ?? null;
}

export async function setMemory(key: string, value: unknown) {
  await query(
    `insert into memory (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, j(value)],
  );
}
