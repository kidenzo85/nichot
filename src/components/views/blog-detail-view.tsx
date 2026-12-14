import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Clock,
  ExternalLink,
  FileText,
  Globe2,
  Languages,
  UserCheck,
} from "lucide-react";
import { getBlogPostBySlug, getBlogPostTranslations } from "@/db/repository";
import { resolveBlogImageUrl } from "@/lib/blog-images";
import { markdownToBasicHtml } from "@/lib/markdown";
import type { Locale } from "@/lib/i18n/config";
import { COUNTRY_NAME_EN_BY_SLUG } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { AlternateRouteRegistrar } from "@/components/locale-provider";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export async function BlogDetailView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const isEn = locale === "en";
  const post = await getBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  if (post.locale !== locale) {
    redirect(localizedHref("blogDetail", post.locale, { slug: post.slug }));
  }

  const translations = await getBlogPostTranslations(post.translationGroup);
  const otherLocale: Locale = isEn ? "fr" : "en";
  const otherPost = translations[otherLocale] ?? null;

  const alternatePath = otherPost
    ? localizedHref("blogDetail", otherPost.locale, { slug: otherPost.slug })
    : localizedHref("blog", otherLocale);

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("blogDetail", locale, {
    slug: post.slug,
  })}`;
  const coverSrc = resolveBlogImageUrl(post.coverImageUrl);
  const absoluteCoverUrl = resolveBlogImageUrl(post.coverImageUrl, siteUrl);
  const compiledHtml = markdownToBasicHtml(post.contentMarkdown);

  const countryLabel = post.countrySlug
    ? isEn
      ? COUNTRY_NAME_EN_BY_SLUG[post.countrySlug] ?? post.countrySlug
      : post.countrySlug
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.title,
        description: post.seoDescription,
        inLanguage: locale,
        keywords: [post.primaryKeyword, ...post.secondaryKeywords],
        ...(absoluteCoverUrl ? { image: absoluteCoverUrl } : {}),
        author: {
          "@type": "Person",
          name: post.authorName,
          jobTitle: post.authorRole,
        },
        publisher: {
          "@type": "Organization",
          name: "Nichot",
          url: siteUrl,
        },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        mainEntityOfPage: pageUrl,
        ...(post.affiliateLinks.length > 0
          ? { significantLink: post.affiliateLinks.map((a) => a.url) }
          : {}),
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
            name: isEn ? "Guides & Blog" : "Guides & Blog",
            item: `${siteUrl}${localizedHref("blog", locale)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: pageUrl,
          },
        ],
      },
      ...(post.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
              inLanguage: locale,
              mainEntity: post.faq.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <AlternateRouteRegistrar alternatePath={alternatePath} />
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={localizedHref("blog", locale)}
        backLabel={isEn ? "<- Back to guides" : "<- Retour aux guides"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Guides & Blog" : "Guides", href: localizedHref("blog", locale) },
          { label: post.title },
        ]}
      />

      {/* Bilateral translation banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
          <Languages className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
          {isEn
            ? "This guide has a full French edition:"
            : "Ce guide dispose d'une édition complète en anglais :"}
        </span>
        {otherPost ? (
          <Link
            href={localizedHref("blogDetail", otherPost.locale, { slug: otherPost.slug })}
            className="font-bold text-[#1D4ED8] hover:underline"
          >
            {isEn ? "Lire en français ->" : "Read in English ->"} ({otherPost.title})
          </Link>
        ) : (
          <Link
            href={localizedHref("blog", otherLocale)}
            className="font-bold text-[#1D4ED8] hover:underline"
          >
            {isEn ? "Voir tous les guides en français ->" : "Explore all English guides ->"}
          </Link>
        )}
      </div>

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <header className="space-y-4 border-b border-slate-100 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <span className="rounded-full bg-teal-50 px-3 py-1 text-[#0F766E]">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn
                ? `${post.readingTimeMinutes} min read`
                : `${post.readingTimeMinutes} min de lecture`}
            </span>
            <span className="text-slate-500">
              {isEn ? "Updated on " : "Mis à jour le "}
              {new Date(post.updatedAt).toLocaleDateString(isEn ? "en-US" : "fr-FR")}
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold leading-tight text-[#0F2A4A] sm:text-4xl">
            {post.title}
          </h1>

          <p className="text-base leading-relaxed text-slate-600">{post.excerpt}</p>

          <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
            <UserCheck className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
            <span>
              {isEn ? "By " : "Par "}
              <strong>{post.authorName}</strong> · {post.authorRole}
            </span>
          </p>
        </header>

        {coverSrc && (
          <figure className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <img
              src={coverSrc}
              alt={post.coverImageAlt || post.title}
              width={1200}
              height={630}
              decoding="async"
              className="h-auto w-full object-cover"
            />
          </figure>
        )}

        {/* Above-the-fold key takeaways summary */}
        {post.aioSummary.length > 0 && (
          <aside className="my-7 rounded-2xl border-l-4 border-[#0D9488] bg-teal-50/70 p-5 sm:p-6">
            <p className="font-display text-base font-extrabold text-[#0F766E]">
              {isEn ? "At a glance: verified key points" : "En bref : les points clés vérifiés"}
            </p>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-800">
              {post.aioSummary.map((point) => (
                <li key={point}>• {point}</li>
              ))}
            </ul>
          </aside>
        )}

        {/* Compiled editorial Markdown HTML */}
        <div
          className="editorial-prose"
          dangerouslySetInnerHTML={{ __html: compiledHtml }}
        />

        {/* Verified partner & government resources */}
        {post.affiliateLinks.length > 0 && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn
                ? "Verified official portals & partner tools"
                : "Ressources officielles et partenaires utiles"}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {post.affiliateLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#0D9488]"
                >
                  <div>
                    <p className="text-xs font-bold uppercase text-[#0F766E]">
                      {item.partnerName}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#0F2A4A]">{item.label}</p>
                    <p className="mt-1 text-xs text-slate-600">{item.note}</p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8]">
                    {isEn ? "Open verified link" : "Consulter l'accès vérifié"}{" "}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Structured FAQ */}
        {post.faq.length > 0 && (
          <section className="mt-10 border-t border-slate-200 pt-8">
            <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
              {isEn ? "Frequently asked questions" : "Questions fréquentes"}
            </h2>
            <div className="mt-4 space-y-4">
              {post.faq.map((item) => (
                <div key={item.question} className="rounded-2xl bg-[#FAF9F6] p-5">
                  <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                    {item.question}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Internal linking CTAs */}
        <div className="mt-10 grid gap-3 rounded-2xl bg-[#0F2A4A] p-6 text-white sm:grid-cols-2">
          <Link
            href={
              post.countrySlug
                ? localizedHref("countryDetail", locale, { slug: post.countrySlug })
                : localizedHref("countries", locale)
            }
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {countryLabel
                ? isEn
                  ? `View programs & jobs (${countryLabel})`
                  : `Voir les programmes et offres (${countryLabel})`
                : isEn
                  ? "Explore all open countries"
                  : "Explorer tous les pays ouverts"}
            </span>
          </Link>
          <Link
            href={
              post.countrySlug
                ? `${localizedHref("cvStudio", locale)}?standard=${post.countrySlug}`
                : localizedHref("cvStudio", locale)
            }
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn ? "Create my tailored ATS resume now" : "Créer mon CV adapté maintenant"}
            </span>
          </Link>
        </div>
      </article>
    </div>
  );
}
