import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, list, put } from "@vercel/blob";
import type { Draft, DraftInput, DraftStatus } from "./types";
import { slugify } from "./validate";

/**
 * Penyimpanan draf.
 *
 * - Produksi (Vercel): Vercel Blob, file JSON privat di `drafts/<id>.json`.
 *   Aktif otomatis bila env BLOB_READ_WRITE_TOKEN ada (muncul setelah Blob store
 *   dihubungkan ke project Vercel).
 * - Lokal: file JSON di folder `.data/drafts/` (di-gitignore).
 *
 * Satu file per draf supaya tidak ada tabrakan tulis antar request.
 */
interface DraftStore {
  readonly kind: "blob" | "file";
  write(draft: Draft): Promise<void>;
  read(id: string): Promise<Draft | null>;
  all(): Promise<Draft[]>;
}

const PREFIX = "drafts/";
const ID_RE = /^[0-9a-f-]{36}$/;

const blobStore: DraftStore = {
  kind: "blob",
  async write(draft) {
    await put(`${PREFIX}${draft.id}.json`, JSON.stringify(draft), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  },
  async read(id) {
    const res = await get(`${PREFIX}${id}.json`, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return JSON.parse(await new Response(res.stream).text()) as Draft;
  },
  async all() {
    const out: Draft[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
      const ids = page.blobs.map((b) => b.pathname.slice(PREFIX.length).replace(/\.json$/, "")).filter((id) => ID_RE.test(id));
      const drafts = await Promise.all(ids.map((id) => blobStore.read(id)));
      out.push(...drafts.filter((d): d is Draft => d !== null));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  },
};

const DIR = path.join(process.cwd(), ".data", "drafts");

const fileStore: DraftStore = {
  kind: "file",
  async write(draft) {
    await mkdir(DIR, { recursive: true });
    await writeFile(path.join(DIR, `${draft.id}.json`), JSON.stringify(draft, null, 2));
  },
  async read(id) {
    try {
      return JSON.parse(await readFile(path.join(DIR, `${id}.json`), "utf8")) as Draft;
    } catch {
      return null;
    }
  },
  async all() {
    let names: string[] = [];
    try {
      names = await readdir(DIR);
    } catch {
      return [];
    }
    const ids = names.filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5)).filter((id) => ID_RE.test(id));
    const drafts = await Promise.all(ids.map((id) => fileStore.read(id)));
    return drafts.filter((d): d is Draft => d !== null);
  },
};

export class StorageNotConfiguredError extends Error {}

function store(): DraftStore {
  if (process.env.BLOB_READ_WRITE_TOKEN) return blobStore;
  // Filesystem Vercel hanya-baca; jangan pura-pura menyimpan di sana.
  if (process.env.VERCEL) throw new StorageNotConfiguredError("Hubungkan Vercel Blob store (BLOB_READ_WRITE_TOKEN belum ada).");
  return fileStore;
}

export function storageKind() {
  try {
    return store().kind;
  } catch {
    return null;
  }
}

export async function createDraft(input: DraftInput): Promise<Draft> {
  const now = new Date().toISOString();
  const draft: Draft = {
    ...input,
    id: randomUUID(),
    slug: slugify(input.title) || "draf",
    status: "pending",
    aiAssisted: true,
    createdAt: now,
    updatedAt: now,
  };
  await store().write(draft);
  return draft;
}

export async function listDrafts(): Promise<Draft[]> {
  const drafts = await store().all();
  return drafts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getDraft(id: string): Promise<Draft | null> {
  if (!ID_RE.test(id)) return null;
  return store().read(id);
}

export async function setDraftStatus(id: string, status: DraftStatus, reviewNote?: string): Promise<Draft | null> {
  const draft = await getDraft(id);
  if (!draft) return null;
  const updated: Draft = { ...draft, status, reviewNote: reviewNote?.trim() || undefined, updatedAt: new Date().toISOString() };
  await store().write(updated);
  return updated;
}
