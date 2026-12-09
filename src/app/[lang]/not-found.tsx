import Link from "next/link";

// Ditampilkan di dalam layout [lang]. Teks dwibahasa karena not-found tidak menerima params.
export default function NotFound() {
  return (
    <div className="px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">Halaman tidak ditemukan · Page not found</h1>
      <p className="mt-6 space-x-4">
        <Link href="/id/topics" className="text-teal-700 underline">Indeks topik</Link>
        <Link href="/en/topics" className="text-teal-700 underline">Topic index</Link>
      </p>
    </div>
  );
}
