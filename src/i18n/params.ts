import { notFound } from "next/navigation";
import { hasLocale, locales, type Locale } from "./config";

export const localeParams = () => locales.map((lang) => ({ lang }));

export async function resolveLocale(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return lang;
}
