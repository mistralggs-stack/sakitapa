"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { normalizeSearch as norm } from "@/lib/search";

export type SearchItem = { href: string; title: string; text: string; kind: "topics" | "articles" | "tools"; haystack: string };
type Copy = { title: string; for: string; none: string; topics: string; articles: string; tools: string; prompt: string; placeholder: string; submit: string };

export function SearchResults({ items, copy, action }: { items: SearchItem[]; copy: Copy; action: string }) {
  const q = (useSearchParams().get("q") ?? "").trim();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hits = words.length ? items.filter((it) => words.every((w) => it.haystack.includes(w))) : [];
  const groups = (["topics", "articles", "tools"] as const).map((k) => [k, hits.filter((h) => h.kind === k)] as const).filter(([, l]) => l.length);
  return (
    <div className="space-y-6">
      <form action={action} method="get" role="search" className="flex max-w-xl overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-teal-500">
        <label htmlFor="q" className="sr-only">{copy.submit}</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder={copy.placeholder} className="min-w-0 flex-1 px-4 py-3 text-sm outline-none" />
        <button type="submit" className="bg-teal-600 px-5 font-semibold text-white hover:bg-teal-700">{copy.submit}</button>
      </form>
      {!q ? (
        <p className="text-slate-600">{copy.prompt}</p>
      ) : (
        <>
          <h1 className="text-2xl font-bold">{copy.title} {copy.for} “{q}”</h1>
          {groups.length === 0 && <p className="text-slate-600">{copy.none}</p>}
          {groups.map(([k, list]) => (
            <section key={k}>
              <h2 className="text-lg font-semibold text-teal-800">{copy[k]}</h2>
              <ul className="mt-2 divide-y divide-slate-100">
                {list.map((h) => (
                  <li key={h.href} className="py-3">
                    <Link href={h.href} className="font-semibold text-slate-900 hover:text-teal-700 hover:underline">{h.title}</Link>
                    <p className="text-sm text-slate-600">{h.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
