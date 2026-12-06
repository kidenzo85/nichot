import type { MetadataRoute } from "next";
import { listBlogPosts, listCountries, listJobs, listPrograms } from "@/db/repository";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";
  const [countries, programs, jobs, posts] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
    listBlogPosts(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: new Date(), changeFrequency: "hourly", priority: 1.0 },
    { url: `${siteUrl}/pays`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/procedures`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/emplois`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${siteUrl}/simulateur`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/sans-visa`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/implantations`, lastModified: new Date(), changeFrequency: "daily", priority: 0.85 },
    { url: `${siteUrl}/cv-studio`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/blog`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/tarifs`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/a-propos`, lastModified: new Date("2026-12-06"), changeFrequency: "monthly", priority: 0.7 },
  ];

  const countryRoutes: MetadataRoute.Sitemap = countries.map((c) => ({
    url: `${siteUrl}/pays/${c.slug}`,
    lastModified: new Date(c.updatedAt),
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const programRoutes: MetadataRoute.Sitemap = programs.map((p) => ({
    url: `${siteUrl}/pays/${p.countrySlug}/${p.slug}`,
    lastModified: new Date(p.updatedAt),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const jobRoutes: MetadataRoute.Sitemap = jobs.map((j) => ({
    url: `${siteUrl}/emplois/${j.slug}`,
    lastModified: new Date(j.syncedAt),
    changeFrequency: "hourly",
    priority: 0.8,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...countryRoutes,
    ...programRoutes,
    ...jobRoutes,
    ...blogRoutes,
  ];
}
