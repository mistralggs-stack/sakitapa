import { Suspense } from "react";
import { connection } from "next/server";
import { n, query } from "@/lib/db";
import { aiSpend } from "@/engine/costs";
import { getSettings } from "@/engine/settings";
import { addCost } from "../actions";
import { Card, Empty, Stat, btnPrimary, fmtTime, fmtUsd, input, withDb } from "../ui";

export default function CostsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Biaya operasional</h1>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const [spend, s] = await Promise.all([aiSpend(), getSettings()]);
    const byModel = await query<{ model: string; calls: unknown; usd: unknown; tin: unknown; tout: unknown; est: unknown }>(
      `select coalesce(model,'-') as model, count(*) as calls, sum(usd) as usd, sum(input_tokens) as tin, sum(output_tokens) as tout, count(*) filter (where estimated) as est
       from costs where kind='ai' group by 1 order by 3 desc`);
    const rows = await query<{ at: Date; kind: string; provider: string | null; model: string | null; usd: unknown; estimated: boolean; note: string | null; task_id: string | null }>(
      `select at, kind, provider, model, usd, estimated, note, task_id from costs order by at desc limit 100`);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="AI hari ini" value={fmtUsd(spend.day)} note={`batas $${s["limits.dailyAiUsd"]}`} />
          <Stat label="AI bulan ini" value={fmtUsd(spend.month)} note={`batas $${s["limits.monthlyAiUsd"]}`} />
          <Stat label="Hosting (diisi founder)" value={`$${s["hosting.monthlyUsd"]}/bln`} note="ubah di Pengaturan" />
          <Stat label="Kurs (diisi founder)" value={`Rp${s["fx.usdToIdr"].toLocaleString("id-ID")}`} />
        </div>
        <Card title="Biaya AI per model (semua waktu)">
          {!byModel.length ? <Empty /> : (
            <table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th>Model</th><th>Panggilan</th><th>Token in/out</th><th>USD</th></tr></thead>
              <tbody>{byModel.map((m) => <tr key={m.model} className="border-t border-slate-100"><td className="py-1">{m.model}</td><td>{n(m.calls)}</td><td>{n(m.tin).toLocaleString()} / {n(m.tout).toLocaleString()}</td><td>{fmtUsd(n(m.usd))}{n(m.est) ? ` (${n(m.est)} estimasi)` : ""}</td></tr>)}</tbody></table>
          )}
        </Card>
        <Card title="Catat biaya lain (hosting/layanan) — angka nyata dari tagihan">
          <form action={addCost} className="grid gap-2 sm:grid-cols-5">
            <select name="kind" className={input}><option value="hosting">hosting</option><option value="service">layanan</option></select>
            <input name="provider" placeholder="Penyedia (mis. Vercel)" className={input} />
            <input name="usd" type="number" step="0.01" min="0" placeholder="USD" required className={input} />
            <input name="note" placeholder="Catatan / no. invoice" className={input} />
            <button className={btnPrimary}>Simpan</button>
          </form>
        </Card>
        <Card title="Riwayat biaya">
          {!rows.length ? <Empty /> : <ul className="space-y-1 font-mono text-xs">{rows.map((r, i) => <li key={i}>{fmtTime(r.at)} · {r.kind} · {r.provider ?? ""} {r.model ?? ""} · {fmtUsd(n(r.usd))}{r.estimated ? " (estimasi)" : ""} · {r.note ?? ""}</li>)}</ul>}
        </Card>
      </div>
    );
  });
}
