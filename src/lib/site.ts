import type { Locale } from "@/i18n/config";

export const site = {
  name: "Sakitapa",
  domain: "sakitapa.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sakitapa.com",
  emergencyNumbers: "112 / 119",
};

export function formatDate(iso: string, locale: Locale) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const fill = (text: string) => text.replace("{n}", site.emergencyNumbers);
