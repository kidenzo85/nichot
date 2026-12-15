import Link from "next/link";
import { ArrowRight, Clock, Languages, UserCheck } from "lucide-react";
import { listBlogPostSummaries } from "@/db/repository";
import { resolveBlogImageUrl } from "@/lib/blog-images";
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export async function BlogListView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const otherLocale: Locale = isEn ? "fr" : "en";
  const posts = await listBlogPostSummaries(false, locale);
  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("blog", locale)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        name: isEn
          ? "Nichot 2026 Work Visa & Career Guides"
          : "Guides Pratiques Immigration & Carrière Nichot",
        url: pageUrl,
        inLanguage: locale,
        blogPost: posts.map((post) => {
          const resolvedImg = resolveBlogImageUrl(post.coverImageUrl, siteUrl);
          return {
            "@type": "BlogPosting",
            headline: post.title,
            url: `${siteUrl}${localizedHref("blogDetail", locale, { slug: post.slug })}`,
            ...(resolvedImg ? { image: resolvedImg } : {}),
            datePublished: post.publishedAt,
            dateModified: post.updatedAt,
            inLanguage: post.locale,
            author: {
              "@type": "Person",
              name: post.authorName,
            },
          };
        }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: isEn ? "Home" : "Accueil",
            item: isEn ? `${siteUrl}/en` : siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Guides & Blog",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />
      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Guides & Blog" : "Guides & Blog" },
        ]}
      />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
            {isEn
              ? "Verified 2026 immigration guides, official fees & career briefings"
              : "Guides pratiques, coûts réels et conseils carrière"}
          </h1>
          <p className="mt-2 text-base text-slate-600">
            {isEn
              ? "Every English guide verifies government fee tables, salary thresholds, visa processing timelines, and scam-prevention steps for 2026."
              : "Chaque article vérifie les montants officiels, compare les programmes et donne des étapes concrètes pour réussir sans te faire arnaquer."}
          </p>
        </div>

        <Link
          href={localizedHref("blog", otherLocale)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50"
        >
          <Languages className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
          <span>
            {isEn ? "Voir les guides en français" : "Read guides in English"}
          </span>
        </Link>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => {
          const coverSrc = resolveBlogImageUrl(post.coverImageUrl);
          return (
            <article
              key={post.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {coverSrc && (
                  <Link
                    href={localizedHref("blogDetail", locale, { slug: post.slug })}
                    className="block aspect-[1200/630] w-full overflow-hidden border-b border-slate-100 bg-slate-100"
                  >
                    <img
                      src={coverSrc}
                      alt={post.coverImageAlt || post.title}
                      width={1200}
                      height={630}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 hover:scale-[1.02]"
                    />
                  </Link>
                )}

                <div className="p-6 pb-0">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-[#0F766E]">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.readingTimeMinutes} min
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold leading-snug text-[#0F2A4A]">
                    <Link
                      href={localizedHref("blogDetail", locale, { slug: post.slug })}
                      className="hover:underline"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 p-6 pt-4">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                <span>
                  {post.authorName} · {post.authorRole}
                </span>
              </p>

              <Link
                href={localizedHref("blogDetail", locale, { slug: post.slug })}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                <span>
                  {isEn ? "Read full article" : "Lire l'article complet"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
          );
        })}
      </div>
    </div>
  );
}
