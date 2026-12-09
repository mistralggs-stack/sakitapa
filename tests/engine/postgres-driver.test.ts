// Driver Postgres sungguhan (postgres.js) terhadap server PGlite lewat socket:
// memastikan jsonb tidak di-encode dua kali dan search_path schema berlaku di pooler.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const PORT = 55432;
let server: PGLiteSocketServer;
before(async () => {
  const db = await PGlite.create();
  server = new PGLiteSocketServer({ db, port: PORT, host: "127.0.0.1" });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres@127.0.0.1:${PORT}/postgres`;
  delete process.env.VERCEL;
});
after(async () => {
  const { resetDbForTests } = await import("@/lib/db");
  await resetDbForTests();
  await server.stop();
});

test("jsonb tersimpan sebagai objek dan payload terbaca utuh", async () => {
  const { query } = await import("@/lib/db");
  const { enqueue, claim } = await import("@/engine/queue");
  const { task } = await enqueue("tools.selftest", { topicId: "abc" }, { dedupeKey: "drv" });
  const [raw] = await query<{ t: string; s: string }>(`select jsonb_typeof(payload) as t, current_schema() as s from tasks where id=$1`, [task.id]);
  assert.equal(raw.t, "object");
  assert.equal(raw.s, "sakitapa");
  const c = await claim("w");
  assert.equal((c!.payload as { topicId: string }).topicId, "abc");
});
