import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ExternalLink, FileText, Globe2, UserCheck } from "lucide-react";
import { getBlogPostBySlug } from "@/db/repository";
import { markdownToBasicHtml } from "@/lib/markdown";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: "Article introuvable" };
  return {
    title: post.seoTitle,
    description: post.seoDescription,
    keywords: [post.primaryKeyword, post.category],
    openGraph: {
      type: "article",
      title: post.seoTitle,
      description: post.seoDescription,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";
  const compiledHtml = markdownToBasicHtml(post.contentMarkdown);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.title,
        description: post.seoDescription,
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
        mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
        ...(post.affiliateLinks.length > 0
          ? { significantLink: post.affiliateLinks.map((a) => a.url) }
          : {}),
      },
      ...(post.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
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
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/blog"
        backLabel="← Retour aux guides"
        items={[
          { label: "Accueil", href: "/" },
          { label: "Guides", href: "/blog" },
          { label: post.title },
        ]}
      />

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <header className="space-y-4 border-b border-slate-100 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <span className="rounded-full bg-teal-50 px-3 py-1 text-[#0F766E]">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {post.readingTimeMinutes} min de lecture
            </span>
            <span className="text-slate-500">
              Mis à jour le {new Date(post.updatedAt).toLocaleDateString("fr-FR")}
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold leading-tight text-[#0F2A4A] sm:text-4xl">
            {post.title}
          </h1>

          <p className="text-base leading-relaxed text-slate-600">{post.excerpt}</p>

          <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
            <UserCheck className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
            <span>
              Par <strong>{post.authorName}</strong> · {post.authorRole}
            </span>
          </p>
        </header>

        {/* Boîte AIO 30 secondes (Above-the-Fold) */}
        {post.aioSummary.length > 0 && (
          <aside className="my-7 rounded-2xl border-l-4 border-[#0D9488] bg-teal-50/70 p-5 sm:p-6">
            <p className="font-display text-base font-extrabold text-[#0F766E]">
              💡 En bref : les points clés vérifiés
            </p>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-800">
              {post.aioSummary.map((point) => (
                <li key={point}>• {point}</li>
              ))}
            </ul>
          </aside>
        )}

        {/* Contenu HTML sémantique compilé proprement */}
        <div
          className="editorial-prose"
          dangerouslySetInnerHTML={{ __html: compiledHtml }}
        />

        {/* Ressources partenaires vérifiées */}
        {post.affiliateLinks.length > 0 && (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              Ressources officielles et partenaires utiles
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
                    Consulter l&apos;accès vérifié <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* FAQ structurée */}
        {post.faq.length > 0 && (
          <section className="mt-10 border-t border-slate-200 pt-8">
            <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
              Questions fréquentes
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

        {/* CTA Maillage interne */}
        <div className="mt-10 grid gap-3 rounded-2xl bg-[#0F2A4A] p-6 text-white sm:grid-cols-2">
          <Link
            href={post.countrySlug ? `/pays/${post.countrySlug}` : "/pays"}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25"
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {post.countrySlug
                ? `Voir les programmes et offres (${post.countrySlug})`
                : "Explorer tous les pays ouverts"}
            </span>
          </Link>
          <Link
            href={
              post.countrySlug
                ? `/cv-studio?standard=${post.countrySlug}`
                : "/cv-studio"
            }
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Créer mon CV adapté maintenant</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
