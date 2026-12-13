import type { MetadataRoute } from "next";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const siteUrl = await resolveRequestSiteUrl();

  const publicAllowList = [
    "/",
    "/en",
    "/pays",
    "/en/countries",
    "/procedures",
    "/en/procedures",
    "/emplois",
    "/en/jobs",
    "/simulateur",
    "/en/cost-calculator",
    "/sans-visa",
    "/en/visa-free",
    "/implantations",
    "/en/multinationals",
    "/cv-studio",
    "/en/cv-studio",
    "/blog",
    "/en/blog",
    "/tarifs",
    "/en/pricing",
    "/a-propos",
    "/en/about",
    "/llms.txt",
    "/llms-full.txt",
    "/pricing.md",
  ];

  const privateDisallowList = [
    "/admin",
    "/en/admin",
    "/api/",
    "/mon-espace",
    "/en/account",
    "/confirmer-email",
    "/en/verify-email",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: publicAllowList,
        disallow: privateDisallowList,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Perplexity-User",
          "ClaudeBot",
          "Claude-SearchBot",
          "Claude-User",
          "Google-Extended",
          "Applebot",
          "Applebot-Extended",
          "meta-webindexer",
        ],
        allow: publicAllowList,
        disallow: privateDisallowList,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
