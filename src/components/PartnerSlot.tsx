import type { Locale } from "@/i18n/config";
import { getUI } from "@/i18n/ui";
import { affiliatesFor } from "@/content/affiliates";

/**
 * Slot afiliasi. Menampilkan partner yang lolos filter (lihat content/affiliates.ts).
 * Bila belum ada partner, tampil kotak contoh supaya posisi slot kelihatan.
 */
export function PartnerSlot({ locale }: { locale: Locale }) {
  const p = getUI(locale).partner;
  const items = affiliatesFor(locale);
  if (items.length === 0) {
    return (
      <aside className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{p.label} · {p.slot}</p>
        <p className="mt-1">{p.body}</p>
      </aside>
    );
  }
  return (
    <aside className="grid gap-3 sm:grid-cols-2">
      {items.map((a) => (
        <a key={a.id} href={`/go/${a.id}`} rel="sponsored noopener" target="_blank" className="rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-500">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{p.label} · {a.partner}</p>
          <p className="mt-1 font-semibold text-slate-900">{a.title}</p>
          <p className="mt-1 text-sm text-slate-600">{a.description}</p>
        </a>
      ))}
    </aside>
  );
}
