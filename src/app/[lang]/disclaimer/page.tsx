import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { resolveLocale } from "@/i18n/params";
import { fill } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/disclaimer">): Promise<Metadata> {
  return { title: getDictionary(await resolveLocale(params)).disclaimer.pageTitle };
}

export default async function DisclaimerPage({ params }: PageProps<"/[lang]/disclaimer">) {
  const d = getDictionary(await resolveLocale(params)).disclaimer;
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-8 leading-relaxed">
      <h1 className="text-3xl font-bold">{d.pageTitle}</h1>
      {d.page.map((p) => <p key={p}>{fill(p)}</p>)}
      <h2 className="pt-4 text-xl font-semibold">{d.aiTitle}</h2>
      <p>{d.ai}</p>
      <h2 className="pt-4 text-xl font-semibold">{d.sourcesTitle}</h2>
      <p>{d.sources}</p>
    </div>
  );
}
