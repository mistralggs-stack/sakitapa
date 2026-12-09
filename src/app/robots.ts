import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sakitapa.com";

export default function robots(): MetadataRoute.Robots {
  // Vercel preview deployments must never be indexed.
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/id/search", "/en/search"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
