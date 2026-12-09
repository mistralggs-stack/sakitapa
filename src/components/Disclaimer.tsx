import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/site";

export function Disclaimer({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const d = getDictionary(locale).disclaimer;
  return (
    <aside role="note" aria-label={d.title} className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-semibold">{d.title}</p>
      <p className="mt-1">
        {d.body}
        {!compact && <> {fill(d.emergency)}</>}{" "}
        <Link href={`/${locale}/disclaimer`} className="underline">{d.readFull}</Link>.
      </p>
    </aside>
  );
}
