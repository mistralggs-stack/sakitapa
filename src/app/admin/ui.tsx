import type { ReactNode } from "react";
import { DatabaseNotConfiguredError } from "@/lib/db";

export const fmtUsd = (v: number) => `$${v.toFixed(4)}`;
export const fmtIdr = (v: number) => `Rp${Math.round(v).toLocaleString("id-ID")}`;
export const fmtTime = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "short", timeStyle: "short" }) : "—";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      {title && <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
      {note && <div className="mt-1 text-xs text-slate-500">{note}</div>}
    </div>
  );
}

export const NotConnected = ({ what }: { what: string }) => <span className="text-sm font-normal italic text-slate-400">Belum terhubung: {what}</span>;
export const Empty = ({ children = "Belum ada data." }: { children?: ReactNode }) => <p className="text-sm text-slate-500">{children}</p>;

const PILL: Record<string, string> = {
  queued: "bg-slate-200 text-slate-800", running: "bg-sky-100 text-sky-900", succeeded: "bg-emerald-100 text-emerald-900",
  failed: "bg-rose-100 text-rose-900", awaiting_approval: "bg-amber-100 text-amber-900", cancelled: "bg-slate-100 text-slate-500",
  draft: "bg-slate-200 text-slate-800", needs_changes: "bg-amber-100 text-amber-900", in_review: "bg-sky-100 text-sky-900",
  approved: "bg-teal-100 text-teal-900", published: "bg-emerald-100 text-emerald-900", rejected: "bg-rose-100 text-rose-900",
  unpublished: "bg-slate-100 text-slate-500", low: "bg-emerald-100 text-emerald-900", medium: "bg-amber-100 text-amber-900", high: "bg-rose-100 text-rose-900",
};
export const Pill = ({ v }: { v: string | null | undefined }) => (
  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${PILL[v ?? ""] ?? "bg-slate-100 text-slate-700"}`}>{v ?? "—"}</span>
);

/** Bungkus pemanggilan DB: tampilkan pesan jelas bila database belum dikonfigurasi. */
export async function withDb(fn: () => Promise<ReactNode>): Promise<ReactNode> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">Database belum dikonfigurasi: isi env DATABASE_URL di Vercel. ({e.message})</p>;
    }
    throw e;
  }
}

export const btn = "rounded-lg px-3 py-1.5 text-sm font-medium";
export const btnPrimary = `${btn} bg-teal-700 text-white hover:bg-teal-800`;
export const btnDanger = `${btn} bg-rose-700 text-white hover:bg-rose-800`;
export const btnGhost = `${btn} border border-slate-300 bg-white hover:bg-slate-50`;
export const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
