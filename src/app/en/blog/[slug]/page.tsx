import type { Metadata } from "next";
import { getBlogPostBySlug, getBlogPostTranslations } from "@/db/repository";
import { resolveBlogImageUrl } from "@/lib/blog-images";
import { buildLanguageAlternates, localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { BlogDetailView } from "@/components/views/blog-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: "Article not found" };

  const translations = await getBlogPostTranslations(post.translationGroup);
  const frPost =
    translations.fr ?? (post.locale === "fr" ? post : null);
  const enPost =
    translations.en ?? (post.locale === "en" ? post : null);

  const frPath = frPost
    ? localizedHref("blogDetail", "fr", { slug: frPost.slug })
    : "/blog";
  const enPath = enPost
    ? localizedHref("blogDetail", "en", { slug: enPost.slug })
    : "/en/blog";

  const siteUrl = await resolveRequestSiteUrl();
  const ogImageUrl = resolveBlogImageUrl(post.coverImageUrl, siteUrl);

  return {
    title: post.seoTitle,
    description: post.seoDescription,
    keywords: [post.primaryKeyword, ...post.secondaryKeywords, post.category],
    alternates: buildLanguageAlternates(
      frPath,
      enPath,
      post.locale,
      siteUrl
    ),
    openGraph: {
      type: "article",
      locale: post.locale === "en" ? "en_US" : "fr_FR",
      alternateLocale: post.locale === "en" ? ["fr_FR"] : ["en_US"],
      title: post.seoTitle,
      description: post.seoDescription,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                width: 1200,
                height: 630,
                alt: post.coverImageAlt || post.title,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function EnglishBlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BlogDetailView locale="en" slug={slug} />;
}
