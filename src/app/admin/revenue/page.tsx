import { Suspense } from "react";
import { connection } from "next/server";
import { n, query } from "@/lib/db";
import { integrations } from "@/engine/integrations";
import { jakartaDate } from "@/engine/time";
import { addRevenue } from "../actions";
import { Card, Empty, btnPrimary, fmtIdr, input, withDb } from "../ui";

export default function RevenuePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pendapatan</h1>
      <p className="text-sm text-slate-600">Hanya pendapatan terverifikasi: AdSense lewat API resmi, afiliasi dari laporan/payout mitra dengan nomor referensi. Tidak ada angka perkiraan.</p>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const adsense = integrations().find((i) => i.key === "adsense")!;
    const rows = await query<{ date: string | Date; source: string; amount: unknown; currency: string; reference: string; note: string | null }>(
      `select date, source, amount, currency, reference, note from revenue where verified order by date desc limit 200`);
    const day = (d: string | Date) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d));
    return (
      <div className="space-y-4">
        <Card title="AdSense">
          {adsense.ok ? <p className="text-sm">Terhubung. Disinkronkan harian oleh Revenue Agent.</p> : <p className="text-sm text-rose-800">Belum terhubung. Butuh: {adsense.missing.join(", ")}</p>}
        </Card>
        <Card title="Catat pendapatan afiliasi terverifikasi">
          <form action={addRevenue} className="grid gap-2 sm:grid-cols-6">
            <input name="date" type="date" defaultValue={jakartaDate()} required className={input} />
            <input name="partner" placeholder="mitra (mis. prodia)" required className={input} />
            <input name="amount" type="number" min="0" step="1" placeholder="Rupiah" required className={input} />
            <input name="reference" placeholder="No. laporan/payout" required className={input} />
            <input name="note" placeholder="Catatan" className={input} />
            <button className={btnPrimary}>Simpan</button>
          </form>
        </Card>
        <Card title="Riwayat">
          {!rows.length ? <Empty>Belum ada pendapatan terverifikasi.</Empty> : (
            <table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th>Tanggal</th><th>Sumber</th><th>Jumlah</th><th>Referensi</th></tr></thead>
              <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="py-1">{day(r.date)}</td><td>{r.source}</td><td>{fmtIdr(n(r.amount))}</td><td className="text-xs">{r.reference} {r.note ?? ""}</td></tr>)}</tbody></table>
          )}
        </Card>
      </div>
    );
  });
}
