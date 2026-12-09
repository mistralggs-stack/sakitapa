"use client";

import { useActionState } from "react";
import { reviewAction, type ReviewState } from "../../actions";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";

export function ReviewForm({ id, version }: { id: string; version: number }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(reviewAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Nama peninjau<input name="reviewerName" required className={input} placeholder="dr. Nama Lengkap" /></label>
        <label className="text-sm">Kredensial (wajib untuk setuju)<input name="credential" className={input} placeholder="Nomor STR / SIP" /></label>
      </div>
      <label className="block text-sm">Catatan (wajib untuk revisi/tolak)<textarea name="note" rows={3} className={input} /></label>
      <div className="flex flex-wrap gap-2">
        <button name="decision" value="approve" disabled={pending} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-medium text-white">Setujui versi ini</button>
        <button name="decision" value="request_changes" disabled={pending} className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-sm">Minta revisi</button>
        <button name="decision" value="reject" disabled={pending} className="rounded-lg bg-rose-700 px-3 py-1.5 text-sm font-medium text-white">Tolak</button>
      </div>
      {state.error && <p className="text-sm text-rose-700">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <p className="text-xs text-slate-500">Menyetujui tidak langsung menerbitkan. Publishing Agent menerbitkan artikel yang disetujui pada jadwal harian, atau lewat tombol di halaman Konten.</p>
    </form>
  );
}
