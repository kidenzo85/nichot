import type { MetadataRoute } from "next";
import {
  listBlogPosts,
  listCountries,
  listJobs,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import { STATIC_ROUTE_PAIRS, localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import type { BlogPostRecord } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = await resolveRequestSiteUrl();
  const [countries, programs, opportunities, jobs, posts] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
    listJobs(),
    listBlogPosts(false),
  ]);

  const allTimestamps = [
    ...countries.map((c) => new Date(c.updatedAt).getTime()),
    ...programs.map((p) => new Date(p.updatedAt).getTime()),
    ...opportunities.map((o) => new Date(o.updatedAt).getTime()),
    ...jobs.map((j) => new Date(j.syncedAt).getTime()),
    ...posts.map((b) => new Date(b.updatedAt).getTime()),
  ].filter((t) => !Number.isNaN(t));

  const latestContentDate =
    allTimestamps.length > 0
      ? new Date(Math.max(...allTimestamps))
      : new Date("2026-12-13T09:00:00.000Z");
  const stableReviewDate = new Date("2026-12-13T09:00:00.000Z");

  const staticRoutes: MetadataRoute.Sitemap = [];
  for (const pair of STATIC_ROUTE_PAIRS) {
    if (!pair.indexable) continue;
    const frUrl = `${siteUrl}${pair.fr}`;
    const enUrl = `${siteUrl}${pair.en}`;
    const isDynamicHub =
      pair.key === "home" ||
      pair.key === "countries" ||
      pair.key === "procedures" ||
      pair.key === "jobs" ||
      pair.key === "blog" ||
      pair.key === "multinationals";
    const lastModified = isDynamicHub ? latestContentDate : stableReviewDate;
    const languages = { fr: frUrl, en: enUrl, "x-default": enUrl };

    staticRoutes.push(
      {
        url: frUrl,
        lastModified,
        changeFrequency: pair.changeFrequency,
        priority: pair.priority,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified,
        changeFrequency: pair.changeFrequency,
        priority: pair.priority,
        alternates: { languages },
      }
    );
  }

  const countryRoutes: MetadataRoute.Sitemap = [];
  for (const c of countries) {
    const frUrl = `${siteUrl}${localizedHref("countryDetail", "fr", { slug: c.slug })}`;
    const enUrl = `${siteUrl}${localizedHref("countryDetail", "en", { slug: c.slug })}`;
    const languages = { fr: frUrl, en: enUrl, "x-default": enUrl };
    const lastModified = new Date(c.updatedAt);

    countryRoutes.push(
      {
        url: frUrl,
        lastModified,
        changeFrequency: "daily",
        priority: 0.9,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified,
        changeFrequency: "daily",
        priority: 0.9,
        alternates: { languages },
      }
    );
  }

  const programRoutes: MetadataRoute.Sitemap = [];
  for (const p of programs) {
    const frUrl = `${siteUrl}${localizedHref("programDetail", "fr", {
      slug: p.countrySlug,
      programSlug: p.slug,
    })}`;
    const enUrl = `${siteUrl}${localizedHref("programDetail", "en", {
      slug: p.countrySlug,
      programSlug: p.slug,
    })}`;
    const languages = { fr: frUrl, en: enUrl, "x-default": enUrl };
    const lastModified = new Date(p.updatedAt);

    programRoutes.push(
      {
        url: frUrl,
        lastModified,
        changeFrequency: "daily",
        priority: 0.85,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified,
        changeFrequency: "daily",
        priority: 0.85,
        alternates: { languages },
      }
    );
  }

  const opportunityRoutes: MetadataRoute.Sitemap = [];
  for (const opp of opportunities) {
    const frUrl = `${siteUrl}${localizedHref("opportunityDetail", "fr", {
      slug: opp.slug,
    })}`;
    const enUrl = `${siteUrl}${localizedHref("opportunityDetail", "en", {
      slug: opp.slug,
    })}`;
    const languages = { fr: frUrl, en: enUrl, "x-default": enUrl };
    const lastModified = new Date(opp.updatedAt);

    opportunityRoutes.push(
      {
        url: frUrl,
        lastModified,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages },
      }
    );
  }

  const jobRoutes: MetadataRoute.Sitemap = [];
  for (const j of jobs) {
    const frUrl = `${siteUrl}${localizedHref("jobDetail", "fr", { slug: j.slug })}`;
    const enUrl = `${siteUrl}${localizedHref("jobDetail", "en", { slug: j.slug })}`;
    const languages = { fr: frUrl, en: enUrl, "x-default": enUrl };
    const lastModified = new Date(j.syncedAt);

    jobRoutes.push(
      {
        url: frUrl,
        lastModified,
        changeFrequency: "hourly",
        priority: 0.8,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified,
        changeFrequency: "hourly",
        priority: 0.8,
        alternates: { languages },
      }
    );
  }

  const postsByGroup = new Map<string, BlogPostRecord[]>();
  for (const post of posts) {
    const groupKey = post.translationGroup || post.slug;
    const list = postsByGroup.get(groupKey) ?? [];
    list.push(post);
    postsByGroup.set(groupKey, list);
  }

  const blogRoutes: MetadataRoute.Sitemap = [];
  for (const groupPosts of postsByGroup.values()) {
    const frPost = groupPosts.find((p) => p.locale === "fr");
    const enPost = groupPosts.find((p) => p.locale === "en");

    const frUrl = frPost
      ? `${siteUrl}${localizedHref("blogDetail", "fr", { slug: frPost.slug })}`
      : `${siteUrl}/blog`;
    const enUrl = enPost
      ? `${siteUrl}${localizedHref("blogDetail", "en", { slug: enPost.slug })}`
      : `${siteUrl}/en/blog`;

    const languages: Record<string, string> = {};
    if (frPost) {
      languages.fr = frUrl;
      languages["x-default"] = frUrl;
    }
    if (enPost) {
      languages.en = enUrl;
      languages["x-default"] = enUrl;
    }

    for (const post of groupPosts) {
      const canonicalUrl = `${siteUrl}${localizedHref("blogDetail", post.locale, {
        slug: post.slug,
      })}`;
      blogRoutes.push({
        url: canonicalUrl,
        lastModified: new Date(post.updatedAt),
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages },
      });
    }
  }

  return [
    ...staticRoutes,
    ...countryRoutes,
    ...programRoutes,
    ...opportunityRoutes,
    ...jobRoutes,
    ...blogRoutes,
  ];
}
