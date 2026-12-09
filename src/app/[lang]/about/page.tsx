import type { Metadata } from "next";
import { resolveLocale } from "@/i18n/params";
import { getUI } from "@/i18n/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const ui = getUI(await resolveLocale(params));
  return { title: ui.about.title, description: ui.about.intro };
}

export default async function About({ params }: PageProps<"/[lang]/about">) {
  const a = getUI(await resolveLocale(params)).about;
  const block = (id: string, title: string, items: string[]) => (
    <section id={id} className="scroll-mt-32">
      <h2 className="text-xl font-semibold">{title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </section>
  );
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 leading-relaxed">
      <header>
        <h1 className="text-3xl font-bold">{a.title}</h1>
        <p className="mt-2 text-slate-700">{a.intro}</p>
      </header>
      {block("editorial", a.howTitle, a.how)}
      {block("affiliate", a.affTitle, a.aff)}
      {block("privacy", a.privacyTitle, a.privacy)}
    </div>
  );
}
