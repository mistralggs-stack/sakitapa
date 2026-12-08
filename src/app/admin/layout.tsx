import type { Metadata } from "next";
import Link from "next/link";
import "../globals.css";

export const metadata: Metadata = {
  title: "Founder Command Center | Sakitapa",
  robots: { index: false, follow: false },
};

const NAV = [
  ["/admin", "Ringkasan"], ["/admin/review", "Review medis"], ["/admin/content", "Konten"], ["/admin/topics", "Riset topik"],
  ["/admin/tasks", "Tugas agen"], ["/admin/costs", "Biaya"], ["/admin/revenue", "Pendapatan"], ["/admin/reports", "Laporan"], ["/admin/settings", "Pengaturan"],
] as const;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-slate-100 text-slate-900">
        <header className="border-b border-slate-300 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/admin" className="font-bold">Sakitapa Command Center</Link>
            <nav className="flex flex-wrap gap-3 text-sm">
              {NAV.map(([href, label]) => <Link key={href} href={href} className="text-slate-600 hover:text-teal-700 hover:underline">{label}</Link>)}
            </nav>
            <span className="ml-auto text-xs text-slate-500">Konten medis tidak pernah terbit tanpa review manusia</span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
