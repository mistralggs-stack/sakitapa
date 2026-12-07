import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "../globals.css";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { localeParams, resolveLocale } from "@/i18n/params";
import { site } from "@/lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const generateStaticParams = localeParams;

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const d = getDictionary(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.name}: ${d.siteTitle}`, template: `%s | ${site.name}` },
    description: d.tagline,
    openGraph: { siteName: site.name, locale: d.ogLocale, type: "website" },
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  return (
    <html lang={locale} className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <SiteHeader locale={locale} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
