import { MIGRATIONS } from "./migrations";

/**
 * Lapisan database tunggal untuk mesin bisnis.
 *
 * - DATABASE_URL ada  -> Postgres sungguhan (driver `postgres`), mis. Supabase/Neon.
 * - Tanpa DATABASE_URL -> PGlite (Postgres di dalam proses) di `.data/pglite`.
 * - ENGINE_DB=memory  -> PGlite di memori (dipakai tes).
 *
 * Semua tabel ada di schema DB_SCHEMA (default "sakitapa").
 * Nilai jsonb selalu dikirim sebagai string JSON dengan cast `::jsonb`.
 */
export type Row = Record<string, unknown>;
export interface Db {
  readonly kind: "postgres" | "pglite";
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
  tx<R>(fn: (q: Db) => Promise<R>): Promise<R>;
}

export class DatabaseNotConfiguredError extends Error {}

export const schemaName = () => {
  const s = process.env.DB_SCHEMA || "sakitapa";
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error("DB_SCHEMA tidak valid");
  return s;
};

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL) || !process.env.VERCEL;
}

async function createPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const schema = schemaName();
  const sql = postgres(url, {
    max: 3,
    prepare: false, // aman untuk pooler mode transaksi (Supavisor/PgBouncer)
    idle_timeout: 20,
    connection: { search_path: schema, application_name: "sakitapa-engine" },
    onnotice: () => {},
    // Kita selalu mengirim jsonb sebagai string JSON; jangan di-JSON.stringify ulang oleh driver.
    types: {
      jsonText: { to: 3802, from: [114, 3802], serialize: (x: unknown) => (typeof x === "string" ? x : JSON.stringify(x)), parse: (x: string) => JSON.parse(x) },
    },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wrap = (s: any, inTx = false): Db => ({
    kind: "postgres",
    async query<T>(text: string, params: unknown[] = []) {
      // Pooler mode transaksi (Neon/Supavisor) mengabaikan search_path saat koneksi dibuka,
      // jadi untuk schema selain public setiap query dibungkus transaksi dengan `set local`.
      if (schema !== "public" && !inTx) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (await (s as any).begin(async (t: any) => {
          await t.unsafe(`set local search_path to ${schema}`);
          return t.unsafe(text, params);
        })) as T[];
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (await (s as any).unsafe(text, params as any[])) as T[];
    },
    async tx<R>(fn: (q: Db) => Promise<R>) {
      if (inTx) return fn(wrap(s, true));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (await (s as any).begin(async (t: any) => {
        await t.unsafe(`set local search_path to ${schema}`);
        return fn(wrap(t, true));
      })) as R;
    },
  });
  return wrap(sql);
}

async function createPglite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const schema = schemaName();
  let dir: string | undefined;
  if (process.env.ENGINE_DB !== "memory") {
    const path = await import("node:path");
    const { mkdirSync } = await import("node:fs");
    dir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
    mkdirSync(dir, { recursive: true });
  }
  const pg = new PGlite(dir);
  await pg.exec(`create schema if not exists ${schema}; set search_path to ${schema};`);
  type Q = { query: typeof pg.query };
  const wrap = (c: Q, inTx: boolean): Db => ({
    kind: "pglite",
    async query<T>(text: string, params: unknown[] = []) {
      const res = await c.query(text, params as never[]);
      return res.rows as T[];
    },
    async tx<R>(fn: (q: Db) => Promise<R>) {
      if (inTx) return fn(wrap(c, true));
      return pg.transaction(async (t) => fn(wrap(t as unknown as Q, true)));
    },
  });
  const db = wrap(pg, false);
  (db as Db & { close?: () => Promise<void> }).close = () => pg.close();
  return db;
}

type G = typeof globalThis & { __sakitapaDb?: Promise<Db> };
const g = globalThis as G;

async function init(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) throw new DatabaseNotConfiguredError("DATABASE_URL belum diisi di Vercel.");
  const db = url ? await createPostgres(url) : await createPglite();
  await migrate(db);
  return db;
}

/** Koneksi database (dibuat sekali per proses, migrasi otomatis). */
export function getDb(): Promise<Db> {
  if (!g.__sakitapaDb) {
    g.__sakitapaDb = init().catch((e) => {
      g.__sakitapaDb = undefined;
      throw e;
    });
  }
  return g.__sakitapaDb;
}

/** Hanya untuk tes: tutup dan lupakan koneksi saat ini. */
export async function resetDbForTests() {
  const cur = g.__sakitapaDb;
  g.__sakitapaDb = undefined;
  if (cur) {
    const db = (await cur.catch(() => null)) as (Db & { close?: () => Promise<void> }) | null;
    await db?.close?.();
  }
}

export async function query<T = Row>(text: string, params?: unknown[]) {
  return (await getDb()).query<T>(text, params);
}

export async function tx<R>(fn: (q: Db) => Promise<R>) {
  return (await getDb()).tx(fn);
}

async function migrate(db: Db) {
  const schema = schemaName();
  if (db.kind === "postgres") await db.query(`create schema if not exists ${schema}`);
  await db.tx(async (q) => {
    if (q.kind === "postgres") await q.query(`select pg_advisory_xact_lock(hashtext('${schema}.migrate'))`);
    await q.query(`create table if not exists schema_migrations (version int primary key, applied_at timestamptz not null default now())`);
    const done = new Set((await q.query<{ version: number }>(`select version from schema_migrations`)).map((r) => Number(r.version)));
    for (let i = 0; i < MIGRATIONS.length; i++) {
      if (done.has(i + 1)) continue;
      for (const stmt of MIGRATIONS[i].split(/;\s*$/m).map((s) => s.trim()).filter(Boolean)) await q.query(stmt);
      await q.query(`insert into schema_migrations (version) values ($1)`, [i + 1]);
    }
  });
}

/** Helper kecil: JSON untuk parameter jsonb. */
export const j = (v: unknown) => JSON.stringify(v ?? null);
/** numeric dari driver bisa berupa string. */
export const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
