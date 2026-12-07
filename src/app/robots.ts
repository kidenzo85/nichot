import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/pays",
          "/procedures",
          "/emplois",
          "/simulateur",
          "/sans-visa",
          "/implantations",
          "/a-propos",
          "/blog",
          "/cv-studio",
          "/tarifs",
          "/llms.txt",
        ],
        disallow: ["/admin", "/api/v1/admin", "/mon-espace", "/confirmer-email"],
      },
      {
        userAgent: ["GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended"],
        allow: [
          "/",
          "/pays",
          "/procedures",
          "/emplois",
          "/simulateur",
          "/sans-visa",
          "/implantations",
          "/a-propos",
          "/blog",
          "/llms.txt",
        ],
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
